"""A tiny drawing toolkit that gives every project the same dark, modern HUD.

Everything here is plain OpenCV: rounded translucent panels, text, progress
rings and chips.  No UI framework, no extra dependency -- just pixels.
"""

from __future__ import annotations

import cv2
import numpy as np

# ---------------------------------------------------------------- palette (BGR)
BG = (20, 18, 26)
PANEL = (38, 34, 48)
PANEL_SOFT = (48, 43, 60)
TEXT = (242, 244, 250)
MUTED = (150, 152, 170)
ACCENT = (150, 230, 90)        # green
ACCENT2 = (255, 170, 90)       # blue
WARN = (80, 200, 250)          # yellow
DANGER = (90, 90, 240)         # red
WHITE = (255, 255, 255)
BLACK = (0, 0, 0)

FONT = cv2.FONT_HERSHEY_DUPLEX
FONT_BOLD = cv2.FONT_HERSHEY_DUPLEX


def _clamp_box(img: np.ndarray, box):
    h, w = img.shape[:2]
    x1, y1, x2, y2 = [int(v) for v in box]
    x1, x2 = sorted((max(0, min(w - 1, x1)), max(0, min(w - 1, x2))))
    y1, y2 = sorted((max(0, min(h - 1, y1)), max(0, min(h - 1, y2))))
    return x1, y1, x2, y2


def blend_rect(img, box, color, alpha=1.0):
    x1, y1, x2, y2 = _clamp_box(img, box)
    if x2 <= x1 or y2 <= y1:
        return
    roi = img[y1:y2, x1:x2]
    if alpha >= 1.0:
        roi[:] = color
    else:
        overlay = np.empty_like(roi)
        overlay[:] = color
        cv2.addWeighted(overlay, alpha, roi, 1.0 - alpha, 0, dst=roi)


