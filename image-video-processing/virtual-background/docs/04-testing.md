# 04 — Testing

> `sample.jpg` / `sample.mp4` are included in this folder, so every command
> below can be run as-is. Swap in your own recording whenever you like.


## Unit + integration tests

```bash
python -m unittest discover -s tests -v
```

Result on this machine (OpenCV 5.1, MediaPipe 1.2.3, NumPy 2.5.5):

```text
Ran 14 tests ... OK
```

(Timings vary with machine load; the suite takes well under a second here.)

Covered by `tests/test_background.py`:

- `compose` with an all-zero mask returns the background exactly
- all-one mask returns the foreground (±2 rounding)
- half mask mixes both colours (~120 grey)
- `feather` keeps values in 0..1 and a formerly hard pixel becomes 0.05–0.95
- `resize_mask` returns the requested H×W float32 shape
- `smooth_mask(prev=0, new=1, alpha=0.5) == 0.5`
- `clamp_threshold` clamps to 0.05 / 0.95 and passes normal values through
- aspect-fill returns the exact frame shape and crops instead of stretching
- `make_background` handles green, image and a missing image fallback

`tests/test_integration.py` loads `models/selfie_segmenter.tflite`, runs the
real segmenter on `sample.jpg` and asserts the mask covers
more than 2% of pixels. It skipped cleanly when MediaPipe or the asset is
missing (`@unittest.skipUnless`). Here the person covers **21.7%** of the photo.

## Headless runs

All three commands exit 0 and write a PNG that was visually inspected:

```bash

python main.py --source sample.jpg \
  --headless --max-frames 8 --save-frame 4 --save-dir docs/screenshots
# -> bg-studio-0004.png, 8 frames, ~0.3-1 s

python main.py --source sample.mp4 \
  --headless --max-frames 60 --save-frame 45 --save-dir docs/screenshots
# -> bg-studio-0045.png, 60 frames, ~4-9 s (8-20 FPS), 1.5% coverage

python main.py --source sample.jpg \
  --headless --max-frames 5 --mode green \
  --save-frame 3 --save-dir docs/screenshots
# -> bg-studio-0003.png, 5 frames, ~0.1-0.7 s
```

Additional smoke runs (not committed screenshots): Image mode with a generated
1200×400 image via `--bg` (aspect-fill confirmed visually) and Mono mode on the
video. `--bg /missing.jpg` printed the warning and used the gradient fallback.
Snapshot naming/folder creation was exercised directly:
`snapshots/bg_20261126_070551.png`.

Screenshots live in [`screenshots/`](screenshots/):

| File | Scene |
|------|-------|
| `bg-studio-0004.png` | Messi photo, Blur, 548×342 (adaptive HUD) |
| `bg-studio-0045.png` | vtest.avi frame 45, Blur, 768×576 |
| `bg-studio-0003.png` | Messi photo, Green |

The HUD is readable at 768×576: 160×90 MASK thumbnail top-right, mode pills and
stats top-left, full key hints along the bottom. On the smaller 548×342 photo
the thumbnail shrinks to 116×65 and the hint labels shorten to `Mode / Snap /
BG / Edge / Quit` so the bar never overflows.

## Limitations

- **Hair and fine edges** — the selfie model is trained on casual selfie video;
  flyaway hair, fingers against a busy background and thin chair legs get
  partially cut or leave a halo. The feather hides most of it but does not
  solve it.
- **Fast motion** — the EMA adds 1–2 frames of latency. A fast wave can leave a
  faint ghost; raising `--alpha` trades stability for responsiveness.
- **Single-person bias** — the model is a *selfie* segmenter. It expects one
  prominent person. In `vtest.avi` (small people in a wide hallway) only ~1.5%
  of pixels are classified as person, so most of the scene stays background.
  This is a model limitation, not a compositing bug. A group scene needs a
  different model (e.g. a general person/matting model).
- **Green spill** — there is no despill pass, so a green fringe is possible on
  hair and shoulders in Green mode.
- **Lighting** — backlit subjects and very dark clothing reduce confidence and
  cause the mask to pulse.
- **Performance** — roughly 8–20 FPS at 768×576 on CPU here, depending on load.
  Blur mode's 31×31 Gaussian is the most expensive background; a webcam at
  1280×720 will be slower.
- **Snapshots** — pressed `S` saves the annotated frame, including the HUD.
  There is no un-annotated export.
- **One background at a time** — `--bg` and presets are global; there is no
  per-scene playlist.

## Possible improvements

1. Replace the Gaussian threshold with a **guided filter** or a small matting
   refinement to recover hair.
2. Add **despill** for Green mode (`g = min(g, max(r, b))` style) and a soft
   green rim light.
3. Use **temporal median** or a motion-aware EMA (larger alpha when the frame
   changes a lot) to reduce ghosting without flicker.
4. Cache the background image per frame size (already done) and downscale the
   segmentation input for 720p/1080p to keep 30 FPS.
5. Support a **playlist/slideshow** of `--bg` images and keyboard slots.
6. Add a **recording indicator** and a `--save-mask` option for debugging.
7. Run the segmenter on a **GPU delegate** (MediaPipe supports it) if the
   deployment target has one.
