# 06 — Lab evaluation notes

Print this page or keep it open during the lab exam. It tells you exactly what
to do and what to say.

---

## Aim

To count exercise repetitions and evaluate form in real time from a webcam
using pose estimation and joint-angle geometry.

## Requirements

- Python 3.10–3.12, `opencv-contrib-python`, `mediapipe`, `numpy`
- Webcam (or the included `sample.jpg`)
- This folder only — the model is inside `models/`

## Before the examiner arrives (2 minutes)

```bash
cd fitness-coach
bash setup.sh                       # once
source .venv/bin/activate
python -m unittest discover -s tests -v   # should print: Ran 27 tests ... OK
```

Check the camera with `python main.py`. If the room camera is busy, keep
`python main.py --source sample.jpg` ready as a fallback.

---

## Demo procedure (4–5 minutes)

1. **Start** with `python main.py`. Say: *"MediaPipe gives 33 body landmarks;
   I compute one joint angle from three of them."*
2. Press `1` (squat), stand **side-on**, do **2 full squats**.
   - Point at the rep ring: it counts on the way **up**.
   - Point at the angle card: it falls below 100° at the bottom.
   - Show the form score toast after each rep.
3. Do **1 shallow squat** (do not go low). It does **not** count — this proves
   the two-threshold hysteresis.
4. Press `2` (curl), do **2 curls** facing the camera.
5. Press `3` (press), do 1–2 presses.
6. Press `Q`: the terminal prints the summary and a row is appended to
   `session_log.csv` (timestamp, exercise, rep, min angle, quality).
7. If there is time, run `python -m unittest discover -s tests -v` and show
   **27 passing tests**.

### Expected observations

| Action | Expected |
|--------|----------|
| Full squat (angle < ~100° at bottom) | +1 rep, score 85–100 |
| Half squat (stays above ~100°) | no rep |
| Standing up fully | rep is counted at this moment, not at the bottom |
| Fast up-down in 1 frame | ignored (minimum hold = 2 frames) |
| No person in frame | "Step into frame" panel, no crash |
| Quit with `Q` | summary + CSV row |

---

## What each part of the window means

- **Rep ring** — reps done / current rep progress.
- **Angle card** — the live joint angle; "depth" shows how close to the target.
- **Form bar** — last and average quality, 0–100.
- **Coach card** — the cue ("Go lower", "Nice depth", "Straighten up").
- **Skeleton** — the three joints used are highlighted.

---

## Viva questions and short answers

1. **What is a landmark?**
   A body point returned by MediaPipe, with x and y normalised to 0..1 and a
   visibility score.
2. **How do you calculate the angle?**
   `|atan2(c−b) − atan2(a−b)|`, normalised to 0..180°, where `b` is the joint.
3. **Why not use the cosine rule?**
   `atan2` handles all four quadrants and needs no division; it is also easy to
   explain.
4. **Why smooth the angle?**
   Landmarks jitter; the EMA (α = 0.35) stops the counter flickering at the
   threshold.
5. **Why two thresholds?**
   Hysteresis. One threshold would count the same rep many times due to noise.
6. **When exactly is a rep counted?**
   On the DOWN → UP transition, after at least 2 frames in the DOWN stage.
7. **What happens to a fast, shallow dip?**
   It is rejected and the state is reset, so it cannot be counted later.
8. **How is form scored?**
   50 points for reaching the down threshold, up to 100 at the target depth;
   squats lose points if the torso leans more than 25°.
9. **How do you choose left or right?**
   Average the visibility of the three joints on each side and use the larger.
10. **Why is a side view needed for squats?**
    A front view hides the knee bend; the 2-D angle would look almost straight.
11. **What are the limitations?**
    2-D angles, occlusion, lighting, loose clothing, and only one person.
12. **How did you test without a camera?**
    Pure-logic unit tests plus `--source` on a photo/video and `--headless`.

---

## Marks checklist

- [ ] App starts and camera preview is stable.
- [ ] Reps count correctly and do not double count.
- [ ] Shallow rep is rejected (hysteresis explained).
- [ ] Form score changes with depth / lean.
- [ ] CSV row written and summary printed.
- [ ] Algorithm explained with the atan2 formula and the state diagram.
- [ ] Tests shown passing.
- [ ] Limitations and future work stated.

## If something goes wrong during the exam

| Problem | Quick fix |
|---------|-----------|
| Camera is black | Close other video apps, try `--source 1` |
| No pose | Step back, face a light, keep your whole body in frame |
| Low FPS | `--width 640 --height 480` |
| Reps not counting | Move slower, go deeper, check the angle card |
| Reps double counting | Pause a second at the top between reps |
| Everything fails | `python main.py --source sample.jpg` proves detection + HUD |

## One-line summary to memorise

*"I detect 33 body landmarks with MediaPipe, compute one joint angle with the
difference of two atan2 values, smooth it with an EMA, and count reps with a
two-threshold hysteresis state machine while scoring the range of motion."*
