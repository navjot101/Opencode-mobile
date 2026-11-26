# 04 — Testing

> `sample.mp4` is included in this folder, so every command below can be run as-is.
> Swap in your own recording whenever you like.

## Automated tests

Open a terminal in this folder:

```bash
python -m unittest discover -s tests -v
```

Result on this machine:

```
test_heatmap_overlay_and_reset ... ok
test_squares_cross_and_are_counted ... ok
test_missing_track_expires_after_max_missed ... ok
test_nearest_centroid_wins ... ok
test_new_objects_get_incrementing_ids ... ok
test_same_object_keeps_id ... ok
test_left_to_right_counts_in_once ... ok
test_oscillation_does_not_double_count ... ok
test_outside_segment_does_not_count ... ok
test_right_to_left_counts_out_once ... ok

Ran 10 tests — OK
synthetic video: IN=5 OUT=0
```

### What each test proves

| Test | Check |
| --- | --- |
| `test_same_object_keeps_id` | A centroid that moves a few pixels keeps its ID |
| `test_new_objects_get_incrementing_ids` | A second, far-away blob gets ID 2 |
| `test_missing_track_expires_after_max_missed` | A track survives 3 missed frames and dies on the 4th when `max_missed=3` |
| `test_nearest_centroid_wins` | With two candidates, the old track takes the closest centroid |
| `test_left_to_right_counts_in_once` | Left → right adds exactly one IN, further movement adds nothing |
| `test_right_to_left_counts_out_once` | Right → left adds exactly one OUT |
| `test_oscillation_does_not_double_count` | Repeated wobbles across the line still give one event |
| `test_outside_segment_does_not_count` | Crossing at a `y` outside the segment is ignored |
| `test_squares_cross_and_are_counted` | 60 synthetic frames, five 40×40 squares, all counted IN |
| `test_heatmap_overlay_and_reset` | Heat overlay stays `uint8`/same shape and `reset()` clears state |

The synthetic video is generated in memory: grey background, five white squares
in five lanes, moving 8 px/frame from left to right across a line at 55% width.
`Pipeline.process` is called directly — no camera, no window, no file.

## Real-video verification

```bash
python main.py \
    --source sample.mp4 \
    --headless --max-frames 120 --save-frame 90 --save-dir docs/screenshots
```

Output:

```
[FlowCount] saved docs/screenshots/flowcount-0090.png
[FlowCount] processed 120 frames in ~5s
[FlowCount] IN=1 OUT=1 tracked=5 min_area=1105
```

- `vtest.avi` is 768×576, 10 fps, 795 frames of people walking through a plaza.
- In the **120-frame window** (12 seconds) one person crosses left → right and
  one crosses right → left, so **IN=1, OUT=1** — two people counted.
- Across the **whole 795-frame clip** the same build reports
  **IN=2, OUT=9** (11 crossings).
- The saved screenshot is
  [`screenshots/flowcount-0090.png`](screenshots/flowcount-0090.png). It shows
  the HUD, ID boxes, coloured trails and the glowing counting line.
- A heatmap-on run (`--heatmap --save-frame 110`) saved
  [`screenshots/flowcount-0110.png`](screenshots/flowcount-0110.png),
  showing the JET overlay following the busiest walking lane.

That window is a quiet stretch of the video and the 55% line falls close to a
lamp post, so two crossings is the honest result for the default settings;
the full clip shows the counter works over longer traffic. Lowering `--min-area`
or moving `--line-x` changes which people are followed, but the event count in
this particular 12-second window stays small.

## Limitations

1. **Static camera only.** A panning or shaky camera makes the whole image look
   like foreground.
2. **Shadows.** Soft shadows are mostly removed, but a very dark shadow on wet
   ground can survive as a separate blob and split or extend a person.
3. **Occlusion.** Tracks survive 25 missing frames. A longer occlusion (a bus, a
   long wall) deletes the ID; the person comes back with a new ID.
4. **Crowds.** Two people walking shoulder to shoulder become one contour and
   therefore one track, which undercounts. Close passes can also swap IDs when
   `max_distance` is too generous.
5. **One event per track.** The `counted` flag deliberately stops wobble double
   counting, but a track that walks in and later walks back out is counted once
   only. A re-entry with a new ID is counted again.
6. **Standing still.** MOG2 slowly absorbs a person who does not move for many
   frames; when they move again they look like a new object.
7. **Small/distant objects.** The automatic area gate is 0.25% of the frame;
   distant pedestrians can fall below it. Use `--min-area 300`–`600` for those
   scenes at the cost of more noise.
8. **No classification.** FlowCount counts moving blobs; it does not know
   whether they are people, cars or shopping bags.
9. **Fast objects.** If an object moves more than `max_distance` between two
   frames (default 8% of the diagonal), it is treated as a new track. Raise the
   limit for low-FPS or very fast scenes.

## Possible improvements

- **Longer re-identification:** compare colour histograms or bounding-box size
  when a detection appears near a recently lost track; a Kalman filter with
  velocity prediction also bridges longer gaps.
- **Optical flow assist:** sparse Lucas–Kanade points can keep an ID through a
  fully occluded moment that background subtraction cannot see.
- **Return trips:** re-arm the counter after a track has moved a configurable
  distance past the line, so IN and later OUT are both recorded while small
  jitter is still ignored.
- **Polygon ROI:** ignore grass, trees and the sky, which produce small light
  changes and occasional false blobs.
- **Perspective-aware area gates:** distant people need a smaller threshold than
  people close to the camera.
- **Event log:** write a CSV/JSON of `(frame, time, id, direction, x, y)` and
  save a crop around each crossing for auditing.
- **Heatmap export:** save the accumulated heatmap as a standalone PNG.
- **Quantitative tests:** annotate a real clip with ground-truth crossings and
  measure precision/recall or MOTA instead of only asserting "at least one".
- **Alternative background models:** compare MOG2 with KNN or a simple running
  average on the same clip.
