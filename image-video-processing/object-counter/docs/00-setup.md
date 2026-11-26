# 00 — Setup (beginner friendly)

About 5 minutes. This project needs only OpenCV + NumPy (no MediaPipe model).

## 1. You need

- Python 3.10 or newer (3.10–3.12 preferred).
- A webcam **or** the included `sample.mp4`.
- Internet only for `pip install`.

## 2. Open a terminal here

- **Windows:** type `cmd` in the folder's address bar.
- **macOS:** right-click → *New Terminal at Folder*.
- **Linux:** right-click → *Open in Terminal*.

`ls` should show `main.py`, `pipeline.py`, `tracker.py`, `sample.mp4`.

## 3. Install once

```bash
bash setup.sh
```

**Windows without bash:**

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

## 4. Activate every new terminal

```bash
source .venv/bin/activate        # macOS/Linux/Git Bash
.venv\Scripts\Activate.ps1      # Windows
```

## 5. Run

```bash
python main.py                    # webcam
python main.py --source sample.mp4
```

- Press `Q` to quit, `R` to reset, `H` for the heatmap.
- First few seconds: wait for MOG2 to learn the background.
- For a webcam, keep the camera **still**; background subtraction assumes a
  fixed background.

## 6. Check it works

```bash
python -m unittest discover -s tests -v
```

Expected: `Ran 10 tests ... OK`, followed by `synthetic video: IN=5 OUT=0`.

## Common problems

| Problem | Fix |
|---------|-----|
| `No module named cv2` | Activate `.venv` |
| Camera index wrong | `--source 1` |
| Everything looks like movement | Camera is shaking / autofocusing — fix it or use a video |
| No objects detected | Lower `--min-area 300`; more contrast/light |
| Too many small blobs | Raise `--min-area` |
| Same person counted twice | Rare; the tracker should hold the ID — lower `--max-distance` |
| Low FPS | Use a smaller video or `--width 640 --height 480` |
| `Could not open video source` | Check the path or use `sample.mp4` |

## What to edit

- `tracker.py` — tracking + counting logic (pure Python, easy to unit test).
- `pipeline.py` — the image processing steps.
- `main.py` — HUD and keys.
