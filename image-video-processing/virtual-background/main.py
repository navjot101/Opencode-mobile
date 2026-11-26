"""BG Studio - real-time virtual background with MediaPipe Selfie Segmenter.

Run from this folder::

    python main.py                          # webcam
    python main.py --source clip.mp4 --bg photo.jpg
    python main.py --source photo.jpg --headless --max-frames 8

Controls: 1-4 modes, B background preset, [ ] edge shrink/expand,
S snapshot, Q quit.
"""

from __future__ import annotations

import os
import sys
import time
from pathlib import Path

# When launched as ``python main.py`` the repo root is not on sys.path.
sys.path.insert(0, str(Path(__file__).resolve().parent))

import cv2
import numpy as np

from background import (apply_threshold, clamp_threshold, compose, feather,
                        make_background, resize_mask, smooth_mask)
from shared import ui
from shared.app import App, parse_args
from shared.landmarker import Ticker, create_segmenter, mp_image

MODES = ["blur", "image", "green", "mono"]
MODE_LABELS = ["1 Blur", "2 Image", "3 Green", "4 Mono"]
PRESETS = [("Slate", "slate"), ("Ocean", "ocean"), ("Warm", "warm"), ("Forest", "forest")]
FEATHER_SIGMA = 3.0
TOAST_FRAMES = 45


# ---------------------------------------------------------------------- CLI
def extra_args(parser):
    parser.add_argument("--bg", default=None, help="Background image for Image mode")
    parser.add_argument("--alpha", type=float, default=0.65,
                        help="Mask EMA weight for the new frame (default 0.65)")
    parser.add_argument("--blur", type=int, default=31,
                        help="Gaussian kernel size for Blur mode (default 31)")
    parser.add_argument("--threshold", type=float, default=0.5,
                        help="Person mask edge threshold (default 0.5)")
    parser.add_argument("--no-mask-preview", action="store_true",
                        help="Hide the small MASK panel")
    parser.add_argument("--mode", default="blur", choices=MODES, help="Start mode")


# ------------------------------------------------------------------ helpers
def background_name(state, args):
    if state["preset"] == 0 and state["bg_image"] is not None:
        return os.path.basename(args.bg)
    return PRESETS[state["preset"]][0]


def get_background(state, frame):
    """Build/cache the background for the active mode."""
    h, w = frame.shape[:2]
    mode = state["mode"]
    if mode == 0:  # blurred, slightly dimmed copy of the frame
        k = state["blur"]
        blurred = cv2.GaussianBlur(frame, (k, k), 0)
        return cv2.convertScaleAbs(blurred, alpha=0.88, beta=0)
    if mode == 1:  # --bg image, or the current gradient preset
        preset = state["preset"]
        image = state["bg_image"] if preset == 0 else None
        key = ("image" if image is not None else PRESETS[preset][1], w, h)
        if key not in state["cache"]:
            state["cache"][key] = make_background(key[0], frame.shape, image)
        return state["cache"][key]
    if mode == 2:  # chroma-key green
        return make_background("green", frame.shape)
    return make_background("mono", frame.shape)  # dark gray for Mono


def apply_vignette(frame, cache):
    """Slightly darken the corners - cheap polish, keeps the centre clean."""
    h, w = frame.shape[:2]
    if (w, h) not in cache:
        ys, xs = np.mgrid[0:h, 0:w]
        r = np.sqrt(((xs - w / 2) / (w / 2)) ** 2 + ((ys - h / 2) / (h / 2)) ** 2)
        r = np.clip(r / np.sqrt(2), 0.0, 1.0)
        cache[(w, h)] = (1.0 - 0.18 * r ** 2)[:, :, None].astype(np.float32)
    out = frame.astype(np.float32) * cache[(w, h)]
    return np.clip(out, 0, 255).astype(np.uint8)


def save_snapshot(frame):
    os.makedirs("snapshots", exist_ok=True)
    name = time.strftime("bg_%Y%m%d_%H%M%S.png")
    path = os.path.join("snapshots", name)
    cv2.imwrite(path, frame)
    return path


