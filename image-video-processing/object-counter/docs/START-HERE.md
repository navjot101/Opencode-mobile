# START HERE — FlowCount

FlowCount counts people (or cars, boxes — anything that moves) crossing a
virtual line in a video. It is **pure OpenCV**: no AI model, no training.

Three steps:

```bash
bash setup.sh                 # 1. install once
source .venv/bin/activate     # 2. activate (every new terminal)
python main.py                # 3. run the webcam
```

Use the included clip if there is no camera:

```bash
python main.py --source sample.mp4
```

| Key | Effect |
|-----|--------|
| `R` | Reset counts + tracker + heatmap |
| `H` | Heatmap on/off |
| `Q` / `Esc` | Quit |

The yellow vertical line is the counter. Left → right adds **IN**; right → left
adds **OUT**.

---

## 60-second demo (for the teacher)

1. `python main.py --source sample.mp4` — people walk across the line, boxes get
   IDs and the IN/OUT cards count them.
2. Pause and point at a trail: *"That is the centroid history of one person."*
3. Press `H` for the heatmap (where people usually walk), press `H` again.
4. Press `R` to reset.
5. Say: *"No neural network — this is background subtraction plus tracking."*

Expected on `sample.mp4` for the first 120 frames: **IN = 1, OUT = 1**.

---

## What is inside this folder?

| Item | What it is |
|------|------------|
| `main.py` | CLI, keyboard, HUD. |
| `pipeline.py` | MOG2 → mask cleanup → contours → heatmap → drawing. |
| `tracker.py` | Centroid tracker + line counter (pure Python, no OpenCV). |
| `shared/` | Video + HUD helpers (a private copy for this project). |
| `tests/` | 10 automatic tests, including a synthetic video. |
| `docs/` | Explanation, algorithm, lab notes, screenshots. |
| `sample.mp4` | A short hallway clip to run without a camera. |
| `setup.sh` | Installs OpenCV + NumPy into `.venv`. |

No `models/` folder — this project needs no model file.

---

## Docs map

- **[00 — Setup](00-setup.md)** — beginner install guide.
- **[01 — Overview](01-overview.md)** — features, controls, screenshots.
- **[02 — How it works](02-how-it-works.md)** — the pipeline.
- **[03 — Algorithm](03-algorithm.md)** — MOG2, morphology, tracking, crossing.
- **[04 — Testing](04-testing.md)** — test results and tuning.
- **[05 — How I made it](05-how-i-made-it.md)** — build story and fixes.
- **[06 — Lab evaluation](06-lab-evaluation.md)** — demo, viva, marks.
