#!/usr/bin/env bash
# One-time setup for this project: create .venv and install dependencies.
set -euo pipefail
cd "$(dirname "$0")"

if [ -z "${PYTHON:-}" ]; then
  for candidate in python3.12 python3.11 python3.10 python3; do
    if command -v "$candidate" >/dev/null 2>&1; then
      if "$candidate" -c 'import sys; raise SystemExit(0 if (3,10) <= sys.version_info[:2] <= (3,12) else 1)' 2>/dev/null; then
        PYTHON="$candidate"; break
      fi
    fi
  done
fi
if [ -z "${PYTHON:-}" ]; then
  echo "Need Python 3.10-3.12. Install one or run: PYTHON=/path/python bash setup.sh" >&2
  exit 1
fi

echo "==> Using $($PYTHON --version 2>&1)"
[ -d .venv ] || "$PYTHON" -m venv .venv
# shellcheck disable=SC1091
source .venv/bin/activate
python -m pip install --upgrade pip >/dev/null
python -m pip install -r requirements.txt

python - <<'PY'
import cv2, numpy
try:
    import mediapipe
    extra = f" | MediaPipe {mediapipe.__version__}"
except ImportError:
    extra = ""
print(f"Ready: OpenCV {cv2.__version__} | NumPy {numpy.__version__}{extra}")
PY

echo
echo "Done. Run:  source .venv/bin/activate && python main.py"
