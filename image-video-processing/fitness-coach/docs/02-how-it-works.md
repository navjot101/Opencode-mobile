# 02 — How it works

This page follows one frame from the camera to the screen. The whole app is a
single loop; nothing is stored between frames except a few numbers.

## The pipeline in one picture

```
 ┌──────────┐   ┌──────────┐   ┌───────────────┐   ┌──────────────────┐
 │ webcam / │──▶│ resize + │──▶│  RGB frame    │──▶│ MediaPipe Pose   │
 │ file     │   │ BGR frame│   │               │   │ 33 landmarks     │
 └──────────┘   └──────────┘   └───────────────┘   └────────┬─────────┘
                                                            │
                        ┌───────────────────────────────────┘
                        ▼
              ┌──────────────────┐
              │ pick left/right  │  average visibility of 3 joints
              └────────┬─────────┘
                       ▼
              ┌──────────────────┐
              │ joint angle      │  squat: hip-knee-ankle
              │ (atan2)          │  curl/press: shoulder-elbow-wrist
              └────────┬─────────┘
                       ▼
              ┌──────────────────┐
              │ EMA(α = 0.35)    │  smooth out landmark jitter
              └────────┬─────────┘
                       ▼
              ┌──────────────────┐     UP / DOWN
              │ rep state machine│───────────────┐
              └────────┬─────────┘               │
                       ▼                         ▼
              ┌──────────────────┐     ┌──────────────────┐
              │ score_rep()      │     │ cue + toast      │
              └────────┬─────────┘     └────────┬─────────┘
                       ▼                        ▼
              ┌─────────────────────────────────────────┐
              │ draw skeleton, ring, bars and text      │
              └─────────────────────────────────────────┘
```

## Step by step

### 1. Capture

`shared/app.py` opens the camera, video file or still image and gives us
BGR frames. It also handles the window, `--headless`, `--record` and
`--max-frames`, so the project code stays short. Webcam frames are mirrored by
default (files are not), which feels natural to the person exercising.

Very small inputs (under 540 px tall) are scaled up a little before drawing,
otherwise the HUD would have no room.

### 2. BGR → RGB

OpenCV reads colours as BGR; MediaPipe expects RGB. `shared/landmarker.py` does
the conversion with `cv2.cvtColor` inside `mp_image()`.

### 3. Pose detection

MediaPipe Pose returns **33 landmarks** per person. Each landmark has:

- `x`, `y` — normalised to 0..1 (multiply by frame width/height for pixels),
- `z` — rough depth (not used by this project),
- `visibility` — 0..1, how sure the model is that the joint is visible.

The app runs the landmarker in `VIDEO` mode, which tracks the person between
frames. The timestamp must always increase, so `Ticker` adds ~33 ms per frame.

The landmarks used here:

| Body part | Left | Right | Used for |
|-----------|------|-------|----------|
| Shoulder | 11 | 12 | arm angle, torso lean |
| Elbow | 13 | 14 | middle joint of curls and presses |
| Wrist | 15 | 16 | end of the arm |
| Hip | 23 | 24 | leg angle, torso lean |
| Knee | 25 | 26 | middle joint of the squat |
| Ankle | 27 | 28 | end of the leg |

MediaPipe numbers the right-side landmark exactly one higher than the left
side, which is why `Exercise.right` is just `tuple(i + 1 for i in joints)`.

### 4. Choose the side

People rarely face the camera perfectly, so one side is often cleaner. For the
three measured joints of the current exercise, the app averages the visibility
scores and keeps the side with the higher average. Averaging three numbers is
much steadier than looking at a single wrist that may be behind the body.

`pick_side()` in `form_logic.py` does this and returns `"left"` or `"right"`.

### 5. Measure the joint angle

The three landmarks are converted to pixel coordinates (so the image aspect
ratio does not distort the angle) and passed to `angle_deg()` from
`shared/geometry.py`. The middle landmark is the vertex:

- Squat: **hip → knee → ankle**, angle at the knee. A straight leg is ~180°;
  a deep squat is ~70–90°.
- Curl / press: **shoulder → elbow → wrist**, angle at the elbow. A straight
  arm is ~170°; a full curl is ~40°.

### 6. Smooth the angle

The raw angle jumps around by a few degrees from frame to frame. An exponential
moving average with α = 0.35 removes most of that jitter:

```
smooth = 0.35 * raw + 0.65 * previous_smooth
```

A new exercise (or a fresh pose after a long gap) resets the filter so it does
not drag an old value along.

### 7. Rep state machine

The smoothed angle feeds `RepCounter.update()`:

```
            angle < down_threshold
   ┌────────┐ ───────────────────▶ ┌────────┐
   │   UP   │                      │  DOWN  │
   └────────┘ ◀─────────────────── └────────┘
            angle > up_threshold
            and held ≥ 2 frames      → count one rep
```

The two thresholds are far apart (for example 100° and 160° for a squat). That
gap is the **hysteresis**: small wiggles near one threshold cannot flip the
state back and forth. The DOWN stage must also have lasted at least two frames
before the return is accepted, so a single noisy frame cannot add a rep.

The counter also remembers the lowest angle and the worst torso lean of the
rep; both are used for the score.

### 8. Score the rep

When the rep finishes, `score_rep()` turns the lowest angle into 0–100:

- reaching the "down" threshold = 50 points,
- reaching the exercise's target angle = 100 points,
- squats lose up to 40 points if the chest leans more than 25°.

The formula is explained in [03-algorithm.md](03-algorithm.md).

### 9. Coach and log

`CueBook` looks at the stage, the angle and the torso lean and returns one
short sentence. The tone decides the colour: green for good, yellow for a
correction, grey when no pose is visible.

If a rep was counted, `SessionLog` appends a CSV row immediately and a toast is
shown for 1.4 s. Writing on every rep means a crash never loses the earlier
ones.

### 10. Draw the HUD

`main.py` draws everything in this order:

1. pose skeleton (`draw_pose`) and the measured limb/angle label,
2. top bar, left cards (reps, angle, form), right cards (setup, session, cue),
3. the "Step into frame" panel if no pose is visible,
4. key hints,
5. rep toast.

Panels are translucent rounded rectangles, so the person stays visible behind
them. Panel sizes come from one scale factor based on the frame size, which
keeps margins and font sizes consistent at 1280×720 and 768×576.

## No pose detected

If `pose_landmarks` is empty:

- the skeleton is simply not drawn;
- the left cards show `--` and the ring is empty;
- a centred panel says **Step into frame** with a short tip;
- after one second without a pose, the current rep stage and the EMA are reset.
  Session totals are kept. This stops a rep from being counted when you walk
  out of frame halfway down and come back later.

## Per-frame cost

For each frame the app does:

- one MediaPipe inference (the expensive part),
- a handful of `atan2`/multiplication operations (constant work),
- two coordinate conversions per measured landmark,
- drawing on one image.

Everything else is O(1): there is no list of history, no search, and no growing
buffer. Memory use is constant regardless of how long the session runs.
