"""Pure logic for FormCoach: exercises, rep counting, scoring and the CSV log.

Nothing in this file imports OpenCV or MediaPipe, so the unit tests can feed
it plain numbers.  ``main.py`` is then only left with camera + drawing work.
"""

from __future__ import annotations

import csv
import os
from dataclasses import dataclass, replace
from datetime import datetime

from shared.geometry import angle_deg, clamp, clamp01


# --------------------------------------------------------------- exercises
@dataclass(frozen=True)
class Exercise:
    """One movement: joints to measure, thresholds and coaching text."""

    key: str
    name: str
    view: str
    joints: tuple[int, int, int]   # left-side (first, middle, last) landmarks
    down: float                    # angle that ends the "up" stage
    up: float                      # angle that ends the "down" stage
    target: float                  # angle of a really full rep
    setup: str                     # "how to stand" text for the HUD
    cue_up: str
    cue_down: str
    cue_deep: str

    @property
    def left(self):
        return self.joints

    @property
    def right(self):
        # MediaPipe numbers the right side exactly one higher (11/12, 23/24).
        return tuple(index + 1 for index in self.joints)

    def scaled(self, scale):
        """Copy with every threshold multiplied (used by --threshold-scale)."""
        if abs(scale - 1.0) < 1e-6:
            return self
        return replace(
            self,
            down=round(self.down * scale, 1),
            up=round(self.up * scale, 1),
            target=round(self.target * scale, 1),
        )


SQUAT = Exercise(
    key="squat",
    name="Squat",
    view="Side view",
    joints=(23, 25, 27),          # hip -> knee -> ankle
    down=100, up=160, target=75,
    setup="Stand side-on, feet shoulder width, chest tall.",
    cue_up="Stand tall",
    cue_down="Go lower",
    cue_deep="Nice depth",
)

CURL = Exercise(
    key="curl",
    name="Bicep Curl",
    view="Front view",
    joints=(11, 13, 15),          # shoulder -> elbow -> wrist
    down=65, up=155, target=40,
    setup="Face the camera, arms at your sides, elbows still.",
    cue_up="Curl up",
    cue_down="Curl all the way",
    cue_deep="Full squeeze",
)

PRESS = Exercise(
    key="press",
    name="Shoulder Press",
    view="Front view",
    joints=(11, 13, 15),
    down=70, up=160, target=45,
    setup="Face the camera, hands at shoulder height.",
    cue_up="Press up",
    cue_down="Press higher",
    cue_deep="Locked out",
)

EXERCISES = {exercise.key: exercise for exercise in (SQUAT, CURL, PRESS)}


# --------------------------------------------------------------- helpers
def _visibility(landmark):
    """Read visibility from a MediaPipe landmark or a plain (x, y, vis) tuple."""
    try:
        return float(landmark.visibility)
    except (AttributeError, TypeError):
        try:
            return float(landmark[2])
        except (IndexError, TypeError, ValueError):
            return 0.0


def pick_side(landmarks, joints=None):
    """Return ``"left"`` or ``"right"``, whichever limb is more visible.

    Every landmark carries a 0..1 visibility score.  Averaging the three
    joints of a limb is much steadier than trusting a single joint, which is
    often hidden behind the body or furniture.
    """
    if not landmarks:
        return "left"

    left, right = joints or ((11, 13, 15), (12, 14, 16))

    def average(indices):
        scores = [_visibility(landmarks[i]) for i in indices if i < len(landmarks)]
        return sum(scores) / len(scores) if scores else 0.0

    return "left" if average(left) >= average(right) else "right"


def torso_lean_deg(shoulder, hip, knee):
    """Torso lean away from vertical, in degrees (0 = upright).

    The shoulder-hip-knee corner is ~180 degrees for a straight body, but the
    thigh also rotates a lot in a squat.  Subtracting the hip-knee corner
    keeps only the part that comes from the chest leaning forward.  The points
    are in pixels, so the image aspect ratio does not skew the angle.
    """
    fold = angle_deg(shoulder, hip, knee)
    thigh = angle_deg(knee, hip, (hip[0], hip[1] - 1.0))
    return abs(fold - thigh)


