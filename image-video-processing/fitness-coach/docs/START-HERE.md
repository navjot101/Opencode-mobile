# START HERE — FormCoach

FormCoach is a webcam app that counts your exercise reps and tells you how good
your form was. It works with **squats**, **bicep curls** and **shoulder presses**.

You do **not** need to understand the code to run it. Follow these three steps.

---

## Run it in 3 steps

```bash
# 1. install once (creates .venv and installs OpenCV + MediaPipe)
bash setup.sh

# 2. activate the environment (do this every time you open a new terminal)
source .venv/bin/activate

# 3. start the app
python main.py
```

A window opens with your webcam. Stand **side-on** for squats, press `1`, and do
a slow squat. The rep counter goes up when you stand back up.

No webcam? Try the included photo:

```bash
python main.py --source sample.jpg
```

Press `Q` or `Esc` to quit.

---

## 60-second demo (for the teacher)

1. `python main.py`, stand side-on, press `1`.
2. Do **2 proper squats** → ring counts 1, 2 and a toast shows the form score.
3. Do **1 shallow squat** → it does not count as a full rep.
4. Press `2` and do 2 curls (face the camera).
5. Press `Q` → the terminal prints the session summary and writes
   `session_log.csv`.

---

## What is inside this folder?

| Item | What it is |
|------|------------|
| `main.py` | Starts the camera and draws the window. |
| `form_logic.py` | The rep counting + scoring maths (no camera code). |
| `shared/` | Small helper files for drawing the HUD and reading video. Every project has its own copy. |
| `models/` | The MediaPipe pose model file. Already included, no download needed. |
| `tests/` | Automatic checks — `python -m unittest discover -s tests -v`. |
| `docs/` | The full explanation, algorithm and lab notes. |
| `sample.jpg` | A test photo so the app works without a camera. |
| `setup.sh` | Installs everything into `.venv`. |

You only ever need to edit `main.py` or `form_logic.py`; the rest is support.

---

## Docs map

- **[00 — Setup](00-setup.md)** — absolute beginner install guide (Windows too).
- **[01 — Overview](01-overview.md)** — features, controls, screenshots.
- **[02 — How it works](02-how-it-works.md)** — the frame-by-frame pipeline.
- **[03 — Algorithm](03-algorithm.md)** — the angle maths and state machine.
- **[04 — Testing](04-testing.md)** — test commands and results.
- **[05 — How I made it](05-how-i-made-it.md)** — the build story, problems and fixes.
- **[06 — Lab evaluation](06-lab-evaluation.md)** — demo steps, viva questions, marks checklist.

Quick controls: `1` squat · `2` curl · `3` press · `Q` quit.
