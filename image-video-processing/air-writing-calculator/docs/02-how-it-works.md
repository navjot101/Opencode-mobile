# 02 — How it works

SkyCalc is one loop with a small, explicit state machine.  Nothing is
trained; every decision is a distance comparison, a threshold or a template
match.

## Pipeline

```
 ┌──────────────┐   ┌────────────────────────────┐
 │ camera /     │   │ shared.app.App frame loop  │
 │ video / image│──▶│ resize · FPS · headless    │
 └──────────────┘   └──────────────┬─────────────┘
                                   │ BGR frame
                                   ▼
                     ┌───────────────────────────┐
                     │ mp_image() + HandLandmarker│
                     │ VIDEO mode, 21 landmarks   │
                     └──────────────┬────────────┘
                                    │ (x, y) × 21
                                    ▼
                     ┌───────────────────────────┐
                     │ gestures.classify()        │
                     │ finger_states() → 7 names  │
                     └───────┬───────────┬────────┘
                             │           │
                    WRITE    │           │  PLUS / MULTIPLY / DIVIDE /
                             ▼           │  MINUS / EQUALS / CLEAR
              ┌──────────────────────┐   │
              │ PointSmoother(α=.5)  │   │
              │ stroke buffer        │   │   0.8 s hold + release
              │ append if Δ > 3 px   │   │           │
              └──────────┬───────────┘   │           ▼
                         │               │   ┌──────────────────────┐
      gesture changes or │               │   │ expression editing   │
      0.35 s without move│               │   │ + - * / = clear      │
                         ▼               │   └──────────┬───────────┘
              ┌──────────────────────┐   │              │
              │ rdp(points, ε=2.5)   │   │              │
              │ recognise(stroke)    │   │              │
              │  └─ $1, 64 points    │   │              │
              │ label + score + top3 │   │              │
              └──────────┬───────────┘   │              │
                         │ digit if score ≥ min-score   │
                         └───────────────┬──────────────┘
                                         ▼
                              ┌─────────────────────┐
                              │ expression string   │
                              │ "12+3"              │
                              └─────────┬───────────┘
                                        ▼
                              ┌─────────────────────┐
                              │ calculator.evaluate │
                              │ AST allow-list      │
                              └─────────┬───────────┘
                                        ▼
                              ┌─────────────────────┐
                              │ HUD render          │
                              │ ink · cards · hints │
                              └─────────────────────┘
```

## Stage by stage

### 1. Frames

`shared.app.App` handles the input source (`--source`), mirroring (webcam
only), recording, headless mode and screenshots.  Small inputs are upscaled
to at least 768×576 inside `main.py` so the fixed-size HUD remains readable;
the supplied 548×342 `messi5.jpg` therefore becomes 923×576.

### 2. Hand landmarks

`shared.landmarker.create_hand()` opens the MediaPipe Tasks Hand Landmarker in
`VIDEO` mode.  Each frame is converted with `mp_image()` and passed to
`detect_for_video()` with a strictly increasing timestamp from `Ticker`.
`result.hand_landmarks[0]` is a list of 21 normalised `(x, y)` landmarks
(0..1).  If no hand is present the app simply renders the HUD and finalises
any in-progress stroke.

### 3. Gesture classification

`gestures.classify()` returns `(name, [thumb, index, middle, ring, pinky])`.
The rules are deliberately simple:

- long fingers: tip farther from the wrist than the PIP joint by 1.1×;
- thumb: tip-to-index-MCP distance compared with the palm width and with the
  tip-to-wrist reach;
- the boolean pattern is looked up in the table from the overview.

### 4. Writing state machine

While the gesture is `WRITE`:

- the index fingertip (landmark 8) is smoothed with `PointSmoother(0.5)`;
- the first point starts a stroke;
- a new point is appended only when the smoothed pointer moved > 3 px, so a
  stationary finger does not create hundreds of duplicate points;
- after 0.35 s without movement the stroke is finalised ("pen lift") and the
  app waits until the finger moves 6 px away before starting a new stroke.

If the gesture changes away from `WRITE`, the current stroke is finalised
immediately, *before* the new operator is allowed to fire.  This ordering
matters: the last digit must be appended before `+` is inserted.

### 5. Recognition

The raw stroke stays in `self.strokes` for the pretty glowing display.  A
copy is simplified with RDP (ε = 2.5 px) and passed to
`recognizer.recognize()`.  `$1` resamples it to 64 points and compares it with
13 prepared templates.  A digit is appended only when the best score is at
least `--min-score` (0.55 default); otherwise the HUD shows `?` and a toast
asks the user to try again.

The newest stroke is drawn brightest.  Older strokes fade by 15 % per stroke
(down to 18 % brightness), while the expression card is an independent HUD
element and never fades.

### 6. Expression and evaluation

Digits are concatenated (`1`, then `2` → `12`).  Operators are appended with
small guards (a trailing operator is replaced, an empty expression rejects
`+`/`*`/`/`).  `Enter`, the fist gesture or the `EQUALS` pill call
`calculator.evaluate()`:

1. reject any character outside `0123456789.+-*/()`;
2. reject consecutive operators (`2++3`);
3. parse with `ast.parse(..., mode="eval")`;
4. recursively allow only numbers, `+ - * /`, unary `+ -`;
5. return `"undefined"` for `ZeroDivisionError`.

The result is stored in history (last 3) and displayed in accent green under
the expression.  A live preview (`= 7`) is shown even before `=` is pressed.

### 7. HUD

The HUD is drawn in this order: hand skeleton → glowing ink → pointer → top
bar → expression card → candidates → history → gesture pill/finger dots →
hold progress → key hints → optional tips overlay → toast.  Cards use
`shared.ui`'s rounded translucent panels, so the camera remains visible
behind them.

## Timing example (demo)

```
0.0 s  synthetic index fingertip starts tracing "1"
2.5 s  0.35 s idle → stroke finalised → recognised "1"
5.2 s  "2" finalised after its idle period
6.0 s  thumb-only PLUS held for 0.8 s → "+" inserted (toast)
8.7 s  "3" finalised
9.6 s  fist held for 0.8 s → evaluate 12+3 → "= 15"
9.6+   result, history and EQUALS pill stay on screen for the screenshot
```

The demo calls the **same** `SkyCalc.process()` / `SkyCalc.render()` methods
as the camera path; only the landmark source differs.  That is why it is a
useful end-to-end test: gestures, smoothing, stroke segmentation, RDP, `$1`,
expression parsing and HUD all run exactly as they would live.
