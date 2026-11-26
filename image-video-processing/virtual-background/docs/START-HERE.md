# START HERE — BG Studio

BG Studio replaces your webcam background in real time. You can **blur** it,
put a **picture** behind you, turn it into a **green screen**, or make it
**black and white**.

You do not need to understand the code to run it. Three steps:

```bash
bash setup.sh                 # 1. install once
source .venv/bin/activate     # 2. activate (every new terminal)
python main.py                # 3. run
```

A window opens with the camera. Press:

| Key | Effect |
|-----|--------|
| `1` | Blur the background |
| `2` | Replace it with an image or a gradient |
| `3` | Green screen |
| `4` | Black-and-white background |
| `B` | Change the background preset |
| `[` / `]` | Shrink / expand the person's edge |
| `S` | Save a snapshot |
| `Q` / `Esc` | Quit |

No webcam? Use the included photo:

```bash
python main.py --source sample.jpg
```

---

## 60-second demo (for the teacher)

1. Start with mode `1` (Blur). Move your head — the background blurs, you stay
   sharp.
2. Press `2` (Image), then `B` a few times to cycle the backgrounds.
3. Press `3` (Green) — say: *"This output could be used in OBS or a video
   editor with a chroma key."*
4. Press `4` (Mono).
5. Press `S` — a PNG appears in `snapshots/`.

---

## What is inside this folder?

| Item | What it is |
|------|------------|
| `main.py` | Camera loop, keyboard, HUD, snapshots. |
| `background.py` | Pure mask + compositing functions (no camera). |
| `shared/` | Helper code for video and drawing, copied into this folder. |
| `models/` | The MediaPipe selfie-segmentation model (already included). |
| `tests/` | 14 automatic tests. |
| `docs/` | Full explanation, algorithm, lab notes and screenshots. |
| `sample.jpg` | A photo to run the app without a camera. |
| `setup.sh` | Installs the Python packages into `.venv`. |

---

## Docs map

- **[00 — Setup](00-setup.md)** — beginner install guide (Windows included).
- **[01 — Overview](01-overview.md)** — features, controls, screenshots.
- **[02 — How it works](02-how-it-works.md)** — the mask pipeline.
- **[03 — Algorithm](03-algorithm.md)** — alpha compositing, EMA, feathering.
- **[04 — Testing](04-testing.md)** — commands and results.
- **[05 — How I made it](05-how-i-made-it.md)** — build story and fixes.
- **[06 — Lab evaluation](06-lab-evaluation.md)** — demo, viva questions, marks.
