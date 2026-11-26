# 00 — Setup (beginner friendly)

This assumes you have never run a Python project. It takes about 10 minutes.

## 1. You need

- A laptop (Windows/macOS/Linux) with a webcam — or just the included photo.
- **Python 3.10–3.12**. MediaPipe may not support 3.13+ yet.
- Internet only for the Python packages. The AI **model is already inside**
  `models/`.

```bash
python --version
```

If the version is 3.13 or newer, install Python 3.12 from
<https://www.python.org/downloads/>.

## 2. Open a terminal in this folder

- **Windows:** type `cmd` in the folder's address bar and press Enter.
- **macOS:** right-click the folder → *New Terminal at Folder*.
- **Linux:** right-click → *Open in Terminal*.

Check with `ls` — you should see `main.py`, `setup.sh`, `models`, `docs`.

## 3. Install once

```bash
bash setup.sh
```

This creates `.venv` and installs OpenCV + MediaPipe.

**Windows without bash:**

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

## 4. Activate every new terminal

```bash
source .venv/bin/activate        # macOS/Linux/Git Bash
.venv\Scripts\Activate.ps1      # Windows PowerShell
```

Your prompt shows `(.venv)`.

## 5. Run

```bash
python main.py
```

- Sit about an arm's length from the camera.
- Use a **plain, not-too-bright background** — it helps the segmenter.
- Press `1`–`4` for the modes, `Q` to quit.
- Different camera? `python main.py --source 1`.

Without a camera:

```bash
python main.py --source sample.jpg                 # Blur mode
python main.py --source sample.jpg --mode green    # Green screen
```

## 6. Check it works

```bash
python -m unittest discover -s tests -v
```

Expected: `Ran 14 tests ... OK` (no camera needed).

## Common problems

| Problem | Fix |
|---------|-----|
| `No module named cv2` | Run `source .venv/bin/activate` |
| Camera is black | Close other video apps, try `--source 1` |
| Edges look jagged | Press `[` or `]` to move the edge; improve lighting |
| Mask flickers | Normal under fast motion; the EMA reduces it |
| Person disappears / only partially selected | The model is trained for selfies; keep your whole upper body visible |
| Low FPS | `--width 640 --height 480` |
| Setup says no compatible Python | Use `PYTHON=python3.12 bash setup.sh` |
| `mediapipe` install error | Python is too new; install 3.12 |

## What to edit

- `background.py` — mask maths and compositing (easy to test).
- `main.py` — modes, keyboard, HUD.
- `docs/` — notes only; do not affect the app.