# ---------------------------------------------------------------------- HUD
def mode_pill(img, label, x, y, scale, active):
    """Rounded chip with vertically centred text."""
    (tw, glyph_h), _ = cv2.getTextSize(label, ui.FONT, scale, 1)
    pad_x, pad_y = 12, 7
    box = (x, y, x + tw + pad_x * 2, y + glyph_h + pad_y * 2)
    color = ui.ACCENT if active else ui.PANEL_SOFT
    ui.rounded_rect(img, box, (box[3] - box[1]) // 2, color, 0.95 if active else 0.8)
    ui.text(img, label, (x + pad_x, y + pad_y + glyph_h), scale,
            ui.BLACK if active else ui.TEXT, 1)
    return box[2] - box[0]


def draw_hud(img, mask, mode, bg_name, threshold, coverage, fps, show_preview):
    """Dark HUD: title/FPS, mode pills, mask thumbnail, coverage, key hints."""
    w = img.shape[1]
    ui.top_bar(img, "BG STUDIO", "Real-time virtual background", fps)

    narrow = w < 700                       # 768x576 is the target; shrink for small photos
    scale = 0.55 if not narrow else 0.45
    y = 96 if not narrow else 86

    # Mode pills, highlighting the active one.  On narrow frames use a 2x2
    # block on the left so the pills never run across the face.
    for row in range(2 if narrow else 1):
        x = 24
        for col in range(2 if narrow else 4):
            i = row * 2 + col
            x += mode_pill(img, MODE_LABELS[i], x, y + row * 36, scale, i == mode) + 8

    # Live mask thumbnail, top-right so it never sits on the face.
    pw = 160 if not narrow else 116
    ph = int(pw * 9 / 16)
    panel_x1 = w - 48 - pw
    if show_preview:
        ui.panel(img, (panel_x1, y, w - 24, y + ph + 52), alpha=0.66)
        ui.text(img, "MASK", (panel_x1 + 12, y + 22), 0.45, ui.MUTED, 1)
        thumb = cv2.resize(mask, (pw, ph), interpolation=cv2.INTER_LINEAR)
        thumb = cv2.cvtColor((np.clip(thumb, 0, 1) * 255).astype(np.uint8), cv2.COLOR_GRAY2BGR)
        img[y + 30:y + 30 + ph, panel_x1 + 12:panel_x1 + 12 + pw] = thumb
        ui.rounded_rect(img, (panel_x1 + 12, y + 30, panel_x1 + 12 + pw, y + 30 + ph),
                        6, (70, 64, 86), 1.0, thickness=1)
        ui.text(img, f"{coverage:.1f}% person", (panel_x1 + 12, y + ph + 42),
                0.44, ui.ACCENT, 1)

    # Stats: left column on 768x576, under the mask panel on small photos
    # (the Messi test image has its face in the centre at that height).
    if narrow:
        sx, sy = panel_x1 + 6, y + ph + 64
        ui.text(img, f"BG  {bg_name}", (sx, sy), 0.46, ui.TEXT, 1, max_width=130)
        ui.text(img, f"EDGE  {threshold:.2f}", (sx, sy + 20), 0.46, ui.ACCENT, 1)
        if not show_preview:
            ui.text(img, f"COVERAGE  {coverage:.1f}%", (sx, sy + 40), 0.42, ui.MUTED, 1)
    else:
        ui.text(img, f"BG  {bg_name}", (26, y + 54), 0.5, ui.TEXT, 1, max_width=240)
        ui.text(img, f"EDGE  {threshold:.2f}", (26, y + 76), 0.5, ui.ACCENT, 1)
        ui.text(img, "COVERAGE", (26, y + 101), 0.42, ui.MUTED, 1)
        ui.bar(img, (104, y + 95, 246, y + 95), coverage / 100.0,
               ui.ACCENT, thickness=6)
        ui.text(img, f"{coverage:.1f}%", (254, y + 101), 0.44, ui.ACCENT, 1)

    if narrow:
        hints = [("1-4", "Mode"), ("S", "Snap"), ("B", "BG"), ("[ ]", "Edge"), ("Q", "Quit")]
    else:
        hints = [("1-4", "Modes"), ("S", "Snapshot"), ("B", "Background"),
                 ("[ ]", "Edge"), ("Q", "Quit")]
    ui.key_hints(img, hints)


# ---------------------------------------------------------------------- main
def main():
    args = parse_args("BG Studio - real-time virtual background", extra_args)
    args.alpha = float(np.clip(args.alpha, 0.05, 1.0))
    args.threshold = clamp_threshold(args.threshold)
    args.blur = max(3, int(args.blur) | 1)          # Gaussian kernel must be odd

    bg_image = None
    if args.bg:
        bg_image = cv2.imread(args.bg)
        if bg_image is None:
            print(f"[BG Studio] warning: could not read --bg '{args.bg}', using gradient")
        else:
            print(f"[BG Studio] background image: {args.bg}")

    state = {
        "mode": MODES.index(args.mode),
        "preset": 0,
        "bg_image": bg_image,
        "blur": args.blur,
        "threshold": args.threshold,
        "prev_mask": None,                  # EMA history
        "cache": {},                        # backgrounds by (kind, w, h)
        "vignette": {},
        "toast": "",
        "toast_frame": -TOAST_FRAMES,
        "snap": False,
    }

    segmenter = create_segmenter("VIDEO")
    ticker = Ticker(30.0)
    app = App("BG Studio", args)

    def step(frame, key, index):
        # ------------------------------------------------ keyboard controls
        if key in (ord("1"), ord("2"), ord("3"), ord("4")):
            state["mode"] = key - ord("1")
            state["toast"], state["toast_frame"] = f"Mode: {MODES[state['mode']].title()}", index
        elif key in (ord("b"), ord("B")):
            state["preset"] = (state["preset"] + 1) % len(PRESETS)
            state["mode"] = 1                # show the new background immediately
            state["toast"] = f"Background: {background_name(state, args)}"
            state["toast_frame"] = index
        elif key == ord("["):                # shrink the person edge
            state["threshold"] = clamp_threshold(state["threshold"] + 0.02)
            state["toast"], state["toast_frame"] = f"Edge {state['threshold']:.2f}", index
        elif key == ord("]"):                # expand the person edge
            state["threshold"] = clamp_threshold(state["threshold"] - 0.02)
            state["toast"], state["toast_frame"] = f"Edge {state['threshold']:.2f}", index
        elif key in (ord("s"), ord("S")):
            state["snap"] = True

        # ------------------------------------------------ mask pipeline
        h, w = frame.shape[:2]
        result = segmenter.segment_for_video(mp_image(frame), ticker.next())
        if result.confidence_masks:
            raw = np.squeeze(result.confidence_masks[0].numpy_view())
            mask = resize_mask(raw, w, h)                       # 1) frame size
            mask = smooth_mask(state["prev_mask"], mask, args.alpha)  # 2) EMA
            state["prev_mask"] = mask
            mask = feather(mask, FEATHER_SIGMA)                 # 3) soft edge
            mask = apply_threshold(mask, state["threshold"])    # 4) edge position
        else:
            mask = np.ones((h, w), dtype=np.float32)            # fail open

        # ------------------------------------------------ composite
        foreground = frame
        if state["mode"] == 3:  # Mono: grey person on a dark grey gradient
            foreground = cv2.cvtColor(cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY),
                                      cv2.COLOR_GRAY2BGR)
        background = get_background(state, frame)
        out = compose(foreground, mask, background)
        out = apply_vignette(out, state["vignette"])
        coverage = float(mask.mean()) * 100.0

        draw_hud(out, mask, state["mode"], background_name(state, args),
                 state["threshold"], coverage, app.fps.fps, not args.no_mask_preview)

        # ------------------------------------------------ snapshot + toast
        if state.pop("snap", False):
            path = save_snapshot(out)
            state["toast"], state["toast_frame"] = "Saved snapshot", index
            print(f"[BG Studio] saved {path}")
        if state["toast"] and index - state["toast_frame"] < TOAST_FRAMES:
            ui.toast(out, state["toast"])
        return out

    try:
        app.run(step)
    finally:
        segmenter.close()


if __name__ == "__main__":
    main()
