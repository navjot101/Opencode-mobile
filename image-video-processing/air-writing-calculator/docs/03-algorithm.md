# 03 — Algorithms

This page is the "explain it to a classmate" reference.  All thresholds are
defined in the code and repeated here so the behaviour is predictable.

## 1. Finger extension (gestures.py)

Let `w` be the wrist (landmark 0), `t_f` the tip of finger *f* and `p_f` its
PIP joint:

| Finger | Tip | PIP |
|---|---|---|
| index | 8 | 6 |
| middle | 12 | 10 |
| ring | 16 | 14 |
| pinky | 20 | 18 |

A finger counts as extended when

```
dist(w, t_f) > 1.10 · dist(w, p_f)
```

The 1.10 margin is important: MediaPipe landmarks jitter by a pixel or two,
and without a margin a slightly bent finger would flicker between states.
The test is scale invariant because both sides are distances from the same
wrist.

The thumb cannot use that rule (it points sideways).  Instead we measure how
far the tip has moved away from the index MCP (landmark 5):

```
tip_to_index = dist(thumb_tip(4), index_mcp(5))
palm_width   = dist(thumb_mcp(2), index_mcp(5))

extended = tip_to_index > 1.10 · palm_width
        or tip_to_index > 0.50 · dist(thumb_tip(4), wrist)
```

Folding the thumb curls the tip towards the index MCP, so `tip_to_index`
collapses to roughly 0.1–0.2 × palm width.  Opening it moves the tip out to
roughly 1.5–2 × palm width.  The second clause is a fallback normalised by
the tip-to-wrist reach, which keeps the rule usable on small hands in the
frame.  The five booleans are then pattern-matched:

```python
if all five:                         CLEAR
elif thumb and no long finger:       PLUS
elif no long finger:                 EQUALS
elif index and count == 1:           WRITE
elif index, middle and count == 2:   MULTIPLY
elif index, middle, ring, count==3:  DIVIDE
elif all four long fingers:          MINUS
else:                                UNKNOWN
```

The thumb is intentionally ignored for `WRITE`/`MULTIPLY`/`DIVIDE`/`MINUS`,
because a relaxed thumb often half-extends while the user draws.

**Complexity:** 15 distance calculations, O(1).

## 2. Pointer smoothing and stroke building (main.py)

The raw index tip `x_t` is noisy.  A first-order exponential moving average is
used:

```
p_0 = x_0
p_t = α · x_t + (1 − α) · p_{t−1},      α = 0.5
```

`α = 0.5` is a compromise: low enough to remove jitter, high enough that the
pen does not lag noticeably behind the finger.  `shared.geometry.PointSmoother`
implements exactly this.

A point is appended only if `dist(p_t, last) > 3 px`.  Together with the
smoother this turns a 30 fps stream into a compact, stable stroke.

Finalisation rules:

- **gesture change away from `WRITE`** → finalise immediately;
- **0.35 s without a new point** → finalise (pen lift) but stay in `WRITE`;
- after an idle finalisation the finger must move 6 px before a new stroke
  starts, otherwise a stationary finger would immediately create a 1-point
  stroke.

When a stroke is finalised:

1. the raw points are kept for rendering;
2. `rdp(points, 2.5)` removes redundant points while keeping corners;
3. the simplified stroke goes to `$1`.

RDP with ε = 2.5 px typically reduces a 100-point stroke to 10–30 points.  The
recogniser resamples to exactly 64 anyway, so simplification is mainly a
noise filter and a speed-up.

## 3. The $1 Unistroke Recognizer (recognizer.py)

$1 (Wobbrock, Wilson & Li, 2007) is designed for single-stroke gestures.  A
digit is a single stroke, so it fits perfectly.

### Step 1 — resample to N = 64 points

Given the stroke `P = p_0 … p_{m−1}`, compute its total length

```
D = Σ_{i=1}^{m−1} ||p_i − p_{i−1}||
```

and walk along the polyline placing a new point every `D / (N − 1)` pixels.
The result has exactly 64 points with equal arc-length spacing.  This makes
the match independent of drawing speed, frame rate and the number of captured
points.

### Step 2 — rotate to the indicative angle

With centroid `c = (1/N) Σ p_i` and first point `p_0`:

```
θ_0 = atan2(c_y − p_0,y , c_x − p_0,x)
P'  = rotate(P, −θ_0)
```

The line from the first point to the centroid now points along +x.  This
removes most of the rotation difference between two drawings.  Rotation is
performed around the centroid.

### Step 3 — scale and translate

