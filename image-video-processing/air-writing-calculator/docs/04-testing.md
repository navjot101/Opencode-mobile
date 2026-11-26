# 04 — Testing

> `sample.jpg` / `sample.mp4` are included in this folder, so every command
> below can be run as-is. Swap in your own recording whenever you like.

Run once `bash setup.sh` and `source .venv/bin/activate`, then use these commands from this folder.

## Unit tests

```bash
python -m unittest discover -s tests -v
```

Result: **23 tests, all OK** (≈ 1 s).  The suite is plain `unittest` and
needs no camera, video or network.

### Recogniser (`tests/test_recognizer.py`)

For every digit 0–9 the test takes each template, adds jitter of ±0.01,
scales it by 0.7 / 1.0 / 1.4, rotates it by ±30° and resamples it to 64
points.  The requirement is at least 80 % correct per digit.

Measured over a larger run of **40 variants per template**:

| Digit | Correct | Accuracy |
|---|---:|---:|
| 0 | 40 / 40 | 100 % |
| 1 | 80 / 80 | 100 % (two templates) |
| 2 | 40 / 40 | 100 % |
| 3 | 40 / 40 | 100 % |
| 4 | 80 / 80 | 100 % (two templates) |
| 5 | 40 / 40 | 100 % |
| 6 | 40 / 40 | 100 % |
| 7 | 80 / 80 | 100 % (two templates) |
| 8 | 40 / 40 | 100 % |
| 9 | 40 / 40 | 100 % |
| **Overall** | **520 / 520** | **100 %** |

Caveat: this is a **closed-set synthetic** test — the variants are distorted
copies of the templates themselves.  It proves the $1 implementation is
rotation/scale/translation invariant, not that real air handwriting is 100 %
accurate.  Real errors are discussed under limitations.

Other assertions:

- identical template input → score ≈ **1.0**;
- random uniform garbage (10 fixed seeds) → best score **0.42–0.50**, all
  below the 0.55 rejection threshold;
- `top3` has three entries, sorted descending, and its first entry is the
  returned label;
- empty/one-point input returns `("?", 0.0, [])`.

### Gestures (`tests/test_gestures.py`)

A synthetic 21-point hand is built with the wrist at `(0.5, 0.8)` and fingers
pointing up.  Extended tips are placed above the PIP; folded tips are placed
beside the MCP.  All seven required patterns map correctly:

| Test | Expected | Result |
|---|---|---|
| index only | `WRITE` | OK |
| index + middle | `MULTIPLY` | OK |
| index + middle + ring | `DIVIDE` | OK |
| four long fingers | `MINUS` | OK |
| fist | `EQUALS` | OK |
| open palm (5) | `CLEAR` | OK |
| thumb only | `PLUS` | OK |
| finger state list | `[F,T,T,F,F]` | OK |
| `None` landmarks | `UNKNOWN` | OK |

### Calculator (`tests/test_calculator.py`)

| Expression | Expected | Result |
|---|---|---|
| `1+2*3` | `7` | OK |
| `(1+2)*3` | `9` | OK |
| `10/2` | `5` | OK |
| `1/0` | `undefined` | OK |
| `5/(2-2)` | `undefined` | OK |
| `-3+5` | `2` | OK |
| `2++3`, `abc`, `__import__('os')`, `2+`, ``, `()`, `1..2`, `2**8`, `5%2` | rejected | OK |
| append / backspace / operator replacement | — | OK |

## Demo mode (full pipeline, no camera)

```bash
python main.py --demo --save-dir docs/screenshots
```

Output:

```
[demo]   2.50s  recognized 1 (score 0.97)
[demo]   5.20s  recognized 2 (score 0.80)
[demo]   6.03s  operator +
[demo]   8.70s  recognized 3 (score 0.93)
[demo]   9.60s  equals 12+3 = 15
[demo] final expression: 12+3
[demo] final result:     = 15
[demo] history:          [('12+3', '15')]
[demo] saved docs/screenshots/skycalc-demo-writing.png
[demo] saved docs/screenshots/skycalc-demo.png
```

The demo injects a synthetic 21-landmark hand.  It writes `1` and `2`,
waits 0.35 s so the idle rule finalises each stroke, holds thumb-only `PLUS`
for 0.8 s, writes `3`, then holds a fist for `EQUALS`.  The recognition
scores (0.80–0.97) are lower than the template test because the smoothed
finger path is not exactly the template shape.

