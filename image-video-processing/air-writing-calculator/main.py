"""SkyCalc -- write arithmetic in the air with your index finger.

Run it
------
    python main.py                       # webcam
    python main.py --source clip.mp4     # video / image
    python main.py --demo                # synthetic hand, no camera

The interesting part is the small state machine in :class:`SkyCalc`:
gesture -> write a stroke -> simplify -> $1 recognise -> append digit ->
gesture operator -> evaluate -> draw the HUD.  ``--demo`` feeds the exact
same state machine a fake 21-landmark hand, which proves the pipeline
without a camera.
"""

from __future__ import annotations

import math
import os
import sys
import time
import types
from pathlib import Path

import cv2
import numpy as np

# The project folder contains its own copy of ``shared``.
sys.path.insert(0, str(Path(__file__).resolve().parent))

import gestures
import recognizer
from calculator import (append_digit, append_operator, backspace, evaluate,
                        format_number)

from shared.app import App, parse_args
from shared.geometry import PointSmoother, distance, rdp, resample
from shared.landmarker import (Ticker, create_hand, draw_hand, mp_image,
                               to_xy)
from shared import ui

# Colours used for the gesture pill.
GESTURE_COLORS = {
    "WRITE": ui.ACCENT2,
    "PLUS": ui.WARN,
    "MULTIPLY": ui.WARN,
    "DIVIDE": ui.WARN,
    "MINUS": ui.WARN,
    "EQUALS": ui.ACCENT,
    "CLEAR": ui.DANGER,
    "UNKNOWN": ui.MUTED,
}


# ------------------------------------------------------------------ helpers
def parse_color(text):
    """``#RRGGBB`` (or ``RRGGBB``) -> OpenCV BGR tuple."""
    text = str(text).strip().lstrip("#")
    if len(text) != 6:
        return ui.ACCENT2
    try:
        r, g, b = (int(text[i:i + 2], 16) for i in (0, 2, 4))
    except ValueError:
        return ui.ACCENT2
    return (b, g, r)


def _extra_args(parser):
    parser.add_argument("--demo", action="store_true",
                        help="No camera: inject synthetic hand strokes for 12+3")
    parser.add_argument("--min-score", type=float, default=0.55,
                        help="Reject a digit below this $1 score (default 0.55)")
    parser.add_argument("--stroke-color", default="#5AB4FF",
                        help="Ink colour as #RRGGBB (default #5AB4FF)")


