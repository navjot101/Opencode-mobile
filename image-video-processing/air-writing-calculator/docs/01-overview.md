# 01 — Overview

**SkyCalc** turns a webcam into a calculator.  The index finger is the pen:
write a digit, switch to an operator gesture, write the next number, then
make a fist to evaluate.  A dark HUD shows the expression, a live preview of
the result, the last three calculations, the recognised digit candidates and
the current hand gesture.

![Demo result](screenshots/skycalc-demo.png)

## Features

- **MediaPipe Hand Landmarker (Tasks API, VIDEO mode)** with the existing
  `models/hand_landmarker.task`.
- **Rule-based gestures** — no training: seven gestures from finger-extension
  distances (`gestures.py`).
- **Air writing** — the index fingertip is smoothed with a `PointSmoother`
  (α = 0.5); points are added when the finger moves more than 3 px.
- **Stroke finalisation** — when the gesture leaves `WRITE`, or after 0.35 s
  without movement (pen lift), the stroke is simplified with RDP and sent to
  the recogniser.
- **$1 Unistroke Recognizer** — resample to 64 points, indicative-angle
  rotation, scale/translate normalisation and a ±45° golden-section search.
  13 templates: 0–9 plus a second shape for **1**, **4** and **7**.  Low
  confidence (< 0.55 by default) is shown as `?` instead of a guessed digit.
- **Safe expression evaluator** — only `0-9 . + - * / ( )` and an AST
  allow-list; `eval()` is never called.  Division by zero shows `undefined`.
- **Polished HUD at 768×576** — top bar, translucent expression card, accent
  result, candidates, history, gesture/confidence pill, toast messages and a
  `T` tips overlay.
- **`--demo` mode** — injects a synthetic 21-landmark hand that writes
  `12+3`, holds `+`, writes `3`, holds a fist, and prints `15`.  No camera
  required, so the complete pipeline can be demonstrated and screenshotted.

## Gesture map

The full rule is documented in [03-algorithm.md](03-algorithm.md), but the
table is the contract:

| Gesture | Thumb | Index | Middle | Ring | Pinky | Action |
|---|---|:---:|:---:|:---:|:---:|---|
| `WRITE` | – | ✓ | – | – | – | append stroke points |
| `MULTIPLY` | – | ✓ | ✓ | – | – | insert `*` |
| `DIVIDE` | – | ✓ | ✓ | ✓ | – | insert `/` |
| `MINUS` | – | ✓ | ✓ | ✓ | ✓ | insert `-` |
| `EQUALS` | – | – | – | – | – | evaluate |
| `CLEAR` | ✓ | ✓ | ✓ | ✓ | ✓ | clear |
| `PLUS` | ✓ | – | – | – | – | insert `+` |

`–` means "don't care" for the four long fingers; the thumb is ignored for
the index-based gestures because it often drifts while writing.

Operator gestures fire after being held for **0.8 s**, and must be released
(gesture changes) before they can fire again.  This prevents a single wave of
the hand from inserting `++++`.

## Controls

| Input | Action |
|---|---|
| index-only gesture | write |
| operator gestures | `+ − × ÷` after a 0.8 s hold |
| fist | evaluate |
| open palm | clear |
| `Enter` | evaluate |
| `Backspace` | remove the last expression character |
| `C` | clear expression + ink |
| `T` | toggle the gesture guide |
| `Q` / `Esc` | quit |

## Run commands

Run once `bash setup.sh` (see the project README) if the environment is not ready yet.

```bash
python main.py                                  # webcam
python main.py --source sample.mp4
python main.py --source sample.jpg
python main.py --demo                           # synthetic hand, 12+3 = 15
python main.py --demo --save-dir docs/screenshots
python main.py --demo --min-score 0.75          # stricter recogniser
python main.py --demo --stroke-color '#FFB45A'  # different ink
```

Headless (no window) runs used for the screenshots:

```bash
python main.py --source sample.jpg --headless \
  --max-frames 10 --save-frame 6 --save-dir docs/screenshots

python main.py --source sample.mp4 --headless \
  --max-frames 60 --save-frame 40 --save-dir docs/screenshots
```

Both produce `skycalc-0006.png` / `skycalc-0040.png` in `docs/screenshots/`
and exit without a hand ever being detected — the HUD still renders.

## Screenshots

| Image | What it shows |
|---|---|
| ![Demo writing](screenshots/skycalc-demo-writing.png) | Synthetic hand has written `12`, the `+` gesture fired and its toast is visible. |
| ![Demo result](screenshots/skycalc-demo.png) | `12+3 = 15`, history, top-3 candidates and the `EQUALS` gesture pill. |
| ![Still image](screenshots/skycalc-0006.png) | Headless run on `messi5.jpg`; MediaPipe finds the footballer's hand and shows `CLEAR`. |
| ![Video](screenshots/skycalc-0040.png) | Headless run on `vtest.avi`; no hand, `NO HAND` pill, empty expression. |

## Files

| File | Purpose |
|---|---|
| `main.py` | MediaPipe loop, `SkyCalc` state machine, HUD, `--demo` |
| `gestures.py` | `finger_states()` and `classify()` |
| `recognizer.py` | `$1` implementation and templates |
| `calculator.py` | `evaluate()`, `append_digit()`, `append_operator()` |
| `tests/` | `unittest` suites (recogniser, gestures, calculator) |
| `docs/` | this write-up and screenshots |
