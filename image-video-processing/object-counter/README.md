# FlowCount — Smart Object Counter

Count people (or cars, boxes, anything that moves) walking across a virtual
line. Pure classic computer vision: no neural networks, no model files.

![FlowCount HUD](docs/screenshots/flowcount-0090.png)

## What it does

- Learns the empty background with **MOG2** and flags everything that moves.
- Cleans the mask (shadows removed, small noise opened away, blobs dilated).
- Finds blobs, computes their centroids and follows them frame to frame with a
  **greedy nearest-neighbour centroid tracker**.
- Counts each object crossing the yellow vertical line: left → right is **IN**,
  right → left is **OUT**.
- Draws fading motion trails, ID boxes and an optional **heatmap** of where
  activity happens.
- Shows a dark HUD with IN/OUT cards, live object counts, FPS, key hints and a
  short `IN +1` / `OUT +1` toast at the crossing point.

## Controls

| Key | Action |
| --- | --- |
| `R` | Reset counts, tracker and heatmap |
| `H` | Toggle the heatmap overlay |
| `Q` / `Esc` | Quit |

## Setup (once)

```bash
bash setup.sh
source .venv/bin/activate
```

Everything runs from this folder: the `shared/` helpers are already inside it.

## Run it

```bash
# 1. included sample clip (no camera needed)
python main.py --source sample.mp4

# 2. webcam (default camera 0)
python main.py --source 0

# 3. your own video file
python main.py --source path/to/clip.mp4

# 4. headless verification + screenshot
python main.py \
    --source sample.mp4 \
    --headless --max-frames 120 --save-frame 90 --save-dir docs/screenshots
```

### Options

| Flag | Default | Meaning |
| --- | --- | --- |
| `--source` | `0` | Camera index or path to a video/image |
| `--min-area` | auto | Minimum blob footprint in px² (auto = 0.25% of frame, ≥ 600) |
| `--max-distance` | auto | Max centroid jump per frame (auto = 8% of diagonal) |
| `--history` | `400` | MOG2 background history |
| `--line-x` | `0.55` | Counting line position (0..1 of the width) |
| `--no-trails` | off | Hide motion trails |
| `--heatmap` | off | Start with the heatmap overlay on |
| `--headless` | off | No window (tests/servers) |
| `--max-frames` | `0` | Stop after N frames (0 = until quit) |
| `--save-frame` | — | Save that frame index as a PNG |
| `--record` | — | Write an annotated `.mp4` |

## Docs

Start with **[docs/START-HERE.md](docs/START-HERE.md)** — it explains the folder and how to run everything.

- [00 — Setup](docs/00-setup.md) — beginner install guide (Windows too)
- [01 — Overview](docs/01-overview.md) — features, controls, screenshots
- [02 — How it works](docs/02-how-it-works.md) — the pipeline
- [03 — Algorithm](docs/03-algorithm.md) — the maths behind it
- [04 — Testing](docs/04-testing.md) — test commands and results
- [05 — How I made it](docs/05-how-i-made-it.md) — build story and fixes
- [06 — Lab evaluation](docs/06-lab-evaluation.md) — demo, viva, marks checklist

## Files

```
object-counter/
├── main.py        # CLI, HUD, keyboard
├── pipeline.py    # MOG2 → mask cleanup → contours → heatmap → drawing
├── tracker.py     # Track, CentroidTracker, LineCounter (pure Python)
├── tests/         # unittest: tracker + synthetic video
└── docs/          # explanation + screenshots
```

Dependencies: `opencv-contrib-python`, `numpy` only.
