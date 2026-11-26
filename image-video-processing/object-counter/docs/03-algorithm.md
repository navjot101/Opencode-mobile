# 03 — Algorithm

This page explains the maths behind each stage. Everything runs on the CPU with
OpenCV and NumPy; no learned parameters are involved.

## 3.1 Background subtraction (MOG2)

A static camera sees the same scene every frame, so the background can be
learned from history. MOG2 models every pixel with a small mixture of Gaussians
(up to five components by default):

```
for each pixel p and each Gaussian k:
    weight_k  ← (1 - α) weight_k + α · [p belongs to k]
    mean_k    ← (1 - α) mean_k   + α · p
    var_k     ← (1 - α) var_k    + α · (p - mean_k)²
```

A new pixel is **foreground** when it is far (in squared Mahalanobis distance)
from all of the pixel's Gaussians. Slowly changing lighting is absorbed because
the means and variances keep moving; a person walking in is not, because they
occupy a pixel only briefly.

`varThreshold=32` controls how many standard deviations away a pixel must be
before it is called foreground. `history=400` controls how many frames the model
effectively remembers (the learning rate is derived from it).

### Why shadows are grey 127

With `detectShadows=True`, MOG2 also tests whether a foreground pixel could be a
shadow of the background: darker than the learned background, but with similar
colour ratios. Such pixels are written as **127** instead of 255. Shadows are
not objects, so FlowCount does:

```python
mask[mask == 127] = 0
```

Without this line every person would be followed by a second, shadow-shaped
blob — and could be counted twice.

## 3.2 Morphology

The raw mask has speckles (compression noise, rain, leaves) and holes inside
people. Two standard operations clean it:

- **Opening** = erosion followed by dilation with a `3×3` square. Erosion
  shrinks everything and deletes anything thinner than the kernel; the
  following dilation restores the surviving blobs. Isolated 1–2 px noise
  disappears.
- **Dilation** with a `5×5` square grows the remaining blobs by two pixels on
  every side. Head, arms, legs and bag become one connected silhouette instead
  of several fragments.

## 3.3 Contours, area filter and centroid

`cv2.findContours` returns the outer boundary of each white region. A contour is
kept when its bounding-box footprint passes the area gate:

```
min_area = max(600, 0.0025 · width · height)     # automatic default
keep if w · h ≥ min_area
```

The footprint is used instead of the raw contour area because a person walking
behind a post can have a very thin, bent silhouette whose contour area is small
even though the person is clearly large enough to count.

For a kept contour, image moments give the centroid:

```
m00 = Σ I(x, y)      (area)
m10 = Σ x · I(x, y)
m01 = Σ y · I(x, y)
cx  = m10 / m00
cy  = m01 / m00
```

This centre is what the tracker follows and what the line test uses.

## 3.4 Centroid tracking (greedy nearest neighbour)

Let the existing tracks have centroids `p₁ … p_K` and the new detections have
centroids `c₁ … c_N`. The distance is Euclidean:

```
D(i, j) = || c_j - p_i ||₂
```

1. Form every candidate pair with `D(i, j) ≤ D_max`, where
   `D_max = 0.08 · √(W² + H²)` by default.
2. Sort all candidate pairs by distance.
3. Walk the sorted list and accept a pair when neither its track nor its
   detection has been used yet.

This is the greedy approximation of the assignment problem. It is not optimal,
but it is simple, deterministic and fast enough for a few dozen objects.

Bookkeeping:

- matched track: append the centroid to its 40-point history, `missed = 0`;
- unmatched track: `missed += 1`, delete when `missed > 25`;
- unmatched detection: create a `Track` with the next free ID.

The 25-frame grace period lets a person survive a short occlusion (a post, a
passing car). New IDs are never reused, so the trail and the `counted` flag
always belong to one continuous object.

## 3.5 Line crossing

The counting line is vertical at `x = L`, between `y₁` and `y₂`. For a point
`(x, y)` define the signed side:

```
        -1                    if y₁ ≤ y ≤ y₂ and x < L
s(x,y) = +1                   if y₁ ≤ y ≤ y₂ and x > L
         0                    otherwise (on the line or outside the segment)
```

A crossing happens when the side flips:

```
s_prev · s_cur = -1        (equivalently: s_prev ≠ s_cur and both ≠ 0)
```

The direction follows from the sign change:

```
s_prev = -1 and s_cur = +1  →  left → right  →  IN  +1
s_prev = +1 and s_cur = -1  →  right → left  →  OUT +1
```

If a track is first seen exactly on the line, or enters the segment already on
one side, it has no previous side and is **not** counted. The same is true when
its `y` leaves the segment: `s = 0` is ignored, so walking above or below the
line does not create events.

Each `Track` also has a `counted` flag. Once a track has produced one event, it
is never counted again. This is what stops a person standing on the line — whose
centroid jitters left and right — from adding dozens of false IN/OUT events.
The trade-off is documented in [04-testing.md](04-testing.md): a single track
that leaves and comes back does not produce a second event.

## 3.6 Heatmap accumulation

The heatmap is a quarter-resolution `float32` image `H`, initialised to zero. At
every frame:

```
H ← 0.999 · H                                  # slow decay
for every detected centroid (cx, cy):
    draw a filled disk of radius 4 at (cx/4, cy/4), adding 1.0 to H
```

The decay means a busy area stays warm for a while but fades if activity stops.
Rendering normalises by the current maximum, applies `cv2.COLORMAP_JET`, and
blends:

```
α = clip(norm · strength · 1.8, 0, strength)   where norm = H / max(H)
out = α · colour + (1 - α) · frame
```

Pixels below a small threshold are left untouched, so the overlay only appears
where something actually happened. `H` toggles the blend; the accumulation keeps
running either way.

## 3.7 Complexity

Let `P = W·H` be the number of pixels, `K` the number of live tracks and `N` the
number of detections in a frame.

| Stage | Time | Memory |
| --- | --- | --- |
| Grey + blur + MOG2 + morphology | `O(P)` | `O(P)` for the model |
| `findContours`, moments, boxes | `O(P + Σ perimeter)` | `O(N)` |
| Pair building and sorting | `O(K·N log(K·N))` | `O(K·N)` worst case |
| Greedy assignment | `O(K·N)` | `O(K)` |
| Line tests | `O(K)` | `O(K)` |
| Heat decay + stamps | `O(P/16 + K)` | `O(P/16)` |
| Drawing | `O(K·H_trail)` | — |

At 768×576 with a handful of people this is easily real-time on a laptop CPU
(the verification run processed ~30 frames per second including drawing). The
dominant cost is the per-pixel background model, not the tracker.
