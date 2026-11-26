# 04 — Testing

> `sample.jpg` / `sample.mp4` are included in this folder, so every command
> below can be run as-is. Swap in your own recording whenever you like.


FormCoach was tested in two layers:

1. **Pure logic** — unit tests that feed numbers to `form_logic.py`. No camera,
   no MediaPipe, fast enough to run on every change.
2. **Real pipeline** — the actual app in `--headless` mode on a still photo and
   on a video, including a saved screenshot that was inspected by eye.

## Exact commands and results

### Unit tests

```bash
python -m unittest discover -s tests -v
```

Result:

```
Ran 27 tests in 0.004s

OK
```

All 27 tests passed.

### Headless run on a still photo

```bash
python main.py \
    --source sample.jpg --headless --max-frames 10
```

Result:

```
[FormCoach] starting Squat | log -> session_log.csv
[FormCoach] frame 0  0.0 FPS
[FormCoach] processed 10 frames in 0.6s
[FormCoach] no reps counted in 0s
[FormCoach] log: session_log.csv
```

Exit code **0**. A pose was detected (the skeleton screenshot below comes from
the same photo), but the leg angle never crossed the squat threshold, so no rep
was counted — correct behaviour for a football kick photo.

### Headless run on a video + screenshot

```bash
python main.py \
    --source sample.mp4 --headless --max-frames 90 \
    --save-frame 60 --save-dir docs/screenshots
```

Result:

```
[FormCoach] starting Squat | log -> session_log.csv
[FormCoach] frame 0  0.0 FPS
[FormCoach] frame 30  31.2 FPS
[FormCoach] saved docs/screenshots/formcoach-0060.png
[FormCoach] frame 60  33.4 FPS
[FormCoach] processed 90 frames in 3.2s
[FormCoach] no reps counted in 3s
[FormCoach] log: session_log.csv
```

Exit code **0**. The PNG is 768×576 and shows the complete HUD — including the
"Step into frame" panel — even though no pose was detected in that frame (the
people in the hallway are too small and far away). The screenshot was opened
and checked: no overlapping panels, no text outside a card, and the bottom key
bar is clear.

### Screenshot from the photo

```bash
python main.py \
    --source sample.jpg --headless --max-frames 8 \
    --save-frame 6 --save-dir docs/screenshots
mv docs/screenshots/formcoach-0006.png docs/screenshots/squat-pose.png
```

The result is `docs/screenshots/squat-pose.png`, used at the top of
[01-overview.md](01-overview.md).

### Extra smoke tests

The same app was run on the photo with:

```bash
python main.py --source sample.jpg --headless \
    --max-frames 4 --exercise curl
python main.py --source sample.jpg --headless \
    --max-frames 4 --exercise press --threshold-scale 0.9
```

Both exited 0, printed the correct starting exercise and drew `RIGHT ELBOW`
instead of `RIGHT KNEE`. The 1280×720 layout was checked by upscaling a video
frame and running the app on it; the screenshot showed the same margins and no
overlaps.

## What the tests cover

`tests/test_logic.py` uses plain `unittest` (no pytest) and a temporary folder
for the CSV file.

| Test group | Checks |
|---|---|
| `AngleTests` | `angle_deg` returns 90°, 180° and 0° for known points |
| `RepCounterTests` | the required sequence `160, 150, 120, 95, 120, 150, 165` counts exactly **1** rep; two reps in a row count 2; hovering around a threshold adds nothing; a two-frame blip is rejected; `reset_stage` keeps totals; switching exercise keeps totals |
| `ScoreTests` | scores stay in 0–100 and are integers; a deeper rep scores higher; `target` gives 100; the threshold gives 50; lean costs points; curls ignore the lean argument |
| `TorsoLeanTests` | a straight body gives ~0°; a 30° lean gives ~30° |
| `SidePickTests` | the more visible side wins; works with MediaPipe-style objects and plain tuples; empty input defaults to left |
| `CueTests` | the lean warning wins over the depth cue; a deep squat says "Nice depth"; no pose says "Waiting for pose" |
| `CsvTests` | header + two rows are written to a temp file with the right timestamp, exercise, rep, min angle and quality |

The tests deliberately do **not** import `cv2` or `mediapipe`, which is why they
finish in milliseconds.

## What was verified by eye

- `docs/screenshots/squat-pose.png` — 865×540 photo, pose detected, skeleton and
  `91 deg` label visible, ring full, `DOWN` chip, "Straighten up" cue in yellow.
- `docs/screenshots/formcoach-0060.png` — 768×576 video frame, no pose, full HUD
  and the centred "Step into frame" panel.
- A 1280×720 version of the video frame — same layout, larger margins.
- Curl mode — `RIGHT ELBOW`, `FRONT VIEW`, cue "Curl up".

## Known limitations

- **Camera angle matters.** Squats are measured from the side and curls/presses
  from the front because the angle is computed in 2-D. A 45° camera view makes
  the angle look larger than it is.
- **MediaPipe is not magic.** Loose clothing, a busy background, poor light or
  a joint hidden behind the body lowers `visibility` and can make the angle
  jump. The EMA and hysteresis hide small errors, not large ones.
- **Small people are missed.** In `vtest.avi` the people are far away; the pose
  model found nothing at frame 60. The app handled this gracefully, but it is a
  detection limit, not a counting limit.
- **Thresholds are generic.** 100°/160° for a squat fits an average adult. Very
  tall/short users or limited mobility may need `--threshold-scale`.
- **One person only.** The landmarker is created with `num_poses=1`; a second
  person in frame can steal the landmarks.
- **2-D lean heuristic.** The torso lean subtracts the thigh angle, which is a
  good approximation but not a full 3-D spine model.
- **No real webcam test.** The test machine has no camera, so all runs used
  image/video files through the same code path as `--source 0`.
- **Console noise.** MediaPipe 1.x prints INFO/WARNING lines from its C++ layer
  even in headless mode; they come from the library, not from this project.

## What could be improved

- Use MediaPipe **world landmarks** (3-D) so the camera no longer has to be
  exactly side-on or front-on.
- Add a two-second **calibration** at the start: stand straight, then squat
  once, and use those angles to personalise the thresholds.
- Add **tempo** (time per rep) and consistency to the score, not just depth.
- Detect the exercise automatically from the movement instead of using keys.
- Support **multiple people** with separate counters.
- Add a beep or spoken cue for each rep, useful when looking away from the
  screen.
- Save a small session report (reps over time, form graph) next to the CSV.
- Draw the reference skeleton with a proper 3-D projection instead of 2-D
  landmark lines.
