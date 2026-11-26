# 02 — How it works

## Pipeline

```text
 BGR frame (768x576)
      │
      ├─► cv2.cvtColor(BGR -> RGB)  ──► mp.Image ──► task in VIDEO mode
      │                                      (shared.landmarker.mp_image)
      │
      ├──────────────────────────────► confidence_masks[0].numpy_view()
      │                                      float32, values 0..1
      │
      │                               resize_mask(mask, w, h)
      │                                      │
      │                               smooth_mask(prev, new, alpha)   EMA
      │                                      │
      │                               feather(mask, sigma=3)          Gaussian
      │                                      │
      │                               apply_threshold(mask, t)        soft ramp
      │                                      │
      └─ frame ──────────────┐               ▼
                             └──────► compose(fg, mask, bg)  float32
                                             │
                                      apply_vignette (subtle)
                                             │
                                      draw_hud (title/FPS, pills,
                                      MASK thumbnail, coverage, hints)
                                             │
                                          output
```

## Frame by frame

1. **Read the frame.** `shared.app.App` opens the camera/video/image, resizes
   it to `--max-width`, mirrors webcams (not files) and supplies a key code.
2. **Segment.** `create_segmenter("VIDEO")` runs the MediaPipe task with a
   strictly increasing timestamp from `Ticker` (33 ms steps). VIDEO mode lets
   the model reuse information between frames, which is both faster and more
   stable than treating every frame as a new image.
3. **Get confidence.** `result.confidence_masks[0].numpy_view()` is a float
   mask in `0..1`. It is squeezed to H×W and resized to the actual frame size,
   because the model's output may be a different resolution than the frame.
4. **Smooth (EMA).** `mask = alpha * new + (1 - alpha) * prev` with
   `alpha = --alpha` (default 0.65). The previous smoothed mask is kept in
   app state; the first frame just copies the new mask.
5. **Feather.** `cv2.GaussianBlur(mask, (0, 0), sigma=3)` plus
   `np.clip(..., 0, 1)` softens the silhouette and hides quantization.
6. **Threshold ramp.** `apply_threshold` remaps a ±0.10 band around
   `--threshold` to 0..1, so `[` / `]` move the edge without turning it into a
   jagged binary cut.
7. **Pick a background.** Blur mode blurs the current frame; Image mode uses
   the `--bg` image or a cached gradient; Green fills the frame with the key
   colour; Mono builds a dark grey gradient and converts the foreground to
   grayscale.
8. **Composite.** `compose` does `fg*mask + bg*(1-mask)` in float32 and clips
   to uint8. The vignette multiplies the result by a cached radial falloff
   (max 18% darkening in the corners).
9. **Draw the HUD.** Everything is drawn *after* compositing, so the mask
   thumbnail shows exactly the mask used for that frame. The HUD is a pure
   overlay on the composited frame; snapshots save the annotated frame,
   including the HUD.

## Files

| File | Responsibility |
|------|----------------|
| `main.py` | CLI, keyboard, segmenter loop, background cache, HUD, snapshots |
| `background.py` | pure mask/compositing functions, no MediaPipe or UI |
| `tests/test_background.py` | unit tests for the pure functions |
| `tests/test_integration.py` | real segmenter test on `messi5.jpg` |

`background.py` is deliberately dependency-light (numpy + OpenCV) so the maths
can be tested in milliseconds without loading the model.

## HUD layout at 768×576

- top bar (0–78 px): title, subtitle, FPS chip
- top-left (y≈96): `1 Blur` … `4 Mono` pills, then background name, edge
  threshold and coverage bar
- top-right (x≈560): 160×90 MASK thumbnail in a translucent rounded panel
- bottom (y≈524): key hints
- the centre of the frame is never covered by a panel, so the face stays
  visible while recording or presenting.
- on frames narrower than 700 px the pills wrap into a 2×2 block on the left,
  the thumbnail shrinks to 116×65 and the stats move under the panel; this
  keeps the HUD off the face in the 548×342 Messi test photo.
