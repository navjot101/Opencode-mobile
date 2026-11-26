"""FormCoach -- count reps and coach your form from a webcam.

Run:  python main.py --source 0
The camera loop and CLI plumbing live in shared/, all maths lives in
form_logic.py, so this file only deals with MediaPipe and pixels.
"""

from __future__ import annotations

import os
import sys
import time

import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
for _path in (HERE,):
    if _path not in sys.path:
        sys.path.insert(0, _path)

from shared import ui
from shared.app import App, parse_args
from shared.geometry import EMA, angle_deg, clamp
from shared.landmarker import Ticker, create_pose, draw_pose, mp_image, to_xy

from form_logic import (
    EXERCISES,
    CueBook,
    RepCounter,
    SessionLog,
    pick_side,
    torso_lean_deg,
)

EXERCISE_KEYS = {ord("1"): "squat", ord("2"): "curl", ord("3"): "press"}
LABEL = (118, 113, 140)
TRACK = (82, 77, 98)


# --------------------------------------------------------------- small helpers
def quality_colour(quality):
    if quality >= 80:
        return ui.ACCENT
    if quality >= 55:
        return ui.WARN
    return ui.DANGER


def fit_scale(width, height):
    """One scale factor for the whole HUD, so margins stay consistent."""
    return clamp(min(height / 720.0, width / 1100.0), 0.45, 1.4)


def font_scale(s):
    """Keep small labels readable even when the frame itself is small."""
    return max(s, 0.85)


def open_card(frame, box, s, alpha=0.84):
    """Draw a panel and return the numbers every card needs."""
    x1, y1, x2, y2 = box
    ui.panel(frame, box, alpha=alpha)
    return x1, y1, x2, y2, y2 - y1, font_scale(s), max(10, int(14 * s))


def wrap_text(frame, value, origin, max_width, scale, colour, line_gap):
    """Draw a sentence split into lines that fit inside ``max_width``."""
    x, y = origin
    line = ""
    for word in str(value).split():
        candidate = f"{line} {word}".strip()
        if line and ui.text_size(candidate, scale)[0] > max_width:
            ui.text(frame, line, (x, y), scale, colour, 1)
            y += line_gap
            line = word
        else:
            line = candidate
    if line:
        ui.text(frame, line, (x, y), scale, colour, 1)


