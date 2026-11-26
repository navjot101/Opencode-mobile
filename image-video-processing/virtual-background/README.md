# BG Studio — Real-time Virtual Background

![BG Studio in Blur mode](docs/screenshots/bg-studio-0004.png)

BG Studio removes the background from a webcam or video with the **MediaPipe
Selfie Segmenter** and composites the person over a new background in real
time. Four looks are one keypress apart:

| Key | Mode | What it does |
|-----|------|--------------|
| `1` | **Blur** | Strong Gaussian blur of the original background |
| `2` | **Image** | Replaces it with `--bg photo.jpg`, or a generated dark gradient |
| `3` | **Green** | Solid chroma-key green `(64, 177, 60)` BGR |
| `4` | **Mono** | Grayscale person over a darkened grey background |

The mask is smoothed over time so the cut-out does not flicker, feathered for
soft edges, and its edge position can be nudged live with `[` and `]`. The HUD
shows FPS, the active mode, a live mask thumbnail, the person's coverage and the
current threshold.

## Controls

| Key | Action |
|-----|--------|
| `1` / `2` / `3` / `4` | Blur / Image / Green / Mono |
| `B` | Cycle background presets (Slate → Ocean → Warm → Forest) |
| `[` | Shrink the person edge (threshold +0.02) |
| `]` | Expand the person edge (threshold −0.02) |
| `S` | Save `snapshots/bg_YYYYmmdd_HHMMSS.png` |
| `Q` / `Esc` | Quit |

## Setup (once)

```bash
bash setup.sh
source .venv/bin/activate
```

Everything runs from this folder: the model file and the `shared/` helpers are
already inside it.

## Run

```bash
python main.py --source 0          # webcam
python main.py --source sample.jpg # included sample photo
```

```bash
# more examples
# use a photo background and start in Image mode
python main.py --bg beach.jpg --mode image

# process a video file, record the result
python main.py --source clip.mp4 --record out.mp4
```

CLI extras: `--bg PATH`, `--alpha 0.65`, `--blur 31`, `--threshold 0.5`,
`--mode blur|image|green|mono`, `--no-mask-preview`.
Shared flags such as `--source`, `--headless`, `--max-frames`, `--save-frame`
and `--save-dir` come from `shared/app.py`.

## Docs

Start with **[docs/START-HERE.md](docs/START-HERE.md)** — it explains the folder and how to run everything.

- [00 — Setup](docs/00-setup.md) — beginner install guide (Windows too)
- [01 — Overview](docs/01-overview.md) — features, controls, screenshots
- [02 — How it works](docs/02-how-it-works.md) — the mask pipeline
- [03 — Algorithm](docs/03-algorithm.md) — alpha compositing, EMA, feathering
- [04 — Testing](docs/04-testing.md) — test commands and results
- [05 — How I made it](docs/05-how-i-made-it.md) — build story and fixes
- [06 — Lab evaluation](docs/06-lab-evaluation.md) — demo, viva, marks checklist
