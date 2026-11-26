# 05 — How I made it

The honest build order, written to be easy to explain.

## 1. The idea

A line counter is a classic image-processing task: count how many people cross
a door or a road. I chose it because it needs **no AI model** — just motion,
blobs and geometry — so it shows the classical side of the subject.

## 2. First step: separate motion from background

OpenCV has `cv2.createBackgroundSubtractorMOG2()`. It learns the static
background over time and returns white pixels where the frame does not match.
My first test was on the hallway clip; the people appeared as white blobs.

Two problems appeared immediately:
- **Shadows** were also detected. MOG2 marks shadows as value **127**, so I set
  every 127 to 0.
- Small noise created pepper dots. I added an **open** (remove small spots) and
  a **dilate** (join body parts).

## 3. From mask to objects

`cv2.findContours` gives the outlines. For each one I:
- computed the bounding box,
- ignored boxes smaller than the area gate,
- computed the centroid with image moments.

I use the **box area** (`w*h`) rather than the contour area because a thin arm
or a half-hidden person has a small contour area but a normal footprint.

## 4. Tracking the same person

The centroids alone do not say who is who. I wrote a small tracker:
- compare every existing track with every new centroid,
- keep pairs closer than `max_distance`,
- match the shortest pairs first (greedy),
- unmatched centroids get a new ID,
- a track that is missing for 25 frames is deleted.

This is not the fanciest tracker (the Hungarian algorithm is better) but it is
about 60 lines and works well for a lab demo.

## 5. Counting

The line is a vertical segment at 55% of the width. For every track I store the
side it was last on. When the sign changes (left ↔ right) **and** the y is
inside the segment, that is one crossing. A `counted` flag stops one person
from adding multiple events when they hover on the line.

Left → right is IN, right → left is OUT.

## 6. Heatmap

I add a small dot at every centroid into a quarter-size float image. Every frame
it decays by 0.999, and on `H` it is resized, blurred, coloured with
`COLORMAP_JET` and blended over the frame. It shows where the crowd walks.

## 7. Tuning

The first real run counted almost nothing. The default area gate was too high
for distant people and the lamp post created a permanent blob. I:
- changed the default gate to 0.25% of the frame (minimum 600 px),
- kept the lamp post out with a higher gate rather than moving the line,
- tested with `--min-area` and `--line-x` to understand the trade-offs.

Final measured result on the included clip:
- first 120 frames: **IN = 1, OUT = 1**
- full 795-frame clip: **IN = 2, OUT = 9**

## 8. Making the HUD

The raw output was boxes on a video. I added:
- two big cards (IN / OUT), "Now" and "Tracked",
- a glowing line with direction labels,
- coloured IDs and fading trails,
- a toast at the crossing point,
- a heatmap indicator and key hints.

At 768×576 the bottom hints wrap onto two rows so nothing is cut.

## 9. Testing

I wrote two kinds of tests:
1. **Tracker/line tests** with plain tuples: same ID, new IDs, expiry, nearest
   match, IN/OUT once, oscillation, outside the segment.
2. **A synthetic video** built in memory: five white squares crossing the line.
   The test checks `IN = 5`.

There is no need for a camera, model or network.

## 10. Problems and fixes

| Problem | Fix |
|---------|-----|
| Shadows counted as people | zero out MOG2's 127 pixels |
| One person split into many blobs | dilate the mask |
| Distant people missed | smaller default area gate |
| Lamp post blob | area gate + line placement |
| Same person counted repeatedly | `counted` flag per track |
| Camera shake breaks everything | documented: static camera only |
| HUD clipped at 768 px | wrapped key hints |
| No camera while building | `sample.mp4` + headless screenshots |

## 11. What I would add

- Kalman filter / Hungarian matching for crowds,
- colour histogram re-identification after occlusion,
- polygon ROI instead of one line,
- CSV event log and per-crossing crops,
- a comparison of MOG2 vs KNN.

## 12. What I learned

- Classical vision still solves real problems without a model.
- Pre-processing (shadows, morphology) matters more than the tracker.
- Tuning a threshold is easier when you can see the mask; documenting the
  trade-off is part of the project.
