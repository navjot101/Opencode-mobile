# 05 — How I made it

This is the story of how the project was built, in the order I actually did it.
It is written so I can explain the project in a viva without memorising code.

## 1. The idea

I wanted a project that uses a live camera and does something useful, not just a
box around a face. A fitness coach felt good: everyone understands a squat, and
the result (a rep count and a form score) is easy to show in a lab.

## 2. First step: get the camera working

I started with the smallest possible OpenCV program:

```python
cap = cv2.VideoCapture(0)
ok, frame = cap.read()
cv2.imshow("test", frame)
```

That taught me two things: frames are BGR images (height × width × 3), and the
loop must call `cv2.waitKey(1)` to keep the window alive. I kept this loop in
`shared/video.py` so the later projects could reuse it.

## 3. Finding the body

I used MediaPipe's **Pose Landmarker** (the new Tasks API). It returns 33 points
per person: nose, shoulders, elbows, wrists, hips, knees, ankles and so on.
Each point has `x` and `y` between 0 and 1, plus a `visibility` score.

I multiplied `x` by the frame width and `y` by the height to get pixels, then
drew the skeleton with `cv2.line`.

## 4. Turning points into an angle

A rep is just a joint angle changing. For a squat I chose **hip → knee → ankle**;
for a curl and a press, **shoulder → elbow → wrist**.

The angle at the middle point uses `atan2`:

```
angle = |atan2(c - b) - atan2(a - b)|, fixed to 0..180°
```

I tested it on paper first: a right angle must return 90°, a straight leg 180°.
Those three cases became the first unit tests.

## 5. Choosing the visible side

The body has a left and a right side. If the person turns, one side is hidden.
I averaged the `visibility` of the three joints on each side and used the higher
one. This made the angle much more stable than always using the left side.

## 6. Problem: the angle jumps

Raw landmarks jitter by a few pixels every frame, so the angle vibrates. I added
an **EMA**: `smooth = α·new + (1−α)·old` with α = 0.35. It removes most of the
shake without adding much lag.

## 7. Problem: double counting

At first a rep was counted whenever the angle went below a threshold. That
counted the same rep many times when the angle hovered around the line.

The fix is a **two-threshold state machine** (hysteresis):
- `UP → DOWN` only when the angle is below the *down* threshold.
- `DOWN → UP` only when it is above the *up* threshold.
- A rep is counted on the second transition.
- A rep that is too fast (fewer than 2 frames at the bottom) is **thrown away
  completely**, so it cannot come back later.

That last rule was a bug I found while testing: a rejected dip stayed "remembered"
and got counted when the person next stood up. A test now covers it.

## 8. Scoring the form

A rep should not be worth the same as a half rep. The score starts at 50 for
just reaching the threshold and grows to 100 at the target depth. Squats also
lose points if the torso leans more than 25° forward, because that usually means
the back is doing the work.

The formula is in `form_logic.py` and in `03-algorithm.md`.

## 9. Making it look nice

The first version was white text on the raw camera. I added:
- a dark translucent top bar,
- a big rep ring,
- an angle card and a depth bar,
- a form bar with green/yellow/red,
- small "keyboard chips" at the bottom,
- a toast for each rep.

I tested the layout at **1280×720** and at **768×576**, and moved panels until
nothing overlapped the person.

## 10. Testing

I split the maths into `form_logic.py` so it could be tested without a camera.
27 tests feed made-up angles (for example `160, 150, 120, 95, 120, 150, 165`)
and check that exactly one rep is counted. I also ran the real app headless on
a photo and a video and saved screenshots.

## 11. Problems I hit and how I fixed them

| Problem | Fix |
|---------|-----|
| Angle jumped around | EMA smoothing |
| Same rep counted many times | two thresholds + minimum hold |
| Rejected fast rep counted later | reset the state completely |
| Wrong arm used when turned | pick the more visible side |
| Text overlapped at small sizes | layout tested at 768×576 |
| MediaPipe only has the new Tasks API | used `mp.tasks` + the `.task` model |
| No webcam on the build machine | `--source` accepts a photo or video, plus `--headless` |

## 12. What I would add next

- more exercises (lunges, plank hold),
- a graph of form over the whole session,
- voice cues,
- a 3-D angle instead of the 2-D camera angle.

## 13. What I learned

- Small image-processing steps are easier to test than one big function.
- Smoothing and hysteresis are simple ideas but they decide whether a demo
  feels "real" or "broken".
- A good HUD matters: the same algorithm feels much better with clear numbers.
