"""Video input/output helpers shared by all four projects.

A single ``FramePump`` wraps a webcam, a video file or a still image, so the
projects work the same way in class (webcam) and in automated tests (file).
"""

from __future__ import annotations

import os
import time
from pathlib import Path

import cv2

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp", ".tif", ".tiff"}


class FramePump:
    """Read frames from a camera, a video or an image.

    Parameters
    ----------
    source : str | int
        ``0`` / ``"0"`` for the default camera, otherwise a path to a video
        or image.  A URL works too, if OpenCV can open it.
    loop : bool
        Restart a video file when it ends (nice for demos and tests).
    """

    def __init__(self, source="0", width=None, height=None, loop=True, mirror=None):
        self.source = source
        self.loop = loop
        self.image = None
        self.is_camera = str(source).isdigit()
        self.is_image = False

        suffix = Path(str(source)).suffix.lower()
        if not self.is_camera and suffix in IMAGE_EXTENSIONS:
            image = cv2.imread(str(source))
            if image is None:
                raise FileNotFoundError(f"Could not read image: {source}")
            self.image = image
            self.is_image = True
            self.cap = None
            self._last = image
        else:
            target = int(source) if self.is_camera else str(source)
            self.cap = cv2.VideoCapture(target)
            if not self.cap.isOpened():
                raise RuntimeError(
                    f"Could not open video source '{source}'. "
                    "Pass the camera index (0) or a video/image path via --source."
                )
            if width:
                self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, width)
            if height:
                self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, height)

        # Mirror webcams by default (feels natural), never mirror files.
        self.mirror = self.is_camera if mirror is None else mirror
        self._attempts = 0

    # ------------------------------------------------------------------ info
    @property
    def fps(self) -> float:
        if self.is_image:
            return 30.0
        return float(self.cap.get(cv2.CAP_PROP_FPS) or 30.0) or 30.0

    def label(self) -> str:
        if self.is_camera:
            return f"Camera {self.source}"
        return os.path.basename(str(self.source))

    # ------------------------------------------------------------------ read
    def read(self):
        if self.is_image:
            frame = self.image.copy()
        else:
            ok, frame = self.cap.read()
            if not ok:
                if self.loop and not self.is_camera:
                    self.cap.set(cv2.CAP_PROP_POS_FRAMES, 0)
                    ok, frame = self.cap.read()
                if not ok:
                    return False, None
        if self.mirror:
            frame = cv2.flip(frame, 1)
        return True, frame

    def release(self):
        if self.cap is not None:
            self.cap.release()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        self.release()


class FPSCounter:
    """Smoothed frames-per-second meter for the HUD."""

    def __init__(self, alpha=0.9):
        self.alpha = alpha
        self.fps = 0.0
        self._last = None

    def tick(self) -> float:
        now = time.perf_counter()
        if self._last is not None:
            dt = now - self._last
            if dt > 0:
                instant = 1.0 / dt
                self.fps = instant if self.fps == 0 else self.alpha * self.fps + (1 - self.alpha) * instant
        self._last = now
        return self.fps

    def reset(self):
        self._last = None
        self.fps = 0.0


class VideoWriter:
    """Tiny wrapper that only starts writing when ``path`` is provided."""

    def __init__(self, path, width, height, fps=30.0):
        self.path = path
        self.writer = None
        if path:
            fourcc = cv2.VideoWriter_fourcc(*"mp4v")
            self.writer = cv2.VideoWriter(str(path), fourcc, fps, (int(width), int(height)))
            if not self.writer.isOpened():
                raise RuntimeError(f"Could not create video: {path}")

    def write(self, frame):
        if self.writer is not None:
            self.writer.write(frame)

    def release(self):
        if self.writer is not None:
            self.writer.release()
            self.writer = None


def parse_source(value):
    """CLI friendly: '0' -> camera index, anything else stays a path."""
    value = str(value)
    return int(value) if value.isdigit() else value
