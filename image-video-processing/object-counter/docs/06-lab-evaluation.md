# 06 — Lab evaluation notes

Keep this page open during the lab exam.

## Aim

To detect moving objects in a video, track them across frames, and count how
many cross a virtual line — using classical image processing only.

## Requirements

- Python 3.10+, OpenCV, NumPy
- Webcam **or** the included `sample.mp4`
- No model files, no internet at demo time

## Before the examiner (2 minutes)

```bash
cd object-counter
bash setup.sh
source .venv/bin/activate
python -m unittest discover -s tests -v     # Ran 10 tests ... OK
```

Start `python main.py --source sample.mp4`, wait ~2 seconds for MOG2 to learn
the background, and check that boxes appear.

---

## Demo procedure (4 minutes)

1. **Play `sample.mp4`.** Say: *"MOG2 learns the empty background; anything that
   differs becomes white in the mask."*
2. Let one person cross the line. Point at the **IN/OUT cards** and the toast.
3. Point at an **ID box** and its **trail**: *"That is the centroid history; the
   nearest-centroid tracker keeps the ID."*
4. Press `H` for the heatmap. Say: *"Every centroid adds a small dot that decays
   over time."* Press `H` again.
5. Press `R` and replay: counts reset.
6. Optionally show the mask by explaining the pipeline; mention the shadow
   value 127.
7. Run the tests and show 10 passing.

### Expected observations

| Action | Expected |
|--------|----------|
| First 120 frames of `sample.mp4` | IN = 1, OUT = 1 |
| Whole 795-frame clip | IN = 2, OUT = 9 |
| Synthetic test | IN = 5, OUT = 0 |
| Cross left → right | +1 IN, once |
| Cross back | +1 OUT |
| Hover on the line | no extra count |
| `H` | heatmap overlay on/off |
| `R` | counters/trails/heat reset |

---

## Viva questions and short answers

1. **How does MOG2 work?**
   It keeps a per-pixel mixture of Gaussians from past frames; a pixel that does
   not fit the background model is foreground.
2. **Why is 127 special?**
   MOG2 marks detected shadows with value 127; setting them to 0 stops shadows
   becoming objects.
3. **Why morphology?**
   Open removes small noise; dilate joins parts of one person into one blob.
4. **Why bounding-box area, not contour area?**
   A thin or partly hidden person has a small contour area but a normal
   footprint; the box is more forgiving.
5. **How do you get the centroid?**
   Image moments: `cx = m10/m00`, `cy = m01/m00`.
6. **How does the tracker work?**
   Greedy nearest neighbour: all track–centroid pairs inside `max_distance`
   are sorted by distance and matched once each.
7. **How is a crossing detected?**
   Compare the sign of `x − line_x` between frames; a change with `y` inside the
   segment is one crossing.
8. **How do you avoid counting twice?**
   A `counted` flag per track, plus hysteresis-free sign test; the track can
   only contribute one event.
9. **Why must the camera be static?**
   Background subtraction assumes the background does not move; a panning
   camera makes the whole frame foreground.
10. **What are the failure cases?**
    Shadows, occlusion longer than 25 frames, crowds merging into one blob,
    very distant/small people, a person standing still until MOG2 absorbs them.
11. **Why did you add a heatmap?**
    It summarises where motion happens over time and is useful for crowd
    analysis.
12. **What would improve accuracy?**
    Kalman prediction, Hungarian assignment, colour re-identification, polygon
    ROIs and per-zone thresholds.

---

## Marks checklist

- [ ] Video plays and objects are boxed with IDs.
- [ ] IN/OUT counts increment correctly and only once.
- [ ] Trails and heatmap shown.
- [ ] Reset demonstrated.
- [ ] MOG2, shadow value, morphology and centroid explained.
- [ ] Line-crossing sign test explained.
- [ ] Tests shown passing.
- [ ] Limitations (static camera, crowds) stated honestly.

## If something goes wrong

| Problem | Quick fix |
|---------|-----------|
| No boxes | Wait 2 s; raise `--min-area`/lower it; check lighting |
| Everything is foreground | Camera moving or auto-exposure — use the sample clip |
| Counts stuck | Press `R`; check the object actually crosses the segment |
| Too many IDs | `--min-area 800`; lower `--max-distance` |
| Low FPS | Smaller frame or shorter clip |
| Webcam fails | `python main.py --source sample.mp4` |

## One-line summary

*"MOG2 produces a foreground mask, contours become centroids, a greedy
nearest-neighbour tracker assigns IDs, and a sign change of x across a line
counts IN or OUT once per track."*
