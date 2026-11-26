# 01 — Overview

FormCoach is a webcam fitness coach. It uses a normal camera and MediaPipe Pose
to see your body, works out the angle of the active joint, counts reps and gives
each rep a score from 0 to 100. Everything happens live, on the CPU, without
sending video anywhere.

![FormCoach counting a squat](screenshots/squat-pose.png)

## What it does

- **Three exercises**
  - Squat — measured from the side (hip → knee → ankle).
  - Bicep curl — measured from the front (shoulder → elbow → wrist).
  - Shoulder press — measured from the front (shoulder → elbow → wrist).
- **Automatic side choice.** For every frame it picks the left or right limb
  whose three joints are most visible, so it keeps working when one arm or leg
  is turned away.
- **Smooth angle.** The joint angle is filtered with an EMA (α = 0.35) before it
  reaches the rep counter, which removes most of the landmark jitter.
- **Honest rep counting.** A hysteresis state machine (different "go down" and
  "come up" thresholds) plus a two-frame minimum hold means a rep is counted
  once, when you actually come back up.
- **Form score per rep.** Range of motion is the main score; squats also lose
  points for leaning the chest too far forward.
- **Live HUD.** Rep ring, joint angle, depth bar, form bar, setup text, coaching
  cue, skeleton overlay with the active joint highlighted, and a toast for every
  counted rep.
- **CSV log + summary.** Every rep is appended to a CSV file, and the terminal
  prints duration, reps, average form and best rep when you quit.
- **No-pose handling.** If nobody is in frame it shows a "Step into frame"
  panel and resets a half-finished rep after one second.

## Controls

| Key | Action |
|-----|--------|
| `1` | Switch to **Squat** (side view) |
| `2` | Switch to **Bicep Curl** (front view) |
| `3` | Switch to **Shoulder Press** (front view) |
| `Q` / `Esc` | Quit; the session summary is printed in the terminal |

Switching exercise resets the current rep but keeps the session totals.

## How to run

Install once with `bash setup.sh`, then activate `.venv` (see the project README).

Open a terminal in this folder:

```bash
python main.py --source 0
```

From the `fitness-coach/` folder you can also point at a file:

```bash
python main.py --source path/to/session.mp4
python main.py --source path/to/photo.jpg
```

Testing without a screen (the mode used in the automated checks):

```bash
python main.py --source path/to/session.mp4 --headless --max-frames 90 \
    --save-frame 60 --save-dir docs/screenshots
```

### Extra command-line options

| Option | Default | Meaning |
|--------|---------|---------|
| `--log PATH` | `session_log.csv` | Where the rep CSV is written |
| `--exercise NAME` | `squat` | Initial exercise |
| `--threshold-scale F` | `1.0` | Multiplies every angle threshold |
| `--headless` | off | No window, useful for tests |
| `--max-frames N` | `0` | Stop after N frames |
| `--save-frame N` | – | Save that frame index as a PNG |
| `--save-dir DIR` | `screenshots` | Folder for the PNG |
| `--record FILE` | – | Record the annotated video to `.mp4` |
| `--no-mirror` | off | Turn off the webcam mirror |

`--threshold-scale` is a quick way to make the coach stricter (`0.9`) or more
forgiving (`1.1`) without editing the thresholds in `form_logic.py`.

## The screen

![No pose detected: the HUD is still complete](screenshots/formcoach-0060.png)

- **Top bar** — app name, current exercise and view, live FPS.
- **Left, top** — rep count inside a ring. The ring fills as you move from the
  top position towards the bottom position. The chip shows `UP` or `DOWN`.
- **Left, middle** — the measured joint (`RIGHT KNEE`, `LEFT ELBOW`, …), the
  smoothed angle, the depth/range percentage and a bar with the two thresholds
  marked.
- **Left, bottom** — session average form and a coloured bar (green ≥ 80,
  yellow 55–79, red below 55).
- **Right, top** — how to stand for the current exercise and the view.
- **Right, middle** — session reps, average form and best rep.
- **Right, bottom** — one live coaching cue, e.g. "Go lower", "Nice depth",
  "Straighten up".
- **Skeleton** — the measured limb is drawn thicker in blue, its middle joint
  is highlighted and the angle in degrees is written next to it.
- **Bottom bar** — key hints.
- **Toast** — appears for 1.4 s after each rep (`Rep 7 - 92%`).

OpenCV's Hershey fonts only contain ASCII, so the middle dot in a mock-up like
`Rep 7 · 92%` is written as a dash in the actual HUD.

All HUD sizes are derived from the frame size. It was checked at 1280×720 and
at 768×576; panels never overlap the bottom key bar.

## CSV output

Each finished rep is appended immediately (so a crash cannot lose earlier reps):

```csv
timestamp,exercise,rep,min_angle,quality
2026-11-26T07:12:03,Squat,1,82.4,94
2026-11-26T07:12:09,Squat,2,96.1,78
```

- `timestamp` — local time of the rep, ISO format.
- `exercise` — the exercise active for that rep.
- `rep` — session rep number (keeps counting when you switch exercise).
- `min_angle` — the deepest angle reached during the rep.
- `quality` — the 0–100 score.

## File layout

```
fitness-coach/
├── main.py              MediaPipe + state + HUD + CLI
├── form_logic.py        pure logic (no OpenCV, no MediaPipe)
├── tests/test_logic.py  27 unittest cases
├── docs/
│   ├── 01-overview.md
│   ├── 02-how-it-works.md
│   ├── 03-algorithm.md
│   ├── 04-testing.md
│   └── screenshots/
└── README.md
```