Let `w = max x − min x`, `h = max y − min y`.  Scale so the longest bounding
box side is 1:

```
s = 1 / max(w, h)
p'' = (p' − c) · s
```

The centroid ends up at the origin.  Translation and scale are now normalised
away.

### Step 4 — best rotation by golden-section search

The indicative angle is only approximate (the first point of a circle is
arbitrary).  Search θ in `[−45°, +45°]` for the rotation that minimises the
average point distance to the template:

```
d(θ) = (1/N) Σ_{i=0}^{N−1} || rotate(P'', θ)_i − T_i ||
```

`d(θ)` is unimodal enough over this range for a golden-section search.  With
`φ = (√5 − 1)/2 ≈ 0.618`:

```
lo, hi = −45°, +45°
c = hi − φ(hi − lo)
d = lo + φ(hi − lo)
repeat ~16 times:
    if d(c) < d(d):  hi, d = d, c
    else:            lo, c = c, d
```

We also evaluate θ = 0 explicitly: an identical stroke must score exactly
1.0, and the numerical search might otherwise stop at 0.0001 rad.

### Step 5 — score

```
score = 1 − d(θ*) / half_diagonal
half_diagonal = 0.5 · √(w² + h²)
```

`half_diagonal` is half the diagonal of the candidate's normalised bounding
box, so it is the largest possible average error for a shape of that size.
A perfect match scores 1.0; unrelated shapes score near 0.  SkyCalc rejects
below **0.55**, which the tests confirm is above the random-garbage range
(0.42–0.50) but below all self-variants (≥ 0.8).

`recognize()` returns `(label, score, top3)`.  Scores are aggregated per
label (so the two `1` templates do not occupy two of the top three slots).

### Templates

13 templates are prepared once at import time:

| Digit | Shapes |
|---|---|
| 0 | ellipse, counter-clockwise from the top |
| 1 | short lead-in + vertical; plain vertical |
| 2 | top arc + diagonal + base |
| 3 | two right-facing arcs |
| 4 | diagonal + crossbar + down; a second, narrower variant |
| 5 | top bar + left stem + bottom bulge |
| 6 | descending tail + bottom loop |
| 7 | top bar + diagonal; a second variant with a bent leg |
| 8 | two joined loops |
| 9 | top loop + descending tail |

Round digits are generated from `_arc()` calls instead of long coordinate
lists, which keeps the file short and the curves smooth.

### Invariance and complexity

- **Translation invariant** (centroid → origin).
- **Scale invariant** (bounding box → size 1).
- **Rotation invariant** (indicative angle + ±45° search).
- **Not** reflection invariant, and not stroke-order invariant: drawing a
  digit backwards gives a poor score.  That is normal for $1 and is a known
  limitation (see testing notes).

For `N = 64` points and `T = 13` templates, one recognition evaluates about
`T × 17` rotations; each rotation is an O(N) distance sum, so the cost is
**O(T · K · N)** with `K ≈ 17`, i.e. ~14 000 point distances.  Measured on
the supplied venv: **≈ 12.6 ms** per recognition in pure Python.  It runs
once per finished stroke, never per frame, so it is invisible in the 30 fps
loop.

## 4. Safe evaluation (calculator.py)

`eval()` is forbidden.  Instead:

1. The string must contain only `0123456789.+-*/()`.
2. Two adjacent operators are rejected (`2++3`), while a leading unary minus
   is allowed.
3. `ast.parse(expr, mode="eval")` builds a tree.
4. A recursive walk allows only:
   - `ast.Constant` with an `int` or `float` (not `bool`),
   - `ast.BinOp` with `Add`, `Sub`, `Mult`, `Div`,
   - `ast.UnaryOp` with `UAdd`, `USub`.
5. Anything else — a name, a call, an attribute, `**`, `%`, a list — raises
   `ValueError`.
6. `ZeroDivisionError` is caught and returned as the string `"undefined"`.

Examples:

| Input | Result |
|---|---|
| `1+2*3` | `7` |
| `(1+2)*3` | `9` |
| `10/2` | `5` |
| `1/0` | `undefined` |
| `2++3` | `ValueError` |
| `abc` | `ValueError` |
| `__import__('os')` | `ValueError` |

## 5. Gesture debounce

Each non-writing gesture has a timer:

```
on gesture change:  since = now; fired = False
while held:         if now − since ≥ 0.8 and not fired:
                        trigger(); fired = True
```

Because `fired` only resets when the gesture changes, the user must **release**
the gesture before it can repeat.  A progress bar under the gesture pill shows
how long the hold still needs.
