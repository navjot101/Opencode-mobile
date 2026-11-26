# 01 — Overview

FlowCount counts moving objects that cross a virtual line. It is deliberately
"old school": background subtraction, contours and centroid tracking. There is
no trained model, so it works on people, cars, trolleys or boxes — anything that
moves in front of a mostly static camera.

![FlowCount counting people](screenshots/flowcount-0090.png)

Press `H` (or start with `--heatmap`) to tint the places where objects spend
most of their time:

![FlowCount heatmap overlay](screenshots/flowcount-0110.png)

## Features

| Area | What you get |
| --- | --- |
| Detection | MOG2 background model (`history=400`, `varThreshold=32`, shadows on) |
| Mask cleanup | Shadow pixels (value `127`) deleted, open `3×3`, dilate `5×5` |
| Blobs | Contours filtered by footprint area, centroid from image moments |
| Tracking | Greedy nearest-neighbour, IDs, 25-frame grace period, 40-point history |
| Counting | Vertical line at 55% width, segment from 12% to 88% height |
| Directions | left → right = **IN**, right → left = **OUT** |
| Heatmap | Float accumulator, slow decay, `COLORMAP_JET` overlay (`H`) |
| Trails | Fading polyline per track (disable with `--no-trails`) |
| HUD | Top bar + FPS, IN/OUT cards, "Now" / "Tracked", key hints |
| Feedback | `IN +1` / `OUT +1` toast near the crossing for ~0.6 s |

## Controls

| Key | Action |
| --- | --- |
| `R` | Reset IN/OUT counts, the tracker (IDs restart at 1) and the heatmap |
| `H` | Toggle the heatmap overlay |
| `Q` / `Esc` | Quit |

## Run commands

Run once `bash setup.sh` and activate `.venv` (see the project README), then from this folder:

```bash
# live camera
python main.py --source 0

# recorded video, with a window
python main.py --source sample.mp4

# headless check, save frame 90 as a PNG
python main.py \
    --source sample.mp4 \
    --headless --max-frames 120 --save-frame 90 --save-dir docs/screenshots

# record the annotated result
python main.py \
    --source sample.mp4 --record out.mp4

# tune the scene
python main.py \
    --source sample.mp4 \
    --min-area 800 --max-distance 60 --line-x 0.5 --no-trails
```

## Command-line options

| Flag | Default | Notes |
| --- | --- | --- |
| `--min-area` | auto | Auto = `max(600, 0.0025 × width × height)` px², measured on the blob's bounding box |
| `--max-distance` | auto | Auto = `0.08 × diagonal` px; lower it if IDs jump between people |
| `--history` | `400` | MOG2 history; larger = background remembers longer |
| `--line-x` | `0.55` | Line position as a fraction of the width (clamped to 0.05..0.95) |
| `--no-trails` | off | Turn trails off for a cleaner image |
| `--heatmap` | off | Start with the heatmap overlay enabled (same as pressing `H`) |
| `--headless` | off | No window; prints a summary at the end |
| `--max-frames` | `0` | Stop after N frames, 0 = until the video ends / quit |
| `--save-frame` | — | Save exactly that 0-based frame index |
| `--save-dir` | `screenshots` | Folder for `--save-frame` |
| `--record` | — | Write an annotated `.mp4` |

## What you should see

On the verification clip (`vtest.avi`, 768×576, 10 fps) the 120-frame headless
run prints:

```
[FlowCount] IN=1 OUT=1 tracked=5 min_area=1105
```

That window is only 12 seconds of a quiet stretch: one person crosses in each
direction. Running the whole 795-frame clip gives `IN=2 OUT=9` (11 crossings).
The synthetic test video (five squares walking across the line) counts all five
as **IN**.

If your own scene counts zero, lower `--min-area` (distant people are small),
or move the line with `--line-x` to somewhere with real traffic. If one person
gets several IDs, raise `--max-distance` slightly or lower it if IDs swap
between people walking close together.
