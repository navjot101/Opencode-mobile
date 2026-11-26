# 00 — Setup (beginner friendly)

This page assumes you have never run a Python project before. It takes about
10 minutes.

---

## 1. What you need

- A laptop with Windows, macOS or Linux.
- A webcam (the built-in one is fine). No webcam? Use `sample.jpg`.
- **Python 3.10, 3.11 or 3.12** — *not* 3.13+ because MediaPipe may not have a
  package for it yet.
- Internet **only** while installing the Python packages. The AI model is
  already inside `models/`.

Check your Python version:

```bash
python --version
```

If it says 3.13 or newer, install Python 3.12 from
<https://www.python.org/downloads/> and use `python3.12` in the commands below.

---

## 2. Open a terminal in this folder

**Windows:** open the project folder in File Explorer, type `cmd` in the address
bar and press Enter. Or right-click → *Open in Terminal*.

**macOS:** right-click the folder → *Services* → *New Terminal at Folder*.

**Linux:** right-click inside the folder → *Open in Terminal*.

Check you are in the right place:

```bash
ls
```

You should see `main.py`, `setup.sh`, `models`, `docs`.

---

## 3. Install (once)

```bash
bash setup.sh
```

What it does: creates a hidden `.venv` folder, installs `opencv-contrib-python`
and `mediapipe`, then prints a "Ready" line.

**Windows without `bash`:** run these commands in PowerShell instead:

```powershell
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

If PowerShell blocks the activate script, run once:
`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

---

## 4. Activate the environment (every new terminal)

```bash
source .venv/bin/activate        # macOS / Linux / Git Bash
.venv\Scripts\Activate.ps1      # Windows PowerShell
```

Your prompt now starts with `(.venv)`. This is how Python knows where the
packages are.

---

## 5. Run

```bash
python main.py
```

- Stand **side-on** for squats (`1`), **facing** the camera for curls (`2`) and
  presses (`3`).
- Press `Q` or `Esc` to quit.
- If the camera is not `0`, try `python main.py --source 1`.

Without a camera:

```bash
python main.py --source sample.jpg
```

---

## 6. Check that everything works

```bash
python -m unittest discover -s tests -v
```

You should see `Ran 27 tests ... OK`. The tests do not need a camera.

---

## Common problems

| Problem | Fix |
|---------|-----|
| `python: command not found` | Install Python, or try `python3` / `py` |
| `No module named cv2` | You forgot `source .venv/bin/activate` |
| `Could not open video source` | Another app uses the camera; close Zoom/Teams; try `--source 1` |
| Window opens but black | Camera privacy setting blocks it, or wrong camera index |
| `No compatible Python found` | Install Python 3.12 and rerun `PYTHON=python3.12 bash setup.sh` |
| Very low FPS | Add `--width 640 --height 480` |
| `mediapipe` install error | You are on Python 3.13+; use 3.12 |
| Squats not detected | Stand side-on with your whole body in frame, good light |
| Reps count twice | Move slower; the hysteresis needs a clear top and bottom |

---

## Files you may touch

- `main.py` — start here. It is commented.
- `form_logic.py` — the maths: angles, rep counter, scoring.
- `docs/` — explanations; nothing here affects running the app.
