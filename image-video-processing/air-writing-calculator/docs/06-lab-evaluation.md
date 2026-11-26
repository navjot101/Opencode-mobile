# 06 — Lab evaluation notes

Keep this page open during the lab exam. The `--demo` mode is your safety net.

## Aim

To recognise handwritten digits drawn in the air with a fingertip, combine them
with hand-gesture operators, and evaluate the expression.

## Requirements

- Python 3.10–3.12, OpenCV, MediaPipe, NumPy
- Webcam **or** no camera at all (`--demo`)
- Model included in `models/hand_landmarker.task`

## Before the examiner (2 minutes)

```bash
cd air-writing-calculator
bash setup.sh
source .venv/bin/activate
python -m unittest discover -s tests -v     # Ran 23 tests ... OK
python main.py --demo                       # should print 12+3 = 15
```

Then open the camera version once to check the hand is detected. If the room is
busy or bright, keep the demo ready.

---

## Demo procedure (4–5 minutes)

1. **Start with `--demo`** to show the full result immediately: `12 + 3 = 15`.
   Say: *"This uses the same state machine as the camera; only the landmarks
   are synthetic."*
2. Switch to the camera. Show the hand skeleton and the **WRITE** pill.
3. Write `7` slowly with the index finger. Show the candidate card and the ink.
4. Make an **index + middle** gesture (×), hold 0.8 s, release.
5. Write `3`, then close your **fist** for `=`. Result appears.
6. Press `C` (or open palm) and write `1`; show the confidence score.
7. If recognition fails, show `?` and explain the rejection threshold (`--min-score`).

### Expected observations

| Action | Expected |
|--------|----------|
| `--demo` | expression `12+3`, result `15`, history `12+3 = 15` |
| Index only + move | stroke drawn, candidate card appears |
| `1 2 + 3`, fist | result `15` |
| Open palm | clear expression and ink |
| `Backspace` / `C` | last char removed / all cleared |
| Garbage stroke | label `?` (score below 0.55) |
| No hand in frame | "NO HAND" panel, app keeps running |

---

## Viva questions and short answers

1. **What does MediaPipe return?**
   21 hand landmarks per hand, normalised 0..1, with x, y, z.
2. **How do you know a finger is extended?**
   The tip is farther from the wrist than the PIP joint by a margin; the thumb
   uses a different reference.
3. **Why gestures for operators?**
   A `+` drawn in the air is ambiguous (it looks like `t`); a hand shape is much
   more reliable and keeps the recogniser single-stroke.
4. **Why the `$1` recogniser?**
   It is small, fast, rotation/scale/translation invariant, and explainable
   without training data.
5. **List the `$1` steps.**
   Resample to 64 points → rotate to the indicative angle → scale → translate →
   golden-section search ±45° → average point distance → score.
6. **Why resample?**
   A fast stroke has fewer points than a slow one; resampling makes the
   comparison independent of speed.
7. **What is the indicative angle?**
   The angle from the first point to the centroid; rotating it to zero removes
   most of the tilt.
8. **How is the score computed?**
   `1 − average_distance / half_diagonal`; 1.0 is perfect, below 0.55 is
   rejected.
9. **Why templates for 1/4/7?**
   People write those digits differently; extra variants improve accuracy.
10. **How is the expression evaluated safely?**
    `ast.parse` with an allow-list: numbers, `+ − * /`, parentheses. No `eval`,
    no names, no imports.
11. **How is a stroke finished?**
    Gesture change away from write, or 0.35 s with no movement.
12. **What are the limitations?**
    Single-stroke digits only, fast writing loses points, 1/7 and 5/6/8 can
    confuse, lighting affects hand tracking, and MediaPipe can false-positive on
    hand-like images.

---

## Marks checklist

- [ ] `--demo` shows 12+3 = 15.
- [ ] Live hand tracking + skeleton.
- [ ] A digit is written and recognised.
- [ ] An operator gesture is shown.
- [ ] Evaluation gives the correct result.
- [ ] Clear/undo demonstrated.
- [ ] `$1` steps explained with the score formula.
- [ ] Safe evaluator explained (no `eval`).
- [ ] Tests shown passing.
- [ ] Limitations stated.

## If something goes wrong

| Problem | Quick fix |
|---------|-----------|
| Hand not detected | More light, plain background, closer to camera |
| Digit is `?` | Write bigger/slower; `--min-score 0.4` |
| 1 looks like 7 | Draw 1 as one straight line; 7 with a top bar |
| Operator repeats | Release the gesture fully before repeating |
| Camera fails | `python main.py --demo` |
| Everything fails | `python main.py --demo` + show tests |

## One-line summary

*"MediaPipe tracks the index fingertip, I record and simplify its path, the $1
Unistroke Recognizer matches it against digit templates, gestures supply the
operator, and a restricted `ast` evaluator computes the result."*
