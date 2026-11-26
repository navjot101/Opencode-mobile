# 00 — Setup (beginner friendly)

About 10 minutes.

## 1. You need

- Python **3.10–3.12** (MediaPipe may not support 3.13+ yet).
- A webcam, or nothing at all — `--demo` works without one.
- Internet only for `pip install`. The hand model is already in `models/`.

```bash
python --version
```

If it is 3.13+, install Python 3.12 from <https://www.python.org/downloads/>.

## 2. Open a terminal in this folder

- **Windows:** type `cmd` in the address bar of the folder.
- **macOS:** right-click → *New Terminal at Folder*.
- **Linux:** right-click → *Open in Terminal*.

`ls` should show `main.py`, `recognizer.py`, `models`, `docs`.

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

## 4. Activate every terminal

```bash
source .venv/bin/activate        # macOS/Linux/Git Bash
.venv\Scripts\Activate.ps1      # Windows
```

## 5. Run

```bash
python main.py            # webcam
python main.py --demo     # no camera, plays 12+3=15
```

Keep your hand about 40–60 cm from the camera, palm facing it, in good light.
Write big — the recogniser scales the stroke, but small shaky strokes are harder.

Without a webcam you can also use the included photo:

```bash
python main.py --source sample.jpg
```

## 6. Check it works

```bash
python -m unittest discover -s tests -v
```

Expected: `Ran 23 tests ... OK`.

## Common problems

| Problem | Fix |
|---------|-----|
| No hand detected | More light, plain background, move closer |
| Cursor jumps | Move slower; the point smoother helps but cannot fix a shaky hand |
| Digit often `?` | Write bigger/slower; try `--min-score 0.4` |
| 1 and 7 confused | Write `1` as a single vertical line, `7` with a top bar |
| `+` triggers by accident | Hold the thumb gesture clearly for 0.8 s |
| `No module named cv2` | Activate `.venv` |
| Camera black | Close other apps; `--source 1` |
| Setup fails | Python 3.13+; use `PYTHON=python3.12 bash setup.sh` |

## What to edit

- `recognizer.py` — the `$1` algorithm and templates.
- `gestures.py` — finger rules.
- `calculator.py` — expression parsing/evaluation.
- `main.py` — drawing state machine + HUD.