def rounded_rect(img, box, radius=16, color=PANEL, alpha=0.72, thickness=-1):
    """Draw a rounded rectangle (optionally translucent)."""
    x1, y1, x2, y2 = _clamp_box(img, box)
    if x2 - x1 < 4 or y2 - y1 < 4:
        return
    radius = int(max(2, min(radius, (x2 - x1) // 2, (y2 - y1) // 2)))

    if alpha < 1.0:
        layer = img.copy()
        target = layer
    else:
        target = img

    if thickness < 0:
        cv2.rectangle(target, (x1 + radius, y1), (x2 - radius, y2), color, -1)
        cv2.rectangle(target, (x1, y1 + radius), (x2, y2 - radius), color, -1)
        for cx, cy in (
            (x1 + radius, y1 + radius),
            (x2 - radius, y1 + radius),
            (x1 + radius, y2 - radius),
            (x2 - radius, y2 - radius),
        ):
            cv2.circle(target, (cx, cy), radius, color, -1)
    else:
        cv2.line(target, (x1 + radius, y1), (x2 - radius, y1), color, thickness, cv2.LINE_AA)
        cv2.line(target, (x1 + radius, y2), (x2 - radius, y2), color, thickness, cv2.LINE_AA)
        cv2.line(target, (x1, y1 + radius), (x1, y2 - radius), color, thickness, cv2.LINE_AA)
        cv2.line(target, (x2, y1 + radius), (x2, y2 - radius), color, thickness, cv2.LINE_AA)
        for cx, cy, a1, a2 in (
            (x1 + radius, y1 + radius, 180, 270),
            (x2 - radius, y1 + radius, 270, 360),
            (x1 + radius, y2 - radius, 90, 180),
            (x2 - radius, y2 - radius, 0, 90),
        ):
            cv2.ellipse(target, (cx, cy), (radius, radius), 0, a1, a2, color, thickness, cv2.LINE_AA)

    if alpha < 1.0:
        cv2.addWeighted(layer, alpha, img, 1.0 - alpha, 0, dst=img)


def text_size(value, scale=0.7, thickness=1):
    (w, h), base = cv2.getTextSize(str(value), FONT, scale, thickness)
    return w, h + base


def text(img, value, org, scale=0.7, color=TEXT, thickness=1, anchor="lt", max_width=None):
    """Draw text.  ``anchor`` uses the first letter for horizontal (l/c/r)
    and the first letter of the second character set for vertical (t/m/b)."""
    value = str(value)
    if max_width:
        tw, _ = text_size(value, scale, thickness)
        if tw > max_width and tw > 0:
            scale *= max_width / tw
    tw, th = text_size(value, scale, thickness)
    x, y = int(org[0]), int(org[1])
    if anchor[0] == "c":
        x -= tw // 2
    elif anchor[0] == "r":
        x -= tw
    if anchor[1] == "m":
        y += th // 2
    elif anchor[1] == "b":
        y += th
    cv2.putText(img, value, (x, y), FONT, scale, color, thickness, cv2.LINE_AA)
    return tw, th


def panel(img, box, alpha=0.72, color=PANEL, radius=18, border=None):
    rounded_rect(img, box, radius, color, alpha)
    if border is not None:
        rounded_rect(img, box, radius, border, 1.0, thickness=1)


def pill(img, label, org, active=False, color=ACCENT, scale=0.55):
    """Draw a rounded chip and return its width."""
    tw, th = text_size(label, scale, 1)
    pad_x, pad_y = 14, 8
    box = (org[0], org[1], org[0] + tw + pad_x * 2, org[1] + th + pad_y * 2)
    rounded_rect(img, box, 14, color if active else PANEL_SOFT, 0.95 if active else 0.7)
    text(img, label, (box[0] + pad_x, box[1] + pad_y - 2), scale,
         BLACK if active else MUTED, 1)
    return box[2] - box[0]


def ring(img, center, radius, fraction, color=ACCENT, track=(60, 56, 72), thickness=10):
    fraction = max(0.0, min(1.0, float(fraction)))
    cv2.ellipse(img, center, (radius, radius), 0, 0, 360, track, thickness, cv2.LINE_AA)
    if fraction > 0:
        cv2.ellipse(img, center, (radius, radius), 0, -90, -90 + int(360 * fraction),
                    color, thickness, cv2.LINE_AA)


def bar(img, box, fraction, color=ACCENT, track=(60, 56, 72), thickness=None):
    x1, y1, x2, y2 = [int(v) for v in box]
    thickness = thickness or max(4, (y2 - y1))
    cv2.line(img, (x1, y1), (x2, y1), track, thickness, cv2.LINE_AA)
    end = x1 + int((x2 - x1) * max(0.0, min(1.0, fraction)))
    if end > x1:
        cv2.line(img, (x1, y1), (end, y1), color, thickness, cv2.LINE_AA)


def top_bar(img, title, subtitle="", fps=None, accent=ACCENT):
    h, w = img.shape[:2]
    blend_rect(img, (0, 0, w, 78), (14, 12, 20), 0.55)
    cv2.line(img, (0, 79), (w, 79), (55, 50, 68), 1, cv2.LINE_AA)

    cv2.circle(img, (34, 39), 7, accent, -1, cv2.LINE_AA)
    text(img, title, (54, 32), 0.85, TEXT, 1, max_width=w - 230)
    if subtitle:
        text(img, subtitle, (54, 60), 0.55, MUTED, 1, max_width=w - 230)

    if fps is not None:
        label = f"{fps:4.1f} FPS"
        tw, _ = text_size(label, 0.55, 1)
        box = (w - tw - 44, 20, w - 22, 58)
        rounded_rect(img, box, 16, PANEL_SOFT, 0.75)
        text(img, label, (w - tw - 33, 44), 0.55, MUTED, 1)


def key_hints(img, hints, y=None):
    """Bottom bar with ``[key] label`` chips.  hints = [("1", "Squat"), ...]

    Small frames (or long labels) automatically wrap onto extra rows so the
    hints are never clipped.
    """
    h, w = img.shape[:2]
    scale = 0.5
    base_y = y if y is not None else h - 52

    # 1. Lay the items out left-to-right, wrapping when a row is full.
    rows: list[list[tuple]] = []
    row: list[tuple] = []
    x = 24
    for key, label in hints:
        kw, _ = text_size(key, scale, 1)
        lw, _ = text_size(label, 0.52, 1)
        chip_w = kw + 24
        item_w = chip_w + 8 + lw + 24
        if row and x + item_w > w - 18:
            rows.append(row)
            row = []
            x = 24
        row.append((key, label, x, kw, lw))
        x += item_w
    if row:
        rows.append(row)

    # 2. Draw the bar background (taller when there are several rows).
    row_h = 30
    bar_top = base_y - 18 - (len(rows) - 1) * row_h
    blend_rect(img, (0, bar_top, w, h), (14, 12, 20), 0.72)

    # 3. The first row sits on the bottom line, extra rows go above it.
    for r, row in enumerate(rows):
        ry = base_y - (len(rows) - 1 - r) * row_h
        for key, label, x, kw, _lw in row:
            chip = (x, ry - 12, x + kw + 24, ry + 16)
            rounded_rect(img, chip, 10, PANEL_SOFT, 0.9)
            text(img, key, (x + 12, ry + 9), scale, ACCENT, 1)
            text(img, label, (chip[2] + 8, ry + 9), 0.52, MUTED, 1)


def toast(img, message, color=ACCENT, position="center", scale=0.8):
    h, w = img.shape[:2]
    tw, th = text_size(message, scale, 1)
    if tw + 52 > w - 20:
        scale = max(0.5, scale * (w - 72) / max(tw, 1))
        tw, th = text_size(message, scale, 1)
    pad = 26
    if position == "center":
        cy = int(h * 0.22)
    else:
        cy = int(h * 0.12)
    box = (w // 2 - tw // 2 - pad, cy - th - pad, w // 2 + tw // 2 + pad, cy + pad)
    rounded_rect(img, box, 18, (25, 23, 34), 0.82)
    rounded_rect(img, box, 18, color, 1.0, thickness=2)
    text(img, message, (w // 2, cy - pad // 2), scale, color, 1, anchor="cm")


def fit(frame, max_width, max_height):
    h, w = frame.shape[:2]
    scale = min(max_width / w, max_height / h, 1.0)
    if scale >= 1.0:
        return frame
    return cv2.resize(frame, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)


def dim(frame, amount=0.35):
    return cv2.convertScaleAbs(frame, alpha=1.0 - amount, beta=0)


def gradient(width, height, top=(32, 28, 44), bottom=(14, 12, 20)):
    """Vertical gradient used as a default background."""
    top = np.array(top, dtype=np.float32)
    bottom = np.array(bottom, dtype=np.float32)
    ramp = np.linspace(0, 1, height, dtype=np.float32)[:, None, None]
    img = top[None, None, :] * (1 - ramp) + bottom[None, None, :] * ramp
    return np.repeat(img, width, axis=1).astype(np.uint8)
