# FormCoach — AI Fitness Rep Coach

FormCoach is a small webcam app that watches you with **MediaPipe Pose**, counts
your reps and scores how well you moved. It supports three exercises and gives
live coaching cues while you train.

![FormCoach HUD showing a squat](docs/screenshots/squat-pose.png)

## Setup (once)

```bash
bash setup.sh
source .venv/bin/activate
```

Everything runs from this folder: the model file and the `shared/` helpers are
already inside it.

## Run it

From this folder:

```bash
python main.py --source 0
```

Use the included sample photo or your own video:

```bash
python main.py --source sample.jpg
```

Or any other file:

```bash
python main.py --source path/to/session.mp4
python main.py --source path/to/photo.jpg
```

The shared modules and the pose model are inside this folder. `--headless`
runs without a window (handy on a server).

## Controls

| Key | Action |
|-----|--------|
| `1` | Squat (side view) |
| `2` | Bicep curl (front view) |
| `3` | Shoulder press (front view) |
| `Q` / `Esc` | Quit and print the session summary |

## Command line

| Flag | Default | Meaning |
|------|---------|---------|
| `--source` | `0` | Camera index, video file or image |
| `--log` | `session_log.csv` | CSV file with one row per finished rep |
| `--exercise` | `squat` | Exercise to start with: `squat`, `curl` or `press` |
| `--threshold-scale` | `1.0` | Multiply all angle thresholds (e.g. `0.9` is stricter) |
| `--headless` | off | No preview window |
| `--max-frames` | `0` | Stop after N frames (tests) |
| `--save-frame` / `--save-dir` | – / `screenshots` | Save one annotated frame as a PNG |
| `--record` | – | Write the annotated result to an `.mp4` |
| `--no-mirror` | off | Do not mirror the webcam image |

## Docs

Start with **[docs/START-HERE.md](docs/START-HERE.md)** — it explains the folder and how to run everything.

- [00 — Setup](docs/00-setup.md) — beginner install guide (Windows too)
- [01 — Overview](docs/01-overview.md) — features, controls, screenshots
- [02 — How it works](docs/02-how-it-works.md) — the pipeline
- [03 — Algorithm](docs/03-algorithm.md) — the maths behind it
- [04 — Testing](docs/04-testing.md) — test commands and results
- [05 — How I made it](docs/05-how-i-made-it.md) — build story and fixes
- [06 — Lab evaluation](docs/06-lab-evaluation.md) — demo, viva, marks checklist

## Tests

```bash
python -m unittest discover -s tests -v
```

The tests only import `form_logic.py`, so they run without a camera or
MediaPipe. See [04 — Testing](docs/04-testing.md) for the results.

## Files

| File | What it does |
|------|--------------|
| `main.py` | MediaPipe call, rep state, HUD drawing, CLI |
| `form_logic.py` | Pure maths: exercises, side pick, rep counter, scoring, CSV |
| `tests/test_logic.py` | 27 unit tests for the pure part |
| `docs/` | Overview, pipeline, algorithm and testing notes |
