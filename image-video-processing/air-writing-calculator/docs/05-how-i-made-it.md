# 05 — How I made it

The build story, in the order it happened.

## 1. The idea

Writing with a mouse is easy; writing in the air with no surface is not. I
wanted a calculator with no keyboard: draw digits with a finger, use hand
gestures for `+ − × ÷`, and let the app evaluate the expression.

I deliberately avoided training a neural network. A classic **$1 Unistroke
Recognizer** is small, explainable and perfect for a lab project.

## 2. Tracking the hand

MediaPipe's **Hand Landmarker** returns 21 points per hand: wrist, thumb, index,
middle, ring and pinky joints. The fingertip of the index is point 8, the tip of
the middle finger is 12.

I convert the normalised coordinates to pixels and draw the hand skeleton so the
user can see the tracking works.

## 3. Recognising gestures (not digits yet)

The first useful signal was **which fingers are up**. A finger is "extended" if
its tip is farther from the wrist than its PIP joint (the middle joint) by a
small margin. The thumb is special, so I compare the thumb tip's distance to the
index base instead.

With that, seven gestures:
- index only → write,
- index+middle → ×,
- three fingers → ÷,
- four fingers → −,
- fist → =,
- open palm → clear,
- thumb only → +.

Operators need to be held 0.8 s so a hand passing through a shape does not fire
by accident.

## 4. Drawing

While the gesture is "write", I record the index tip. I smooth it with an
exponential average, add a point only if it moved more than ~3 px, and draw a
glowing polyline.

A stroke is finished when:
- the gesture changes away from write, **or**
- the finger stays still for 0.35 s.

Then I simplify the stroke with **RDP** (Ramer–Douglas–Peucker) so the
recogniser gets a clean path instead of hundreds of noisy points.

## 5. The $1 recogniser

I implemented the algorithm from the 2007 paper:

1. **Resample** to 64 equally spaced points — drawing speed no longer matters.
2. **Rotate** so the angle from the first point to the centroid is zero.
3. **Scale** the bounding box to size 1.
4. **Translate** the centroid to the origin.
5. **Golden-section search** over rotations in ±45°, then score:
   `1 − average_point_distance / half_diagonal`.

I defined 13 templates: one for each digit, with extra variants for 1, 4 and 7.
A score below 0.55 becomes `?` instead of a wrong digit.

The whole thing is about 200 commented lines — much easier to explain than a
trained model.

## 6. The calculator

Digits and operators are appended to a string. For evaluation I did **not** use
`eval()`. I parse the expression with Python's `ast` module and allow only:
- number literals,
- `+ − * /`,
- parentheses and unary minus.

Anything else is rejected, so `__import__("os")` cannot run. Division by zero
returns "undefined".

## 7. The HUD

The screen shows:
- the live camera and the ink canvas,
- the expression and the result in large text,
- the top-3 candidates while a stroke is recognised,
- the current gesture pill with a confidence,
- a short history of past calculations,
- key hints.

The ink is drawn twice (wide transparent + thin bright) to look like a glow.

## 8. Testing without a camera

This was the hardest practical problem: I had no webcam while building. I added
`--demo`, which feeds the **same state machine** synthetic strokes for `1`, `2`,
`+`, `3`, `=`. That proves the pipeline end-to-end and gives screenshots.

Unit tests cover:
- recogniser accuracy under jitter, scale and rotation,
- all seven gestures with a synthetic hand,
- the safe evaluator.

## 9. Problems and fixes

| Problem | Fix |
|---------|-----|
| Same digit looks different at different sizes | $1 resampling + scaling |
| Tilted writing failed | indicative-angle rotate + ±45° search |
| 1 vs 7 confusion | a second template for each |
| Hand shaking | point smoother + RDP |
| Two-stroke digits (some 4s) | template chosen for a single stroke; gesture guide tells the user |
| Operators triggered accidentally | 0.8 s hold + release |
| `eval()` is dangerous | `ast` allow-list parser |
| No camera while building | `--demo` + synthetic landmark tests |
| Photo falsely detected as a hand | documented; MediaPipe limitation |

## 10. What I would add

- multi-stroke recognition (`$P`/`$N`),
- an on-screen correction menu ("did you mean 7?"),
- more operators (decimal point, parentheses),
- storing the history to a file,
- a bigger template set from real users.

## 11. What I learned

- A classic algorithm can beat a neural network for a small, explainable task.
- Separating "what the hand is doing" (gesture) from "what was drawn" (stroke)
  makes the state machine much simpler.
- A demo mode is not a gimmick — it is how the project can be tested anywhere.
