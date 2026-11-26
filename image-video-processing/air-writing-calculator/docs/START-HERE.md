# START HERE — SkyCalc

SkyCalc turns your webcam into a calculator: write digits in the air with your
index finger, make a hand gesture for the operator, and the answer appears.

Three steps:

```bash
bash setup.sh                 # 1. install once
source .venv/bin/activate     # 2. activate every new terminal
python main.py                # 3. run
```

No webcam or no quiet space? Use the built-in demo:

```bash
python main.py --demo
```

It draws **12 + 3** with a synthetic hand and prints `= 15`.

---

## Gestures

| Hand shape | Meaning |
|------------|---------|
| Index finger only | **Write** (move your fingertip) |
| Index + middle | **×** |
| Index + middle + ring | **÷** |
| Four fingers | **−** |
| Fist | **=** (evaluate) |
| Open palm (5) | **Clear** |
| Thumb only | **+** |

Hold an operator for 0.8 s, then release before using it again.

Keyboard: `Enter` = evaluate · `Backspace` = undo · `C` = clear · `T` = tips ·
`Q` = quit.

---

## 60-second demo (for the teacher)

1. `python main.py --demo` if the camera is busy. It shows the full pipeline:
   strokes → recognised digits → `+` → `3` → `= 15`.
2. With a camera: write `1`, `2` slowly (index only), make an **index+middle**
   gesture for ×, write `3`, close your **fist** for equals.
3. Show the candidate card: top-3 digits and scores.
4. Press `C` and repeat one digit; show `?` if a stroke scores below 0.55.

---

## What is inside this folder?

| Item | What it is |
|------|------------|
| `main.py` | Camera loop, writing state machine, HUD, `--demo`. |
| `gestures.py` | Finger-extension rules → 7 gestures. |
| `recognizer.py` | The `$1` Unistroke Recognizer + digit templates. |
| `calculator.py` | Expression helpers + safe evaluator. |
| `shared/` | Video + HUD helpers (own copy). |
| `models/` | The MediaPipe hand model (already included). |
| `tests/` | 23 tests for recogniser, gestures and calculator. |
| `docs/` | Explanation, algorithm, lab notes, screenshots. |
| `sample.jpg` | A photo that exercises the hand detector. |
| `setup.sh` | Installs OpenCV + MediaPipe into `.venv`. |

---

## Docs map

- **[00 — Setup](00-setup.md)** — beginner install guide.
- **[01 — Overview](01-overview.md)** — features, gestures, screenshots.
- **[02 — How it works](02-how-it-works.md)** — the full pipeline.
- **[03 — Algorithm](03-algorithm.md)** — finger rules and `$1` formulas.
- **[04 — Testing](04-testing.md)** — accuracy and results.
- **[05 — How I made it](05-how-i-made-it.md)** — build story and fixes.
- **[06 — Lab evaluation](06-lab-evaluation.md)** — demo, viva, marks.
