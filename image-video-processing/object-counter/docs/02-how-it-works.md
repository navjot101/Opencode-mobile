# 02 — How it works

FlowCount is one loop. Each frame goes through detection, tracking, counting and
finally drawing. `main.py` only owns the HUD and keys; `pipeline.py` owns pixels;
`tracker.py` owns the maths.

```
            ┌─────────────────────────────────────────────────────────┐
 frame ───► │ 1. grey + Gaussian blur (5×5)                           │
            │ 2. MOG2.apply()          → foreground mask 0/127/255    │
            │ 3. mask[mask == 127] = 0 → shadows deleted              │
            │ 4. open 3×3 → dilate 5×5 → clean, joined blobs          │
            │ 5. findContours → area filter → centroid + bbox         │
            │ 6. CentroidTracker.update(centroids) → stable IDs       │
            │ 7. LineCounter.update(tracks) → IN/OUT + events         │
            │ 8. heat += hits; heat *= 0.999                          │
            │ 9. draw trails, boxes, IDs, centroid dots, line         │
            └───────────────────────────┬─────────────────────────────┘
                                        │
                                        ▼
                          ┌──────────────────────────┐
                          │ main.py HUD              │
                          │ top bar, IN/OUT cards,   │
                          │ Now/Tracked, heat pill,  │
                          │ key hints, +1 toasts     │
                          └──────────────────────────┘
```

## 1. Frame preparation

The frame is converted to grey (colour is not needed to find motion) and lightly
blurred with a `5×5` Gaussian. Blurring removes sensor noise and compression
artefacts that would otherwise become tiny "moving" specks.

## 2. Background subtraction

`cv2.createBackgroundSubtractorMOG2(history=400, varThreshold=32,
detectShadows=True)` keeps a statistical model of every pixel. MOG2 marks a
pixel as foreground when it does not fit the pixel's usual colour distribution.
The result is an 8-bit mask:

- `0` — background,
- `255` — foreground,
- `127` — a detected shadow.

## 3. Shadow removal and morphology

Shadows would double the size of every person, so all `127` pixels are set to
`0`. Then:

1. **Open** with a `3×3` kernel — removes isolated white specks.
2. **Dilate** with a `5×5` kernel — grows blobs so a person's head, arms and legs
   stay one object instead of three.

## 4. Contours → centroids

`cv2.findContours(..., RETR_EXTERNAL, CHAIN_APPROX_SIMPLE)` returns the outline
of each white blob. Blobs smaller than `min_area` are ignored as noise. For each
remaining contour:

- the bounding box comes from `cv2.boundingRect`,
- the centre comes from image moments:
  `cx = m10 / m00`, `cy = m01 / m00`.

The area filter uses the bounding-box footprint (`w × h`). It is more forgiving
than raw contour area for thin limbs and partly occluded people, which is what
matters when someone walks behind the lamp post in `vtest.avi`.

## 5. Tracking (`tracker.py`)

`CentroidTracker` keeps a dictionary `id → Track`. Each track stores its latest
centroid, bounding box, a `deque` of the last 40 centroids (the trail), how many
frames it has been missing and a `counted` flag.

For every new frame:

1. Build all pairs `(distance, track_id, detection_index)` whose distance is at
   most `max_distance` (default 8% of the frame diagonal).
2. Sort the pairs by distance and greedily accept them. A track and a detection
   can be used only once, so the cheapest pairs win.
3. Unmatched tracks get `missed += 1`; after 25 missed frames they are deleted.
4. Unmatched detections create new tracks with the next ID.

This keeps an ID stable while an object moves smoothly, and lets it survive a
short occlusion (up to 25 frames).

## 6. Line crossing (`tracker.py`)

The counting line is a vertical segment at `x = 0.55 × width`, from
`0.12 × height` to `0.88 × height`. For each visible track:

- if the centroid `y` is inside the segment, its side is `-1` (left) or `+1`
  (right) of the line;
- if the previous side and the current side differ, the track crossed;
- `-1 → +1` adds one **IN**, `+1 → -1` adds one **OUT**;
- the track's `counted` flag is set so wobbling on the line cannot add more.

Crossings produce an event containing the ID, direction and the exact crossing
point, which `main.py` turns into a short `IN +1` / `OUT +1` toast.

## 7. Heatmap

A quarter-resolution `float32` accumulator collects a soft dot at every detected
centroid. It is multiplied by `0.999` each frame, so old activity slowly fades.
When heatmap mode is on, the accumulator is upscaled, blurred, normalised,
coloured with `COLORMAP_JET` and alpha-blended over the frame.

## 8. Drawing and HUD

`pipeline.py` draws the detection layer:

- fading coloured trails from each track's history,
- bounding boxes with `ID n` chips,
- a white-ringed dot at each centroid,
- the counting line with a soft glow, endpoint markers and `IN >` / `< OUT` tags.

`main.py` draws the interface on top:

- shared `ui.top_bar` with title, subtitle and FPS,
- green **IN** and orange **OUT** cards with large numbers,
- a status strip with `Now` (tracks seen this frame) and `Tracked` (all live
  tracks, including briefly missed ones),
- a `Heatmap ON/OFF` pill,
- bottom key hints and crossing toasts.

The layout is sized for 768×576 and works unchanged at larger resolutions: cards
stay top-left, the FPS pill stays top-right and the line is proportional to the
frame.

## Controls and state

`R` calls `Pipeline.reset()`, which clears counts, tracks, IDs and heat. `H`
only flips a boolean in `main.py`; the detector never stops running, so the
heatmap continues to build while it is hidden.
