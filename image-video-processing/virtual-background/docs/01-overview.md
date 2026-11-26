# 01 — Overview

BG Studio is a small real-time virtual-background studio. MediaPipe's
**Selfie Segmenter** gives a per-pixel confidence that a pixel belongs to a
person; the app turns that confidence into an alpha mask, smooths it, and
composites the original person over a new background.

![Blur mode on the Messi test photo](screenshots/bg-studio-0004.png)

## Features

- **Four modes** — Blur, Image, Green, Mono — switched with `1`–`4`.
- **Temporal smoothing** — an exponential moving average (EMA) of the mask
  removes frame-to-frame flicker.
- **Soft edges** — Gaussian feathering plus a soft threshold ramp.
- **Live edge control** — `[` shrinks and `]` expands the person
  (threshold ±0.02); the value is shown in the HUD.
- **Aspect-fill backgrounds** — `--bg image.jpg` is centre-cropped to the
  frame, never stretched.
- **Presets** — `B` cycles four dark gradient backgrounds and switches to
  Image mode so the change is visible.
- **HUD** — FPS, highlighted mode pills, 160×90 live **MASK** thumbnail,
  person coverage %, current threshold, key hints.
- **Snapshots** — `S` writes a timestamped PNG into `snapshots/`.
- **Headless mode** — `--headless --max-frames N --save-frame K` is used for
  the automated checks and docs screenshots.

## Modes

| Mode | Background | Foreground |
|------|------------|------------|
| `1` Blur | `GaussianBlur(frame, 31×31)` then dimmed 12% | original frame |
| `2` Image | `--bg` image (aspect-fill) or gradient preset | original frame |
| `3` Green | solid BGR `(64, 177, 60)` | original frame |
| `4` Mono | dark grey vertical gradient | grayscale frame |

Extra flags:

| Flag | Default | Meaning |
|------|---------|---------|
| `--bg PATH` | — | background image for mode 2 |
| `--alpha` | `0.65` | EMA weight for the newest mask (higher = more responsive) |
| `--blur` | `31` | Gaussian kernel size for mode 1 (forced odd) |
| `--threshold` | `0.5` | mask edge threshold, clamped to 0.05–0.95 |
| `--mode` | `blur` | start mode: `blur`, `image`, `green`, `mono` |
| `--no-mask-preview` | off | hide the MASK thumbnail panel |

## Run

Install once with `bash setup.sh`, then activate `.venv` (see the project README).

```bash
# webcam
python main.py

# image background, start in Image mode
python main.py --bg my_photo.jpg --mode image

# headless check + screenshot (used below)
python main.py \
  --source sample.jpg \
  --headless --max-frames 8 --save-frame 4 --save-dir docs/screenshots
```

![Green mode](screenshots/bg-studio-0003.png)

The HUD adapts to the frame: at 768×576 the thumbnail is 160×90 and the full
five-hint footer fits; on smaller photos (e.g. the 548×342 Messi image) the
thumbnail shrinks to 116×65, the pills wrap into a 2×2 block and the stats move
under the mask panel. The mask panel sits in the top-right and the controls in
the top-left, so the face in the middle stays clear.