def chip(frame, label, origin, scale, colour):
    """Small rounded label, with the text centred by hand.

    ui.pill positions text from the top edge, which pushes it out of the chip
    at the small scales this HUD uses, so we draw the pieces ourselves.
    """
    tw, th = ui.text_size(label, scale, 1)
    box = (origin[0], origin[1], origin[0] + tw + 28, origin[1] + th + 16)
    ui.rounded_rect(frame, box, 14, colour, 0.95)
    ui.text(frame, label, ((box[0] + box[2]) // 2, (box[1] + box[3]) // 2),
            scale, ui.BLACK, 1, anchor="cm")


def draw_measurement(frame, a, b, c, angle, s):
    """Highlight the measured limb and write its angle next to the joint."""
    h, w = frame.shape[:2]
    pa, pb, pc = ((int(p[0]), int(p[1])) for p in (a, b, c))
    cv2.line(frame, pa, pb, ui.ACCENT2, max(2, int(4 * s)), cv2.LINE_AA)
    cv2.line(frame, pb, pc, ui.ACCENT2, max(2, int(4 * s)), cv2.LINE_AA)

    radius = max(4, int(10 * s))
    cv2.circle(frame, pb, radius, ui.ACCENT2, -1, cv2.LINE_AA)
    cv2.circle(frame, pb, radius, ui.WHITE, max(1, int(2 * s)), cv2.LINE_AA)
    for point in (pa, pc):
        cv2.circle(frame, point, max(3, int(5 * s)), ui.ACCENT, -1, cv2.LINE_AA)

    label = f"{int(round(angle))} deg"
    scale = max(0.45, 0.62 * s)
    tw, th = ui.text_size(label, scale, 1)
    lx = max(8, min(int(pb[0] + radius + 10), w - tw - 14))
    ly = max(96, min(int(pb[1] - radius - 8), h - 84))
    ui.rounded_rect(frame, (lx - 7, ly - th - 4, lx + tw + 7, ly + 6), 7,
                    (26, 24, 34), 0.82)
    ui.text(frame, label, (lx, ly), scale, ui.WHITE, 1)


# --------------------------------------------------------------- coach
class Coach:
    def __init__(self, args, app):
        self.args = args
        self.app = app
        self.pose = create_pose(1, "VIDEO")
        self.ticker = Ticker(30)
        self.ema = EMA(0.35)
        self.cues = CueBook()
        self.log = SessionLog(args.log)
        self.started = time.time()
        self.last_seen = time.time()
        self.toast_text = ""
        self.toast_until = 0.0
        self.angle = None
        self.torso = 0.0
        self.side = None
        self.exercise = EXERCISES[args.exercise].scaled(args.threshold_scale)
        self.counter = RepCounter(self.exercise)

    # ----------------------------------------------------------- per frame
    def step(self, frame, key, index):
        if key in EXERCISE_KEYS and EXERCISE_KEYS[key] != self.exercise.key:
            self.set_exercise(EXERCISE_KEYS[key])

        # Small photos would leave no room for the HUD, so scale them up.
        h, w = frame.shape[:2]
        if h < 540:
            frame = cv2.resize(frame, (int(w * 540 / h), 540),
                               interpolation=cv2.INTER_LINEAR)

        self.angle = None
        result = self.pose.detect_for_video(mp_image(frame), self.ticker.next())
        if result.pose_landmarks:
            self.last_seen = time.time()
            self.note_pose(frame, result.pose_landmarks[0])
        elif time.time() - self.last_seen > 1.0:
            # One second with nobody in frame: forget the half-finished rep.
            self.counter.reset_stage()
            self.ema.reset()

        self.draw_hud(frame)
        return frame

    def set_exercise(self, key):
        self.exercise = EXERCISES[key].scaled(self.args.threshold_scale)
        self.counter.set_exercise(self.exercise)
        self.ema.reset()
        self.side = None
        self.toast_text = f"{self.exercise.name} - {self.exercise.view}"
        self.toast_until = time.time() + 1.4

    def note_pose(self, frame, landmarks):
        h, w = frame.shape[:2]
        side = pick_side(landmarks, (self.exercise.left, self.exercise.right))
        self.side = side
        chain = self.exercise.left if side == "left" else self.exercise.right
        a, b, c = chain
        pa = to_xy(landmarks[a], w, h)
        pb = to_xy(landmarks[b], w, h)
        pc = to_xy(landmarks[c], w, h)

        self.angle = self.ema.update(angle_deg(pa, pb, pc))

        torso = 0.0
        if self.exercise.key == "squat":
            shift = 0 if side == "left" else 1
            torso = torso_lean_deg(to_xy(landmarks[11 + shift], w, h),
                                   to_xy(landmarks[23 + shift], w, h),
                                   to_xy(landmarks[25 + shift], w, h))
        self.torso = torso

        counted, info = self.counter.update(self.angle, torso)
        if counted:
            self.log.add(self.exercise, info["rep"], info["min_angle"], info["quality"])
            self.toast_text = f"Rep {info['rep']} - {info['quality']}%"
            self.toast_until = time.time() + 1.4

        draw_pose(frame, landmarks)
        draw_measurement(frame, pa, pb, pc, self.angle, fit_scale(w, h))

    def finish(self):
        elapsed = time.time() - self.started
        counter = self.counter
        if counter.reps:
            print(f"[FormCoach] {counter.reps} reps in {elapsed:.0f}s | "
                  f"average form {counter.average:.0f}% | best {counter.best}%")
        else:
            print(f"[FormCoach] no reps counted in {elapsed:.0f}s")
        print(f"[FormCoach] log: {self.args.log}")
        try:
            self.pose.close()
        except Exception:
            pass

    # ----------------------------------------------------------- HUD
    def draw_hud(self, frame):
        h, w = frame.shape[:2]
        s = fit_scale(w, h)
        margin = max(10, int(20 * s))
        top = int(78 + 12 * s)
        bottom = h - max(80, int(74 * s))
        available = max(200, bottom - top)
        gap = max(6, int(12 * s))

        rep_h = int(available * 0.44)
        angle_h = int(available * 0.31)
        form_h = available - rep_h - angle_h - 2 * gap
        left_w = int(238 * s)
        right_w = int(272 * s)

        reps = (margin, top, margin + left_w, top + rep_h)
        angle = (margin, reps[3] + gap, margin + left_w, reps[3] + gap + angle_h)
        form = (margin, angle[3] + gap, margin + left_w, angle[3] + gap + form_h)
        right = w - margin
        setup = (right - right_w, top, right, top + int(available * 0.30))
        stats = (right - right_w, setup[3] + gap, right,
                 setup[3] + gap + int(available * 0.34))
        cue = (right - right_w, bottom - int(available * 0.22), right, bottom)

        ui.top_bar(frame, "FormCoach",
                   f"{self.exercise.name} - {self.exercise.view}", self.app.fps.fps)
        self.draw_reps(frame, reps, s)
        self.draw_angle(frame, angle, s)
        self.draw_form(frame, form, s)
        self.draw_setup(frame, setup, s)
        self.draw_stats(frame, stats, s)
        self.draw_cue(frame, cue, s)
        if self.angle is None:
            self.draw_idle(frame, reps[2], cue[0], h, s)

        ui.key_hints(frame, [("1", "Squat"), ("2", "Curl"),
                             ("3", "Press"), ("Q", "Quit")])
        if self.toast_text and time.time() < self.toast_until:
            ui.toast(frame, self.toast_text, ui.ACCENT, scale=max(0.6, 0.8 * s))

    def rep_progress(self):
        if self.angle is None:
            return 0.0
        span = max(1.0, self.exercise.up - self.exercise.down)
        return clamp((self.exercise.up - self.angle) / span, 0.0, 1.0)

    def angle_colour(self):
        if self.angle is None:
            return ui.MUTED
        if self.angle < self.exercise.down:
            return ui.ACCENT
        if self.angle < self.exercise.up:
            return ui.WARN
        return ui.TEXT

    def draw_reps(self, frame, box, s):
        x1, y1, x2, y2, height, fs, pad = open_card(frame, box, s)
        ui.text(frame, "REPS", (x1 + pad, y1 + int(0.13 * height)), 0.5 * fs, ui.MUTED, 1)

        down = self.counter.stage == "down"
        colour = ui.ACCENT if down else ui.ACCENT2
        cx = (x1 + x2) // 2
        cy = y1 + int(height * 0.56)
        radius = int(min((x2 - x1) * 0.31, height * 0.29))
        ui.ring(frame, (cx, cy), radius, self.rep_progress(), colour,
                track=TRACK, thickness=max(8, int(12 * s)))
        ui.text(frame, self.counter.reps, (cx, cy), max(1.1, radius / 36.0),
                ui.TEXT, 2, anchor="cm")

        label = "DOWN" if down else "UP"
        chip_scale = 0.48 * fs
        chip_w = ui.text_size(label, chip_scale)[0] + 28
        chip(frame, label, (x2 - pad - chip_w, y1 + int(0.07 * height)),
             chip_scale, ui.ACCENT2 if down else LABEL)

    def draw_angle(self, frame, box, s):
        x1, y1, x2, y2, height, fs, pad = open_card(frame, box, s)
        joint = "KNEE" if self.exercise.key == "squat" else "ELBOW"
        ui.text(frame, f"{(self.side or 'right').upper()} {joint}",
                (x1 + pad, y1 + int(0.18 * height)), 0.46 * fs, ui.MUTED, 1)

        unit = "depth" if self.exercise.key == "squat" else "range"
        progress = "--" if self.angle is None else f"{int(round(self.rep_progress() * 100))}% {unit}"
        ui.text(frame, progress, (x2 - pad, y1 + int(0.18 * height)),
                0.42 * fs, ui.MUTED, 1, anchor="rt")

        value = "--" if self.angle is None else str(int(round(self.angle)))
        colour = self.angle_colour()
        big = 1.7 * fs
        baseline = y1 + int(0.57 * height)
        ui.text(frame, value, (x1 + pad, baseline), big, colour, 2)
        tw, _ = ui.text_size(value, big, 2)
        ui.text(frame, "deg", (x1 + pad + tw + 6, baseline), 0.52 * fs, ui.MUTED, 1)

        bar_y = y2 - int(0.24 * height)
        bx1, bx2 = x1 + pad, x2 - pad
        fraction = 1.0 - (180.0 if self.angle is None else self.angle) / 180.0
        ui.bar(frame, (bx1, bar_y, bx2, bar_y), fraction, colour,
               thickness=max(6, int(9 * s)))
        for threshold in (self.exercise.down, self.exercise.up):
            tx = bx1 + int((bx2 - bx1) * (1.0 - clamp(threshold, 0, 180) / 180.0))
            cv2.line(frame, (tx, bar_y - int(8 * s)), (tx, bar_y + int(8 * s)),
                     ui.MUTED, 1, cv2.LINE_AA)
            ui.text(frame, f"{threshold:.0f}", (tx, y2 - int(0.05 * height)),
                    0.38 * fs, ui.MUTED, 1, anchor="cm")

    def draw_form(self, frame, box, s):
        x1, y1, x2, y2, height, fs, pad = open_card(frame, box, s)
        average = self.counter.average
        colour = quality_colour(average) if self.counter.reps else ui.MUTED
        ui.text(frame, "FORM AVG", (x1 + pad, y1 + int(0.24 * height)),
                0.44 * fs, ui.MUTED, 1)
        ui.text(frame, f"last {self.counter.last} | best {self.counter.best}",
                (x2 - pad, y1 + int(0.24 * height)), 0.36 * fs, ui.MUTED, 1,
                anchor="rt")
        ui.text(frame, f"{average:.0f}%", (x1 + pad, y1 + int(0.66 * height)),
                1.2 * fs, colour, 2)
        bar_y = y2 - int(0.16 * height)
        ui.bar(frame, (x1 + pad, bar_y, x2 - pad, bar_y), average / 100.0,
               colour, thickness=max(5, int(8 * s)))

    def draw_setup(self, frame, box, s):
        x1, y1, x2, y2, height, fs, pad = open_card(frame, box, s)
        ui.text(frame, "HOW TO STAND", (x1 + pad, y1 + int(0.20 * height)),
                0.44 * fs, ui.MUTED, 1)
        chip_scale = 0.4 * fs
        label = self.exercise.view.upper()
        chip_w = ui.text_size(label, chip_scale)[0] + 28
        chip(frame, label, (x2 - pad - chip_w, y1 + int(0.08 * height)),
             chip_scale, ui.ACCENT2)
        wrap_text(frame, self.exercise.setup, (x1 + pad, y1 + int(0.48 * height)),
                  x2 - x1 - 2 * pad, 0.52 * fs, ui.TEXT, max(16, int(21 * s)))

    def draw_stats(self, frame, box, s):
        x1, y1, x2, y2, height, fs, pad = open_card(frame, box, s)
        ui.text(frame, "SESSION", (x1 + pad, y1 + int(0.22 * height)),
                0.44 * fs, ui.MUTED, 1)
        average = self.counter.average
        rows = [("Reps", str(self.counter.reps)),
                ("Avg form", f"{average:.0f}%" if self.counter.reps else "--"),
                ("Best rep", f"{self.counter.best}%" if self.counter.reps else "--")]
        for i, (label, value) in enumerate(rows):
            y = y1 + int(0.45 * height) + i * int(0.18 * height)
            ui.text(frame, label, (x1 + pad, y), 0.5 * fs, ui.MUTED, 1)
            ui.text(frame, value, (x2 - pad, y), 0.58 * fs, ui.TEXT, 1, anchor="rt")

    def draw_cue(self, frame, box, s):
        x1, y1, x2, y2, height, fs, pad = open_card(frame, box, s, alpha=0.86)
        text, tone = self.cues.cue(self.exercise, self.counter.stage,
                                   self.angle, self.torso)
        colour = {"good": ui.ACCENT, "warn": ui.WARN}.get(tone, ui.MUTED)
        ui.text(frame, "COACH", (x1 + pad, y1 + int(0.24 * height)),
                0.44 * fs, ui.MUTED, 1)
        cy = y1 + int(0.66 * height)
        cv2.circle(frame, (x1 + pad + 4, cy - int(5 * s)), max(3, int(4 * s)),
                   colour, -1, cv2.LINE_AA)
        ui.text(frame, text, (x1 + pad + 16, cy), 0.85 * fs, colour, 1,
                max_width=x2 - x1 - 2 * pad - 16)

    def draw_idle(self, frame, left_x, right_x, frame_height, s):
        fs = font_scale(s)
        box_w = min(int(420 * s), max(170, right_x - left_x - int(20 * s)))
        box_h = int(96 * s)
        cx = (left_x + right_x) // 2
        cy = int(frame_height * 0.56)
        ui.panel(frame, (cx - box_w // 2, cy - box_h // 2,
                         cx + box_w // 2, cy + box_h // 2),
                 alpha=0.86, border=(70, 64, 86))
        ui.text(frame, "Step into frame", (cx, cy - int(8 * s)), 0.95 * fs,
                ui.TEXT, 2, anchor="cm")
        ui.text(frame, "Whole body in view, 2-3 steps back",
                (cx, cy + int(30 * s)), 0.45 * fs, ui.MUTED, 1, anchor="cm")


# --------------------------------------------------------------- entry point
def build_args():
    def extra(parser):
        parser.add_argument("--log", default="session_log.csv",
                            help="CSV file, one row per finished rep")
        parser.add_argument("--exercise", default="squat", choices=sorted(EXERCISES),
                            help="Exercise to start with")
        parser.add_argument("--threshold-scale", type=float, default=1.0,
                            help="Multiply the angle thresholds (default 1.0)")

    return parse_args("FormCoach - AI fitness rep coach", extra=extra)


def main():
    args = build_args()
    app = App("FormCoach", args)
    print(f"[FormCoach] starting {EXERCISES[args.exercise].name} | log -> {args.log}")
    coach = Coach(args, app)
    app.run(coach.step)
    coach.finish()


if __name__ == "__main__":
    main()
