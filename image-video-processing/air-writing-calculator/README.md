# SkyCalc — Air-Writing Calculator

Write digits in the air with your index finger, make a hand gesture to enter
an operator, and SkyCalc evaluates the expression.  Everything runs locally
with OpenCV + MediaPipe; the digit recogniser is a from-scratch implementation
of the **$1 Unistroke Recognizer**.

![SkyCalc demo](docs/screenshots/skycalc-demo.png)

## Setup (once)

```bash
bash setup.sh
source .venv/bin/activate
```

## Quick start

```bash
# webcam (mirrored)
python main.py

# a video or a still image
python main.py --source clip.mp4
python main.py --source photo.jpg

# no camera: inject a synthetic hand drawing "12+3", then evaluate
python main.py --demo

# tests
python -m unittest discover -s tests -v
```

## Gestures

| Fingers up (thumb, index, middle, ring, pinky) | Gesture | Effect |
|---|---|---|
| `0 1 0 0 0` | `WRITE` | draw with the index fingertip |
| `? 1 1 0 0` | `MULTIPLY` | insert `*` |
| `? 1 1 1 0` | `DIVIDE` | insert `/` |
| `? 1 1 1 1` | `MINUS` | insert `-` |
| `0 0 0 0 0` | `EQUALS` | evaluate |
| `1 1 1 1 1` | `CLEAR` | clear expression and ink |
| `1 0 0 0 0` | `PLUS` | insert `+` |

Operators must be held for **0.8 s** and released before they repeat.  `?`
means the thumb is ignored for that gesture.

## Controls

| Key | Action |
|---|---|
| `Enter` | evaluate |
| `Backspace` | delete last character |
| `C` | clear |
| `T` | toggle the tips / gesture guide |
| `Q` / `Esc` | quit |

## Docs

Start with **[docs/START-HERE.md](docs/START-HERE.md)** — it explains the folder and how to run everything.

- [00 — Setup](docs/00-setup.md) — beginner install guide (Windows too)
- [01 — Overview](docs/01-overview.md) — features, controls, screenshots
- [02 — How it works](docs/02-how-it-works.md) — the pipeline
- [03 — Algorithm](docs/03-algorithm.md) — the maths behind it
- [04 — Testing](docs/04-testing.md) — test commands and results
- [05 — How I made it](docs/05-how-i-made-it.md) — build story and fixes
- [06 — Lab evaluation](docs/06-lab-evaluation.md) — demo, viva, marks checklist

## Layout

```
air-writing-calculator/
├── main.py           # state machine, MediaPipe loop, HUD, --demo
├── gestures.py       # finger-extension rules -> 7 gestures
├── recognizer.py     # $1 Unistroke Recognizer + 13 digit templates
├── calculator.py     # expression helpers + safe AST evaluator
├── tests/            # 23 plain unittest tests
└── docs/             # write-up + screenshots
```

Only the shared modules in `shared/` are used; the MediaPipe model is the
existing `models/hand_landmarker.task`.  No extra dependencies.
