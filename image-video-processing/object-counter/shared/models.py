"""Model download helper.

MediaPipe 1.x only ships the Tasks API, and every task needs a small model
file.  The three models used by these projects are already included in the
repository's ``models/`` folder.  If one is missing (for example after a fresh
clone with Git LFS skipped), this helper downloads it automatically.
"""

from __future__ import annotations

import os
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
MODELS_DIR = BASE_DIR / "models"

MODELS = {
    "pose": (
        "pose_landmarker_lite.task",
        "https://storage.googleapis.com/mediapipe-models/pose_landmarker/"
        "pose_landmarker_lite/float16/latest/pose_landmarker_lite.task",
    ),
    "hand": (
        "hand_landmarker.task",
        "https://storage.googleapis.com/mediapipe-models/hand_landmarker/"
        "hand_landmarker/float16/latest/hand_landmarker.task",
    ),
    "selfie": (
        "selfie_segmenter.tflite",
        "https://storage.googleapis.com/mediapipe-models/image_segmenter/"
        "selfie_segmenter/float16/latest/selfie_segmenter.tflite",
    ),
}


def ensure_model(name: str) -> str:
    """Return the local path of ``name``, downloading it once if necessary."""
    if name not in MODELS:
        raise KeyError(f"Unknown model '{name}'. Choose from {sorted(MODELS)}")

    filename, url = MODELS[name]
    path = MODELS_DIR / filename
    if path.exists() and os.path.getsize(path) > 1024:
        return str(path)

    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    print(f"[setup] Downloading {filename} (one time, ~{_approx_size(name)}) ...")
    tmp = path.with_suffix(path.suffix + ".part")
    urllib.request.urlretrieve(url, tmp)
    tmp.replace(path)
    print(f"[setup] Saved to {path}")
    return str(path)


def _approx_size(name: str) -> str:
    return {"pose": "6 MB", "hand": "8 MB", "selfie": "250 KB"}[name]
