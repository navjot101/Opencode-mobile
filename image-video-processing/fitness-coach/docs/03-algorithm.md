# 03 — Algorithm

All the formulas are implemented in `form_logic.py` (and `shared/geometry.py`
for the angle). They are plain maths, so the unit tests call them directly.

## 1. Joint angle

Three landmarks `a`, `b`, `c` form an angle at the middle point `b`.

```
        a
         \
          \  θ
           b──────────── c
```

Two vectors start at `b`:

```
u = a - b
v = c - b
```

`angle_deg(a, b, c)` uses the direction of each vector:

```
θ = |atan2(v.y, v.x) - atan2(u.y, u.x)|
if θ > 180: θ = 360 - θ
```

The result is always **0°–180°** and does not depend on the distance between
the joints. A straight limb gives 180°, a folded limb gives a small angle.

Examples:

| Pose | Angle |
|------|-------|
| arm straight down | ~170–175° |
| elbow bent to 90° | 90° |
| squat, thigh parallel to the floor | ~90–100° |
| standing leg | ~175–180° |

Only 2-D pixel coordinates are used, so the app assumes the movement happens
roughly parallel to the camera. That is why squats need a side view and curls
need a front view.

## 2. Exponential moving average (EMA)

The raw angle is noisy because landmarks move by a pixel or two every frame.
The app smooths it with:

```
s₀ = x₀
sₜ = α · xₜ + (1 - α) · sₜ₋₁        α = 0.35
```

- `xₜ` is the raw angle this frame.
- `sₜ` is the smoothed angle used by the counter.
- α close to 1 follows the raw value; close to 0 is very smooth but laggy.

With α = 0.35 the filter forgets about 65 % of the previous value each frame,
so it reacts within two or three frames (≈ 0.1 s at 30 FPS) but removes most
single-frame jumps. That is fast enough for a 1–2 second rep and slow enough to
stop jitter from triggering the state machine.

The EMA is reset when the exercise changes and when the person has been out of
frame for a second.

## 3. Rep state machine

Each exercise has two thresholds:

- **down** — the angle that means "you reached the bottom / top of the rep".
- **up** — the angle that means "you returned to the start".

The gap between them is deliberate hysteresis. For a squat, a knee angle of
99° is "down" and 101° is still "down"; only a clear return above 160° counts.

| Current state | Condition | Next state | What happens |
|---|---|---|---|
| `UP` | `angle < down` | `DOWN` | start a rep: save the angle, reset lean, `down_frames = 1` |
| `DOWN` | `angle ≤ up` | `DOWN` | `down_frames += 1`, keep the lowest angle and worst lean |
| `DOWN` | `angle > up` and `down_frames < 2` | `DOWN` | ignore: one noisy frame is not a rep |
| `DOWN` | `angle > up` and `down_frames ≥ 2` | `UP` | **count 1 rep**, score it, log it, reset the rep |

`down_frames` counts how many frames the body has already spent in the bottom
part. The frame where the angle crosses `up` is not counted as "held", which is
why a two-frame dip-and-rise is rejected. A real rep spends many frames between
the thresholds.

The counter never counts on the way down, so a half rep does not score. It also
cannot double-count around a threshold because the state only leaves `DOWN`
once, and after counting it returns to `UP`.

## 4. Thresholds

| Exercise | Joint | down | up | target | Why |
|---|---|---|---|---|---|
| Squat | knee | 100° | 160° | 75° | standing leg ≈ 175°; parallel thigh ≈ 90–100°; 160° means almost straight before counting |
| Bicep curl | elbow | 65° | 155° | 40° | arm down ≈ 170°; a full curl ≈ 35–50°; 155° means the arm is back down |
| Shoulder press | elbow | 70° | 160° | 45° | hands at shoulders ≈ 70–80°; overhead ≈ 170°; 160° means locked out |

The **target** is the angle used for a full-marks rep. It is a little beyond
the `down` threshold so a barely-legal rep scores about 50 rather than 100.

`--threshold-scale` multiplies all three numbers (down, up, target). It is a
quick calibration knob: `0.9` makes every rep harder, `1.1` makes it easier.
Because all three scale together, the shape of the score does not change.

## 5. Quality score

`score_rep(exercise, min_angle, torso_angle)` returns an integer 0–100.

```
span   = down - target
depth  = (down - min_angle) / span
score  = 50 + 50 * clamp01(depth)

if exercise is squat and torso_angle > 25:
    score -= min(40, (torso_angle - 25) * 1.2)

return round(clamp(score, 0, 100))
```

What this means:

- A rep that only just crosses the `down` threshold gets **50**.
- A rep that reaches the `target` angle (or deeper) gets **100**.
- Anything in between is a straight line, which is easy to explain and hard to
  game.
- Squats lose 1.2 points per degree of lean beyond 25°, capped at 40 points.
  So a very bent-over squat still scores something, but cannot reach 100.

### Torso lean (squats only)

The lean is measured with the shoulder, hip and knee:

```
fold  = angle(shoulder, hip, knee)          # 180° when the body is straight
thigh = angle(knee, hip, straight up)       # how far the thigh moved
lean  = |fold - thigh|
```

The thigh rotates a lot in a normal squat, so subtracting its angle leaves only
the part that comes from the chest. Upright torso → 0°; a 30° forward lean →
30°. The points are in pixels, so the aspect ratio is respected.

The same rule is used for the live cue: above 25° the coach says
**"Straighten up"** before saying anything about depth.

## 6. Rep progress ring

The ring around the rep counter shows how far the current rep has travelled:

```
progress = clamp((up - angle) / (up - down), 0, 1)
```

- 0 when the joint is at or above the `up` angle,
- 1 when it reaches the `down` angle,
- values above 1 are clamped, so going deeper just keeps the ring full.

The angle card uses the same number as a percentage ("70 % depth" for squats,
"70 % range" for arms).

## 7. Complexity

Per frame:

- one pose inference (fixed cost for the model),
- a constant number of arithmetic operations: a square root inside `atan2`, a
  few multiplications, one EMA update,
- constant drawing work.

So the algorithm is **O(1) per frame** and **O(1) memory**. The only thing that
grows is the CSV file, one row per rep; the in-memory list of rep qualities
also grows with the number of reps, which is tiny and only used for the average.