# --------------------------------------------------------------- rep counter
class RepCounter:
    """Counts reps from one smoothed joint angle.

    ``up``   -- angle < exercise.down --> ``down``
    ``down`` -- angle > exercise.up  --> ``up`` and one rep is counted

    The DOWN -> UP move is only accepted when the down stage has already
    lasted ``min_hold`` frames, so a single noisy frame can never add a rep.
    The big gap between the two thresholds (hysteresis) stops the counter
    from flipping while hovering near a line.
    """

    def __init__(self, exercise, min_hold=2):
        self.exercise = exercise
        self.min_hold = max(1, int(min_hold))
        self.reps = 0
        self.qualities = []
        self.best = 0
        self.reset_stage()

    def reset_stage(self):
        """Forget the current rep but keep the session totals."""
        self.stage = "up"
        self.min_angle = 180.0
        self.max_torso = 0.0
        self.down_frames = 0

    def set_exercise(self, exercise):
        self.exercise = exercise
        self.reset_stage()

    @property
    def average(self):
        return sum(self.qualities) / len(self.qualities) if self.qualities else 0.0

    @property
    def last(self):
        return self.qualities[-1] if self.qualities else 0

    def update(self, angle, torso_angle=0.0):
        """Feed one smoothed angle.  Returns ``(counted, info)``.

        ``info`` is a small dict for the rep that just finished, otherwise
        ``None``.  Keeping it a plain dict keeps the HUD code trivial.
        """
        self.min_angle = min(self.min_angle, angle)

        if self.stage == "up":
            # Going down switches stage immediately; we want to see the bottom.
            if angle < self.exercise.down:
                self.stage = "down"
                self.down_frames = 1
                self.max_torso = torso_angle
            return False, None

        # At the bottom: remember the worst lean of this rep, then wait for up.
        self.max_torso = max(self.max_torso, torso_angle)
        if angle > self.exercise.up:
            # The crossing frame does not count as "held": we want a real
            # bottom position, not one frame of sensor noise.
            if self.down_frames < self.min_hold:
                # Too fast to be a real rep.  Throw the attempt away so the
                # same blip cannot be counted later when the person stands up.
                self.reset_stage()
                return False, None
            quality = score_rep(self.exercise, self.min_angle, self.max_torso)
            self.reps += 1
            self.qualities.append(quality)
            self.best = max(self.best, quality)
            info = {
                "rep": self.reps,
                "quality": quality,
                "min_angle": round(self.min_angle, 1),
            }
            self.reset_stage()
            return True, info

        self.down_frames += 1
        return False, None


# --------------------------------------------------------------- scoring
def score_rep(exercise, min_angle, torso_angle=0.0):
    """Quality of one rep as an integer 0..100.

    Range of motion is the main score: just touching the down threshold is
    worth 50 points, reaching the exercise's ``target`` angle is worth 100.
    A squat also loses up to 40 points when the chest leans more than 25
    degrees, because that usually means the back is doing the work.
    """
    span = max(1e-6, exercise.down - exercise.target)
    depth = (exercise.down - min_angle) / span
    score = 50.0 + 50.0 * clamp01(depth)

    if exercise.key == "squat" and torso_angle > 25.0:
        score -= min(40.0, (torso_angle - 25.0) * 1.2)

    return int(round(clamp(score, 0.0, 100.0)))


# --------------------------------------------------------------- cues
class CueBook:
    """Turns the current state into one short coaching sentence."""

    def cue(self, exercise, stage, angle=None, torso_angle=0.0):
        if angle is None:
            return "Waiting for pose", "muted"
        if exercise.key == "squat" and torso_angle > 25.0:
            return "Straighten up", "warn"
        if stage == "down":
            if angle <= exercise.target:
                return exercise.cue_deep, "good"
            return exercise.cue_down, "warn"
        if angle < exercise.up - 15.0:
            return exercise.cue_down, "warn"
        return exercise.cue_up, "good"


# --------------------------------------------------------------- CSV log
CSV_FIELDS = ["timestamp", "exercise", "rep", "min_angle", "quality"]


class SessionLog:
    """Append one CSV row per finished rep.

    Writing straight to disk means a crash never loses the session, and the
    file is still a normal spreadsheet anyone can open.
    """

    def __init__(self, path="session_log.csv"):
        self.path = path
        self.rows = []

    def add(self, exercise, rep, min_angle, quality, when=None):
        stamp = (when or datetime.now()).isoformat(timespec="seconds")
        row = [stamp, exercise.name, int(rep), round(float(min_angle), 1), int(quality)]
        self.rows.append(row)

        folder = os.path.dirname(os.path.abspath(self.path))
        os.makedirs(folder, exist_ok=True)
        fresh = not os.path.exists(self.path) or os.path.getsize(self.path) == 0
        with open(self.path, "a", newline="", encoding="utf-8") as handle:
            writer = csv.writer(handle)
            if fresh:
                writer.writerow(CSV_FIELDS)
            writer.writerow(row)
        return row
