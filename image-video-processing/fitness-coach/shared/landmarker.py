"""MediaPipe Tasks wrappers.

MediaPipe 1.x dropped the old ``mp.solutions`` API; everything now goes
through ``mp.tasks`` and a model file.  These helpers hide that boilerplate
so each project stays short and readable.
"""

from __future__ import annotations

import os

# Keep MediaPipe's C++ INFO spam out of the terminal.
os.environ.setdefault("GLOG_minloglevel", "2")
os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "3")

import cv2
import mediapipe as mp
import numpy as np

from .models import ensure_model

BaseOptions = mp.tasks.BaseOptions
Vision = mp.tasks.vision
RunningMode = Vision.RunningMode


# ------------------------------------------------------------------ helpers
def mp_image(bgr: np.ndarray) -> "mp.Image":
    rgb = cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB)
    return mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)


def to_px(landmark, width: int, height: int) -> tuple[int, int]:
    return int(landmark.x * width), int(landmark.y * height)


def to_xy(landmark, width: int, height: int) -> tuple[float, float]:
    return landmark.x * width, landmark.y * height


class Ticker:
    """Strictly increasing timestamps in milliseconds for VIDEO mode."""

    def __init__(self, fps: float = 30.0):
        self.step = int(1000.0 / max(fps, 1.0))
        self.now = 0

    def next(self) -> int:
        self.now += self.step
        return self.now

    def reset(self):
        self.now = 0


# ------------------------------------------------------------------ factories
def create_pose(num_poses=1, mode="VIDEO"):
    options = Vision.PoseLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=ensure_model("pose")),
        running_mode=getattr(RunningMode, mode),
        num_poses=num_poses,
        min_pose_detection_confidence=0.5,
        min_pose_presence_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    return Vision.PoseLandmarker.create_from_options(options)


def create_hand(num_hands=1, mode="VIDEO"):
    options = Vision.HandLandmarkerOptions(
        base_options=BaseOptions(model_asset_path=ensure_model("hand")),
        running_mode=getattr(RunningMode, mode),
        num_hands=num_hands,
        min_hand_detection_confidence=0.5,
        min_hand_presence_confidence=0.5,
        min_tracking_confidence=0.5,
    )
    return Vision.HandLandmarker.create_from_options(options)


def create_segmenter(mode="VIDEO"):
    options = Vision.ImageSegmenterOptions(
        base_options=BaseOptions(model_asset_path=ensure_model("selfie")),
        running_mode=getattr(RunningMode, mode),
        output_confidence_masks=True,
        output_category_mask=False,
    )
    return Vision.ImageSegmenter.create_from_options(options)


# ------------------------------------------------------------------ drawing
POSE_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 7), (0, 4), (4, 5), (5, 6), (6, 8),
    (9, 10), (11, 12), (11, 13), (13, 15), (15, 17), (15, 19), (15, 21),
    (17, 19), (12, 14), (14, 16), (16, 18), (16, 20), (16, 22), (18, 20),
    (11, 23), (12, 24), (23, 24), (23, 25), (25, 27), (27, 29), (29, 31),
    (27, 31), (24, 26), (26, 28), (28, 30), (30, 32), (28, 32),
]

HAND_CONNECTIONS = [
    (0, 1), (1, 2), (2, 3), (3, 4),
    (0, 5), (5, 6), (6, 7), (7, 8),
    (5, 9), (9, 10), (10, 11), (11, 12),
    (9, 13), (13, 14), (14, 15), (15, 16),
    (13, 17), (17, 18), (18, 19), (19, 20), (0, 17),
]


def draw_pose(frame, landmarks, color=(150, 230, 90), joint_color=(255, 255, 255), thickness=2):
    h, w = frame.shape[:2]
    pts = [to_px(lm, w, h) for lm in landmarks]
    for a, b in POSE_CONNECTIONS:
        if a < len(pts) and b < len(pts):
            cv2.line(frame, pts[a], pts[b], color, thickness, cv2.LINE_AA)
    for i, p in enumerate(pts):
        if i in (0, 11, 12, 13, 14, 23, 24, 25, 26):
            cv2.circle(frame, p, 4, joint_color, -1, cv2.LINE_AA)


def draw_hand(frame, landmarks, color=(150, 230, 90), thickness=2):
    h, w = frame.shape[:2]
    pts = [to_px(lm, w, h) for lm in landmarks]
    for a, b in HAND_CONNECTIONS:
        cv2.line(frame, pts[a], pts[b], color, thickness, cv2.LINE_AA)
    for p in pts:
        cv2.circle(frame, p, 4, color, -1, cv2.LINE_AA)