def _pill(frame, label, org, active=True, color=ui.ACCENT, scale=0.55):
    """A ui.pill with the label truly centred (shared ui.pill sits high)."""
    tw, th = ui.text_size(label, scale, 1)
    pad_x, pad_y = 14, 8
    box = (org[0], org[1], org[0] + tw + pad_x * 2, org[1] + th + pad_y * 2)
    ui.rounded_rect(frame, box, 14,
                    color if active else ui.PANEL_SOFT,
                    0.95 if active else 0.7)
    ui.text(frame, label, (box[0] + pad_x, (box[1] + box[3]) // 2), scale,
            ui.BLACK if active else ui.MUTED, 1, anchor="lm")
    return box[2] - box[0]


class SkyCalc:
    """Hold the expression, the ink and the gesture timing."""

    def __init__(self, args):
        self.args = args
        self.min_score = float(getattr(args, "min_score", 0.55))
        self.ink = parse_color(getattr(args, "stroke_color", "#5AB4FF"))
        self.skeleton = not getattr(args, "demo", False)

        # drawing
        self.smoother = PointSmoother(0.5)
        self.stroke = None             # list of (x, y) while the pen is down
        self.strokes = []              # finished strokes for display
        self.rest_point = None         # where the pen was lifted (idle)
        self.last_move = 0.0

        # gesture
        self.gesture = None
        self.fingers = [False] * 5
        self.gesture_since = 0.0
        self.gesture_fired = False
        self.gesture_conf = 0.0

        # expression
        self.expression = ""
        self.result = ""
        self.history = []              # last three (expression, result)
        self.last_candidates = None    # (label, score, top3, time)

        # HUD
        self.fps = 0.0
        self.now = 0.0
        self.show_help = False
        self.toast_msg = ""
        self.toast_until = 0.0
        self.toast_color = ui.ACCENT
        self.events = []               # demo / debugging log

    # -------------------------------------------------------------- input
    def process(self, frame, landmarks, confidence, now):
        """One video frame: classify the hand, update ink and the expression."""
        self.now = now
        self.gesture_conf = float(confidence or 0.0)
        h, w = frame.shape[:2]

        if landmarks is None:
            if self.stroke:
                self._finalize_stroke(now)
            self.gesture = None
            self.fingers = [False] * 5
            self.smoother = PointSmoother(0.5)
            self.rest_point = None
            return

        name, fingers = gestures.classify(landmarks)
        self.fingers = fingers
        if self.skeleton:
            draw_hand(frame, landmarks, color=(110, 110, 140), thickness=1)

        changed = name != self.gesture
        if changed:
            self.gesture = name
            self.gesture_since = now
            self.gesture_fired = False
            if name == "WRITE":
                self.smoother = PointSmoother(0.5)
                self.rest_point = None
            if self.stroke:                 # leaving WRITE: close the stroke
                self._finalize_stroke(now)

        if name == "WRITE":
            tip = to_xy(landmarks[8], w, h)   # 8 = index fingertip
            point = self.smoother.update(tip)

            if self.stroke is None:
                # After an idle lift, wait until the finger really moves.
                if self.rest_point is None or distance(point, self.rest_point) > 6:
                    self.stroke = [point]
                    self.last_move = now
                    self.rest_point = None
            elif distance(point, self.stroke[-1]) > 3:
                self.stroke.append(point)
                self.last_move = now

            # 0.35 s without movement: pen up, recognise, stay in WRITE.
            if self.stroke and now - self.last_move > 0.35:
                self._finalize_stroke(now)
                self.rest_point = self.smoother.point
        elif self.stroke:
            self._finalize_stroke(now)

        # Operators / equals / clear need a deliberate 0.8 s hold.
        if name in gestures.ACTIONS and not self.gesture_fired:
            if now - self.gesture_since >= gestures.HOLD_SECONDS:
                self._trigger(name)
                self.gesture_fired = True

    # ----------------------------------------------------------- actions
    def _finalize_stroke(self, now):
        points = self.stroke or []
        self.stroke = None
        if len(points) < 4:
            return

        # Keep the pretty raw stroke for the HUD, simplify for $1.
        self.strokes.append({"points": list(points), "time": now})
        self.strokes = self.strokes[-40:]

        simplified = rdp(list(points), 2.5)
        label, score, top3 = recognizer.recognize(simplified)
        self.last_candidates = (label, score, top3, now)

        if score >= self.min_score:
            self.expression = append_digit(self.expression, label)
            self.result = ""
            self._say(f"recognized {label} (score {score:.2f})")
            self._toast(f"{label}   {score * 100:.0f}%", ui.ACCENT)
        else:
            self._say(f"rejected stroke (best {label} {score:.2f})")
            self._toast("?  try again", ui.WARN)

    def _trigger(self, name):
        if name == "CLEAR":
            self.clear()
            self._toast("cleared", ui.DANGER)
        elif name == "EQUALS":
            self._evaluate()
        elif name in gestures.GESTURES and gestures.GESTURES[name]:
            op = gestures.GESTURES[name]
            self.expression = append_operator(self.expression, op)
            self.result = ""
            self._say(f"operator {op}")
            self._toast(f"{op}  inserted", ui.WARN)

    def _evaluate(self):
        if not self.expression:
            self._toast("nothing to evaluate", ui.WARN)
            return
        try:
            value = evaluate(self.expression)
        except ValueError:
            self._toast("invalid expression", ui.DANGER)
            self._say("invalid expression")
            return

        text = format_number(value)
        self.result = f"= {text}"
        self.history.append((self.expression, text))
        self.history = self.history[-3:]
        self._say(f"equals {self.expression} = {text}")
        self._toast(f"{self.expression} = {text}")

    def clear(self):
        self.expression = ""
        self.result = ""
        self.stroke = None
        self.strokes = []
        self.last_candidates = None
        self.rest_point = None

    def undo(self):
        self.expression = backspace(self.expression)
        self.result = ""

    def handle_key(self, key):
        if key == 8:                                  # Backspace
            self.undo()
        elif key in (10, 13):                         # Enter
            self._evaluate()
        elif key in (ord("c"), ord("C")):
            self.clear()
            self._toast("cleared", ui.DANGER)
        elif key in (ord("t"), ord("T")):
            self.show_help = not self.show_help

    # --------------------------------------------------------------- HUD
    def render(self, frame):
        self._draw_ink(frame)
        self._draw_pointer(frame)
        self._draw_hud(frame)
        return frame

    def _draw_ink(self, frame):
        items = [s["points"] for s in self.strokes]
        if self.stroke:
            items.append(self.stroke)
        if not items:
            return

        glow = np.zeros_like(frame)
        n = len(items)
        for i, points in enumerate(items):
            if len(points) < 2:
                continue
            # The newest stroke is brightest; older ink fades.
            fade = 1.0 if i == n - 1 else max(0.18, 0.85 - 0.15 * (n - 1 - i))
            color = tuple(int(c * fade) for c in self.ink)
            pts = np.array([(int(x), int(y)) for x, y in points], dtype=np.int32)
            cv2.polylines(glow, [pts], False,
                          tuple(int(c * 0.55) for c in color), 14, cv2.LINE_AA)
            cv2.polylines(frame, [pts], False, color, 3, cv2.LINE_AA)

        glow = cv2.GaussianBlur(glow, (0, 0), 6)
        cv2.add(frame, glow, dst=frame)

    def _draw_pointer(self, frame):
        if self.gesture != "WRITE" or self.smoother.point is None:
            return
        x, y = int(self.smoother.point[0]), int(self.smoother.point[1])
        cv2.circle(frame, (x, y), 11, ui.TEXT, 2, cv2.LINE_AA)
        cv2.circle(frame, (x, y), 3, ui.ACCENT2, -1, cv2.LINE_AA)

    def _draw_hud(self, frame):
        h, w = frame.shape[:2]
        ui.top_bar(frame, "SkyCalc", "air-writing calculator", self.fps)
        self._draw_expression(frame, w)
        self._draw_candidates(frame, w)
        self._draw_history(frame, w)
        self._draw_gesture(frame, h)
        ui.key_hints(frame, [("T", "tips"), ("Enter", "="),
                             ("Bksp", "undo"), ("C", "clear"), ("Q", "quit")])
        if self.show_help:
            self._draw_help(frame, w, h)
        if self.now < self.toast_until:
            self._draw_toast(frame, w, h)

    def _draw_expression(self, frame, w):
        x1, y1 = 20, 96
        x2 = min(w - 20, x1 + 440)
        y2 = y1 + 146
        ui.panel(frame, (x1, y1, x2, y2), 0.78)
        ui.text(frame, "EXPRESSION", (x1 + 18, y1 + 26), 0.45, ui.MUTED)

        text = self.expression or "draw a digit"
        color = ui.TEXT if self.expression else ui.MUTED
        scale = 1.7 if len(self.expression) <= 9 else 1.35
        ui.text(frame, text, (x1 + 18, y1 + 80), scale, color, 2,
                max_width=(x2 - x1 - 36))

        preview, preview_color = self._preview()
        if preview:
            ui.text(frame, preview, (x1 + 18, y1 + 126), 1.05,
                    preview_color, 2, max_width=(x2 - x1 - 36))

    def _preview(self):
        """Show the running result, or the final one after ``=``."""
        if self.result:
            color = ui.DANGER if "undefined" in self.result else ui.ACCENT
            return self.result, color
        if not self.expression or self.expression[-1] in "+-*/(":
            return "", ui.ACCENT
        try:
            value = evaluate(self.expression)
        except ValueError:
            return "", ui.ACCENT
        if value == "undefined":
            return "= undefined", ui.DANGER
        return "= " + format_number(value), ui.ACCENT

    def _draw_candidates(self, frame, w):
        if not self.last_candidates:
            return
        label, score, top3, when = self.last_candidates
        if self.now - when > 4.0:
            return
        x1, y1 = 20, 250
        x2 = min(w - 20, x1 + 320)
        y2 = y1 + 112
        ui.panel(frame, (x1, y1, x2, y2), 0.72)
        title = "CANDIDATES" if score >= self.min_score else "CANDIDATES  (low)"
        ui.text(frame, title, (x1 + 16, y1 + 24), 0.42,
                ui.MUTED if score >= self.min_score else ui.WARN)

        for i, (cand, cand_score) in enumerate(top3):
            y = y1 + 50 + i * 22
            color = ui.ACCENT if cand_score >= self.min_score else ui.MUTED
            shown = "?" if (i == 0 and score < self.min_score) else cand
            ui.text(frame, shown, (x1 + 18, y + 6), 0.68, color, 1)
            ui.bar(frame, (x1 + 56, y, x2 - 70, y), cand_score,
                   color=color, thickness=6)
            ui.text(frame, f"{cand_score:.2f}", (x2 - 62, y + 6), 0.45,
                    ui.MUTED)

    def _draw_history(self, frame, w):
        if not self.history:
            return
        x2, y1 = w - 20, 96
        x1 = x2 - 230
        y2 = y1 + 150
        ui.panel(frame, (x1, y1, x2, y2), 0.72)
        ui.text(frame, "HISTORY", (x1 + 16, y1 + 26), 0.45, ui.MUTED)
        for i, (expr, result) in enumerate(reversed(self.history)):
            y = y1 + 56 + i * 30
            ui.text(frame, f"{expr} = {result}", (x1 + 16, y), 0.6,
                    ui.TEXT, 1, max_width=(x2 - x1 - 32))

    def _draw_gesture(self, frame, h):
        name = self.gesture or "NO HAND"
        color = GESTURE_COLORS.get(name, ui.MUTED)
        active = name not in ("UNKNOWN", "NO HAND")
        y = h - 128

        first = name if name != "NO HAND" else "NO HAND"
        width = _pill(frame, first, (22, y), active=active, color=color)

        # Confidence chip + finger state dots.
        x = 22 + width + 12
        if active:
            ui.text(frame, f"{self.gesture_conf * 100:.0f}%", (x, y + 20), 0.55,
                    ui.MUTED)
        x += 54
        for letter, state in zip("TIMRP", self.fingers):
            cv2.circle(frame, (x, y + 14), 9,
                       ui.ACCENT2 if state else (70, 66, 84), -1, cv2.LINE_AA)
            ui.text(frame, letter, (x, y + 23), 0.4,
                    ui.BLACK if state else ui.MUTED, 1, anchor="cm")
            x += 26

        # Hold progress bar for operator gestures.
        if (active and name in gestures.ACTIONS and not self.gesture_fired
                and self.gesture_since):
            frac = min(1.0, (self.now - self.gesture_since) / gestures.HOLD_SECONDS)
            ui.bar(frame, (22, y + 48, 190, y + 48), frac, color=color,
                   thickness=5)

    def _draw_help(self, frame, w, h):
        x1, y1 = 150, 92
        x2, y2 = w - 150, h - 72
        ui.panel(frame, (x1, y1, x2, y2), 0.9, color=(26, 24, 34), radius=20)
        ui.text(frame, "GESTURE GUIDE", (x1 + 24, y1 + 34), 0.8, ui.TEXT, 1)
        rows = [
            ("index only", "WRITE"),
            ("index + middle", "MULTIPLY  x"),
            ("index + middle + ring", "DIVIDE  /"),
            ("four fingers", "MINUS  -"),
            ("fist", "EQUALS  ="),
            ("open palm", "CLEAR"),
            ("thumb only", "PLUS  +"),
        ]
        for i, (gesture, action) in enumerate(rows):
            y = y1 + 70 + i * 28
            ui.text(frame, gesture, (x1 + 28, y), 0.58, ui.MUTED, 1)
            ui.text(frame, action, (x1 + 268, y), 0.62, ui.ACCENT, 1)
        y = y1 + 70 + len(rows) * 28 + 14
        ui.text(frame, "Hold an operator gesture for 0.8 s.",
                (x1 + 28, y), 0.55, ui.TEXT, 1)
        ui.text(frame, "T closes this panel.", (x1 + 28, y + 26), 0.55,
                ui.MUTED, 1)

    def _draw_toast(self, frame, w, h):
        tw, _ = ui.text_size(self.toast_msg, 0.7, 1)
        cx, cy = w // 2, h - 150
        box = (cx - tw // 2 - 22, cy - 28, cx + tw // 2 + 22, cy + 16)
        ui.rounded_rect(frame, box, 16, (25, 23, 34), 0.86)
        ui.rounded_rect(frame, box, 16, self.toast_color, 1.0, thickness=2)
        ui.text(frame, self.toast_msg, (cx, cy - 6), 0.7,
                self.toast_color, 1, anchor="cm")

    # ------------------------------------------------------------- misc
    def _toast(self, message, color=ui.ACCENT):
        self.toast_msg = message
        self.toast_color = color
        self.toast_until = self.now + 1.4

    def _say(self, message):
        self.events.append(message)


# ------------------------------------------------------------------ demo
def _demo_hand(kind, point, w, h):
    """Build a fake 21-landmark hand.  ``point`` is the index fingertip."""
    if kind is None:
        return None
    lms = [types.SimpleNamespace(x=0.5, y=0.6, z=0.0) for _ in range(21)]

    tx, ty = (0.5, 0.5) if point is None else (point[0] / w, point[1] / h)
    wy = min(0.98, ty + 0.22)
    lms[0] = types.SimpleNamespace(x=tx, y=wy, z=0.0)       # wrist

    extended = {"WRITE": [0], "PLUS": [], "EQUALS": []}[kind]
    thumb_up = kind == "PLUS"

    # Thumb: 1 base, 2 MCP, 3 IP, 4 tip.
    thumb = ([(tx - 0.02, ty + 0.17), (tx - 0.05, ty + 0.14),
              (tx - 0.08, ty + 0.10), (tx - 0.11, ty + 0.06)]
             if thumb_up else
             [(tx - 0.02, ty + 0.18), (tx - 0.05, ty + 0.15),
              (tx - 0.03, ty + 0.12), (tx - 0.01, ty + 0.10)])
    for i, (x, y) in zip(range(1, 5), thumb):
        lms[i] = types.SimpleNamespace(x=x, y=y, z=0.0)

    # Index..pinky: MCP, PIP, DIP, tip.  Extended points up to ``ty``.
    offsets = [0.0, 0.04, 0.08, 0.12]
    for finger, dx in enumerate(offsets):
        base = 5 + finger * 4
        mcp = (tx + dx, ty + 0.10)
        if finger in extended:
            pip, dip, tip = ((tx + dx, ty + 0.05),
                             (tx + dx, ty + 0.02),
                             (tx + dx, ty))
        else:
            pip, dip, tip = ((tx + dx, ty + 0.06),
                             (tx + dx, ty + 0.08),
                             (tx + dx, ty + 0.10))
        for j, (x, y) in enumerate((mcp, pip, dip, tip)):
            lms[base + j] = types.SimpleNamespace(x=x, y=y, z=0.0)
    return lms


def _demo_stroke_points(label, w, h, seed=0):
    """Take a $1 template, add a little jitter, and put it on the screen."""
    import random
    rng = random.Random(seed)
    pts = resample(recognizer.template_points(label), 64)

    cx = sum(p[0] for p in pts) / len(pts)
    cy = sum(p[1] for p in pts) / len(pts)
    angle = math.radians(rng.uniform(-6, 6))
    cos_a, sin_a = math.cos(angle), math.sin(angle)
    pts = [((x - cx) * cos_a - (y - cy) * sin_a + cx,
            (x - cx) * sin_a + (y - cy) * cos_a + cy) for x, y in pts]
    pts = [(x + rng.uniform(-0.008, 0.008), y + rng.uniform(-0.008, 0.008))
           for x, y in pts]

    x0, y0 = 0.42 * w, 0.47 * h
    bw, bh = 0.25 * w, 0.27 * h
    return [(x0 + x * bw, y0 + y * bh) for x, y in pts]


def run_demo(args):
    """Feed fake hands through the real state machine, print the result."""
    w, h = 768, 576
    calc = SkyCalc(args)
    background = ui.gradient(w, h)
    saved = []

    # 1) draw "1" and "2", each followed by 0.45 s of stillness
    script = []       # (kind, point)
    for n, label in enumerate("12"):
        pts = _demo_stroke_points(label, w, h, seed=n)
        script += [("WRITE", p) for p in pts]
        script += [("WRITE", pts[-1]) for _ in range(14)]
    # 2) thumb-only PLUS held for ~0.95 s
    script += [("PLUS", None) for _ in range(29)]
    # 3) write "3" ...
    pts = _demo_stroke_points("3", w, h, seed=2)
    script += [("WRITE", p) for p in pts]
    script += [("WRITE", pts[-1]) for _ in range(14)]
    # 4) ... then a fist for EQUALS, held for a full second; keep the result up
    script += [("EQUALS", None) for _ in range(75)]

    writing_shot = None
    seen = 0
    for index, (kind, point) in enumerate(script):
        now = index / 30.0
        frame = background.copy()
        lms = _demo_hand(kind, point, w, h)
        calc.fps = 30.0
        calc.process(frame, lms, 0.97 if lms else 0.0, now)
        out = calc.render(frame)

        for event in calc.events[seen:]:
            print(f"[demo] {now:6.2f}s  {event}")
        seen = len(calc.events)

        if writing_shot is None and calc.expression == "12+":
            writing_shot = out.copy()
            path = os.path.join(args.save_dir, "skycalc-demo-writing.png")
            os.makedirs(args.save_dir, exist_ok=True)
            cv2.imwrite(path, writing_shot)
            saved.append(path)

        if args.save_frame is not None and index == args.save_frame:
            os.makedirs(args.save_dir, exist_ok=True)
            path = os.path.join(args.save_dir, f"skycalc-demo-{index:04d}.png")
            cv2.imwrite(path, out)
            saved.append(path)

    os.makedirs(args.save_dir, exist_ok=True)
    final = os.path.join(args.save_dir, "skycalc-demo.png")
    cv2.imwrite(final, out)
    saved.append(final)

    print(f"[demo] final expression: {calc.expression}")
    print(f"[demo] final result:     {calc.result or 'none'}")
    print(f"[demo] history:          {calc.history}")
    for path in saved:
        print(f"[demo] saved {path}")
    return calc.expression, calc.result


# ------------------------------------------------------------------ live
def _ensure_readable(frame, max_width=1280):
    """Upscale small inputs so the fixed-size HUD stays legible."""
    h, w = frame.shape[:2]
    scale = max(576.0 / h, 768.0 / w, 1.0)
    if scale > 1.001:
        nw, nh = int(round(w * scale)), int(round(h * scale))
        if max_width and nw > max_width:
            scale = max(1.0, max_width / w)
            nw, nh = int(round(w * scale)), int(round(h * scale))
        frame = cv2.resize(frame, (nw, nh), interpolation=cv2.INTER_LINEAR)
    return frame


def run_live(args):
    app = App("SkyCalc", args)
    calc = SkyCalc(args)
    landmarker = create_hand(num_hands=1, mode="VIDEO")
    ticker = Ticker(30.0)

    def step(frame, key, index):
        calc.fps = app.fps.fps
        now = time.monotonic()
        if key != 255:
            calc.handle_key(key)
            if key in (ord("q"), 27):
                return None

        frame = _ensure_readable(frame, args.max_width)
        result = landmarker.detect_for_video(mp_image(frame), ticker.next())
        landmarks = result.hand_landmarks[0] if result.hand_landmarks else None
        confidence = 0.0
        if landmarks:
            handedness = getattr(result, "handedness", None) or getattr(
                result, "handednesses", None)
            if handedness:
                confidence = handedness[0][0].score
        calc.process(frame, landmarks, confidence, now)
        return calc.render(frame)

    try:
        app.run(step)
    finally:
        landmarker.close()


def main():
    args = parse_args("SkyCalc -- air-writing calculator", _extra_args)
    if args.demo:
        run_demo(args)
    else:
        run_live(args)


if __name__ == "__main__":
    main()
