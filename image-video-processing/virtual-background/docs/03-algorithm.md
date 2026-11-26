# 03 — Algorithm

## 1. Alpha compositing

Each output pixel is a weighted mix of the foreground (the person) and the new
background:

```text
out(x, y) = fg(x, y) * m(x, y) + bg(x, y) * (1 - m(x, y))
```

- `m = 1` keeps the original pixel, `m = 0` shows the background, and
  `m = 0.5` blends them.
- The maths is done in `float32`, then clipped to `[0, 255]` and cast to
  `uint8` once. Doing it in uint8 would lose the fractional edge values.
- The H×W mask is broadcast to three channels. There is no per-channel alpha,
  so the person is never colour-shifted.

The unit test checks the two extremes and the midpoint: a half mask over a
200-grey foreground and 40-grey background gives ~120.

## 2. Temporal smoothing (EMA)

Raw per-frame segmentation jitters by a pixel or two, especially around hair.
A plain average over N frames would lag behind motion, so we use an
exponential moving average:

```text
mask_t = alpha * new_t + (1 - alpha) * mask_(t-1)          alpha = 0.65
```

- 65% of the current prediction and 35% of the history.
- Noise decays by `(1 - alpha)` each frame; a sudden change is still adopted in
  a few frames.
- Lower `--alpha` (e.g. 0.3) = very stable but ghosting around fast movement.
  Higher (e.g. 0.95) = responsive but flickery.
- The EMA state is stored *before* feathering/thresholding, so the history is a
  smooth confidence field rather than a binary mask. That avoids sticky edges.

## 3. Gaussian feathering

```text
mask = clip(GaussianBlur(mask, ksize=(0, 0), sigma=3), 0, 1)
```

OpenCV derives the kernel size from sigma: `k ≈ 6*sigma + 1` (odd). A Gaussian
convolution turns the hard model boundary into a gradient a few pixels wide.
This is what makes the composite look like soft matting instead of a cardboard
cut-out. The `clip` is needed because blur can overshoot slightly near strong
edges (and floating-point error can produce 1.0000001).

Order in this app: resize → EMA → feather → threshold ramp. The final ramp
keeps a ±0.10 soft band, so feathering is not undone by a binary cutoff.

## 4. Threshold and edge control

A confidence of 0.5 is the usual person/background boundary, but the best value
depends on lighting and the subject. The app exposes a soft threshold:

```text
lo = t - 0.10
hi = t + 0.10
m' = clip((m - lo) / (hi - lo), 0, 1)
```

- `[` increases `t` by 0.02 → fewer pixels pass → the silhouette **shrinks**
  (removes halos).
- `]` decreases `t` by 0.02 → the silhouette **expands** (recovers thin hair).
- `clamp_threshold` keeps `t` in `[0.05, 0.95]`; outside that range the mask is
  either empty or the whole frame, which is never useful.

## 5. Mask resize

The model may return a mask at its own resolution (the Tasks API often upsamples
to the input size, but this is not guaranteed). `resize_mask` uses bilinear
interpolation to the frame size, preserving the soft confidence values. Nearest
neighbour would create blocky edges and destroy the sub-pixel values the
feather step relies on.

## 6. Aspect-fill background crop

Stretching a 16:9 photo into a square frame distorts faces and circles. Instead
we scale by the larger ratio and crop the centre:

```text
scale = max(frame_w / image_w, frame_h / image_h)
new_w = ceil(image_w * scale)
new_h = ceil(image_h * scale)
x0 = (new_w - frame_w) // 2
y0 = (new_h - frame_h) // 2
background = resized[y0 : y0 + frame_h, x0 : x0 + frame_w]
```

Because `scale` is the maximum of the two ratios, both new dimensions are at
least the frame size; the crop removes the overflow. Aspect ratio is preserved
and the subject in the middle of the background stays visible. The unit test
uses a wide and a tall synthetic image and asserts the exact output shape.

If `--bg` cannot be read, `make_background` prints a warning and falls back to
the slate gradient rather than crashing.

## 7. Other modes

- **Blur**: `GaussianBlur(frame, k×k, 0)` with an odd kernel from `--blur`
  (default 31), followed by a 12% dim (`convertScaleAbs(alpha=0.88)`) so the
  person stands out. The blurred frame still contains the person, but it is
  only visible where the mask is 0.
- **Green**: a constant BGR `(64, 177, 60)` canvas. No despill is applied, so a
  green fringe can remain on very soft edges.
- **Mono**: the whole foreground is converted to grayscale (3-channel), the
  background is a dark grey gradient; this keeps the person readable while
  removing colour distractions.

## 8. Vignette

A cached radial factor `1 - 0.18 * r²` (r normalised to 1 in the corners) is
multiplied into the composited frame. It is subtle, costs one multiply, and
draws the eye to the centre without touching the HUD (the HUD is drawn after
it).
