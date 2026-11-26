"""FlowCount - Smart Object Counter.

Run:
    python main.py --source sample.mp4
Keys: R reset, H heatmap, Q quit.
"""

from __future__ import annotations

import sys
import time
from pathlib import Path

# make ``shared`` importable when running from inside this folder
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from shared.app import App, parse_args
from shared import ui

from pipeline import Pipeline

TITLE = "FlowCount"


def extra_args(parser):
    parser.add_argument("--min-area", type=int, default=0,
                        help="Ignore blobs smaller than this many pixels (0 = auto)")
    parser.add_argument("--max-distance", type=float, default=0.0,
                        help="Max centroid jump per frame (0 = 8%% of diagonal)")
    parser.add_argument("--history", type=int, default=400,
                        help="MOG2 background history")
    parser.add_argument("--line-x", type=float, default=0.55,
                        help="Counting line position, 0..1 of the width")
    parser.add_argument("--no-trails", action="store_true",
                        help="Do not draw fading centroid trails")
    parser.add_argument("--heatmap", action="store_true",
                        help="Start with the heatmap overlay enabled")


def _card(img, box, label, value, colour):
    """Big number card used for IN / OUT."""
    x1, y1, x2, y2 = box
    ui.panel(img, box, 0.66)
    ui.text(img, label, (x1 + 16, y1 + 27), 0.6, colour, 1)
    ui.text(img, str(value), (x1 + 16, y2 - 14), 1.7, ui.TEXT, 2)
    ui.bar(img, (x1 + 16, y2 - 7, x2 - 16, y2 - 5), 1.0, colour, thickness=2)


def _draw_hud(img, stats, fps, show_heat):
    w = img.shape[1]
    ui.top_bar(img, TITLE, "Smart object counter", fps)

    cw, ch, x0, y0 = 152, 96, 18, 94
    _card(img, (x0, y0, x0 + cw, y0 + ch), "IN", stats["in"], ui.ACCENT)
    _card(img, (x0 + cw + 10, y0, x0 + 2 * cw + 10, y0 + ch),
          "OUT", stats["out"], ui.ACCENT2)

    # small status strip under the two cards
    ui.panel(img, (x0, y0 + ch + 10, x0 + 2 * cw + 10, y0 + ch + 48), 0.62)
    ui.text(img, f"Now: {stats['visible']}", (x0 + 14, y0 + ch + 36), 0.52, ui.TEXT)
    ui.text(img, f"Tracked: {stats['tracked']}", (x0 + cw + 22, y0 + ch + 36),
            0.48, ui.MUTED)

    ui.pill(img, f"Heatmap {'ON' if show_heat else 'OFF'}", (w - 176, 96),
            active=show_heat, color=ui.WARN, scale=0.5)

    ui.key_hints(img, [("R", "Reset"), ("H", "Heatmap"), ("Q", "Quit")])


def _draw_toasts(img, toasts, now):
    """Short-lived 'IN +1' chips right where the crossing happened."""
    h, w = img.shape[:2]
    for toast in list(toasts):
        if now >= toast["until"]:
            toasts.remove(toast)
            continue
        label = toast["label"]
        tw, th = ui.text_size(label, 0.55, 1)
        cx = int(min(max(toast["point"][0], tw // 2 + 26), w - tw // 2 - 26))
        cy = int(min(max(toast["point"][1] - 24, 96), h - 86))
        box = (cx - tw // 2 - 13, cy - th - 9, cx + tw // 2 + 13, cy + 9)
        ui.rounded_rect(img, box, 10, (22, 20, 30), 0.88)
        ui.rounded_rect(img, box, 10, toast["colour"], 1.0, thickness=2)
        ui.text(img, label, (cx, cy - 5), 0.55, toast["colour"], 1, anchor="cm")


def main():
    args = parse_args(f"{TITLE} - background subtraction object counter", extra_args)
    app = App(TITLE, args)

    pipeline = None
    show_heat = bool(args.heatmap)
    toasts = []

    def step(frame, key, index):
        nonlocal pipeline, show_heat
        if key in (ord("r"), ord("R")):
            if pipeline is not None:
                pipeline.reset()
            toasts.clear()
        if key in (ord("h"), ord("H")):
            show_heat = not show_heat

        if pipeline is None:
            height, width = frame.shape[:2]
            pipeline = Pipeline(
                width, height,
                min_area=args.min_area or None,
                max_distance=args.max_distance or None,
                history=args.history,
                line_x=args.line_x,
                trails=not args.no_trails,
            )

        out, stats = pipeline.process(frame)
        if show_heat:
            out = pipeline.overlay_heatmap(out)

        now = time.time()
        for event in stats["events"]:
            colour = ui.ACCENT if event["direction"] == "IN" else ui.ACCENT2
            toasts.append({"label": f"{event['direction']} +1", "colour": colour,
                           "point": event["point"], "until": now + 0.6})

        _draw_hud(out, stats, app.fps.fps, show_heat)
        _draw_toasts(out, toasts, now)
        return out

    app.run(step)
    if pipeline is not None:
        print(f"[{TITLE}] IN={pipeline.counter.in_count} "
              f"OUT={pipeline.counter.out_count} "
              f"tracked={len(pipeline.tracker.tracks)} "
              f"min_area={pipeline.min_area}")


if __name__ == "__main__":
    main()