`--min-score 0.99` rejects every demo digit and prints an empty expression,
which verifies the rejection path as well.

## Headless runs on files

```bash

python main.py --source sample.jpg --headless \
  --max-frames 10 --save-frame 6 --save-dir docs/screenshots
# → [SkyCalc] saved docs/screenshots/skycalc-0006.png
# → processed 10 frames in 0.4 s

python main.py --source sample.mp4 --headless \
  --max-frames 60 --save-frame 40 --save-dir docs/screenshots
# → [SkyCalc] saved docs/screenshots/skycalc-0040.png
# → processed 60 frames in 1.5–2.5 s (~24–40 fps including MediaPipe)
```

No hand is required: when `hand_landmarks` is empty the app finalises any
stroke, draws `NO HAND` and keeps rendering.  Neither command crashes.

`messi5.jpg` is 548×342 and is upscaled to 923×576 for HUD readability.
Interestingly MediaPipe detects the footballer's real hand and classifies it
as open palm (`CLEAR`); if that image were looped long enough, the 0.8 s hold
would clear the (already empty) expression.  It is a useful example of both
successful hand tracking and a false-positive gesture.

## Screenshots

| File | Description |
|---|---|
| `docs/screenshots/skycalc-demo-writing.png` | `12+` inserted, ink visible, `+` toast, candidates |
| `docs/screenshots/skycalc-demo.png` | final `12+3 = 15`, history, `EQUALS` pill |
| `docs/screenshots/skycalc-0006.png` | headless `messi5.jpg`, hand tracked, `CLEAR` |
| `docs/screenshots/skycalc-0040.png` | headless `vtest.avi`, `NO HAND`, HUD intact |

## Limitations

These are honest limitations of a small, dependency-free demo:

1. **Real handwriting is harder than the synthetic test.**  Templates are
   clean strokes.  A real finger path wobbles, overshoots and self-intersects;
   expect lower accuracy than the synthetic 100 %.
2. **Fast writing.**  At 30 fps a quick stroke gives few points and can lose
   shape; a very fast stroke may also be split by the 0.35 s idle rule.
3. **Similar digits 1/7 and 5/6/8.**  The second templates for 1, 4 and 7
   help, but a plain vertical `1` after rotation resembles part of `7`.
   There is no `S` template, so a written `5` that curves like `S` can go
   either way.
4. **Single-stroke assumption.**  A `4` drawn with a pen lift, or a `7` with
   a crossbar, is not supported as two strokes.  The recogniser sees each
   stroke separately.
5. **Rotation range.**  The search is ±45° after the indicative-angle
   correction.  Writing a digit more than ~45° away from normal can fail.
6. **Stroke order.**  $1 compares points in order.  Drawing a digit backwards
   usually scores low.
7. **Lighting / occlusion / distance.**  MediaPipe needs a visible, reasonably
   lit hand.  Hands that are too small, blurry or partly hidden produce noisy
   landmarks; the 1.1 margin and 0.35 s idle cannot fix missing data.
8. **Gesture false positives.**  Hand-like shapes in photos/videos can trigger
   a gesture (see `messi5.jpg`).  A real deployment would require a
   confidence gate on handedness plus a temporal filter.
9. **One hand, no depth.**  `z` coordinates are ignored, so a finger pointing
   at the camera can look like a folded finger in 2D.
10. **After `=`** a new digit appends to the old expression rather than
    starting a new one; the user must press `C`/open palm to start fresh.
11. **Parentheses** are supported by the evaluator but cannot be entered by
    gesture or keyboard; they are only exercised by tests.

## Ideas for improvement

- Segment strokes by fingertip speed (pen-up detection) instead of a fixed
  0.35 s timeout, so fast writers are not cut off.
- Support two-stroke digits (4, 7 with crossbar) by combining the last two
  recognised strokes.
- Add a small "confidence margin" rule: if top1 − top2 < 0.05, ask again.
- Let the user record their own templates (a "training" screen) — still no ML.
- Use a Kalman filter or a One-Euro filter instead of the simple EMA for less
  lag at higher speeds.
- Add gesture temporal smoothing (require the same pattern for 3 frames).
- Add parentheses gestures or a small on-screen keypad as a fallback.
- Test with a real webcam dataset and report per-digit confusion matrices.
- Draw a friendly "write here" guide box and auto-scale strokes into it.
- Save history / expression across sessions.
