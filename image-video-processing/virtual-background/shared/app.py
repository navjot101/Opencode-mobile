"""Shared video loop + CLI so all four apps behave the same way.

Usage inside a project::

    args = parse_args("My project")
    app = App("My project", args)
    app.run(step)          # step(frame, key, index) -> annotated frame

The loop handles: webcam/video input, resizing, FPS, recording, headless
testing (``--headless``), screenshots (``--save-frame``) and quitting.
"""

from __future__ import annotations

import argparse
import os
import time

import cv2

from .video import FPSCounter, FramePump, VideoWriter, parse_source


def parse_args(description: str, extra=None):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--source", default="0",
                        help="Camera index (0) or path to a video/image file")
    parser.add_argument("--width", type=int, default=1280, help="Requested camera width")
    parser.add_argument("--height", type=int, default=720, help="Requested camera height")
    parser.add_argument("--max-width", type=int, default=1280,
                        help="Resize frames wider than this before processing")
    parser.add_argument("--record", default=None, help="Write annotated output to this .mp4")
    parser.add_argument("--headless", action="store_true",
                        help="No window (for tests / servers)")
    parser.add_argument("--max-frames", type=int, default=0,
                        help="Stop after N frames (0 = run until quit)")
    parser.add_argument("--save-frame", type=int, default=None,
                        help="Save this frame index as a PNG")
    parser.add_argument("--save-dir", default="screenshots",
                        help="Folder for --save-frame output")
    parser.add_argument("--no-mirror", action="store_true",
                        help="Do not mirror the webcam image")
    if extra:
        extra(parser)
    return parser.parse_args()


class App:
    def __init__(self, title: str, args, hud_hints=None):
        self.title = title
        self.args = args
        self.hud_hints = hud_hints or []
        self.pump = FramePump(
            parse_source(args.source),
            width=args.width,
            height=args.height,
            mirror=False if args.no_mirror else None,
        )
        self.fps = FPSCounter()
        self.writer = None
        self.frame_index = 0
        self.started = time.time()

    # ------------------------------------------------------------------
    def run(self, step):
        """``step(frame, key, index) -> np.ndarray`` (may return None to quit)."""
        if not self.args.headless:
            cv2.namedWindow(self.title, cv2.WINDOW_NORMAL)

        key = 255
        try:
            while True:
                ok, frame = self.pump.read()
                if not ok:
                    break

                frame = self._fit(frame)
                out = step(frame, key, self.frame_index)
                if out is None:
                    break
                out = self._fit(out)

                self.fps.tick()
                if self.writer is None and self.args.record:
                    h, w = out.shape[:2]
                    self.writer = VideoWriter(self.args.record, w, h, 30.0)
                if self.writer is not None:
                    self.writer.write(out)

                if self.args.save_frame is not None and self.frame_index == self.args.save_frame:
                    self._snapshot(out, self.frame_index)

                if not self.args.headless:
                    cv2.imshow(self.title, out)
                    raw = cv2.waitKey(1)
                    key = raw & 0xFF if raw != -1 else 255
                    if key in (27, ord("q")):
                        break
                else:
                    key = 255
                    if self.frame_index % 30 == 0:
                        print(f"[{self.title}] frame {self.frame_index}  {self.fps.fps:.1f} FPS")

                self.frame_index += 1
                if self.args.max_frames and self.frame_index >= self.args.max_frames:
                    break
        finally:
            self.close()

        print(f"[{self.title}] processed {self.frame_index} frames "
              f"in {time.time() - self.started:.1f}s")
        return self.frame_index

    # ------------------------------------------------------------------
    def _fit(self, frame):
        limit = self.args.max_width
        if limit and frame.shape[1] > limit:
            scale = limit / frame.shape[1]
            frame = cv2.resize(frame, (limit, int(frame.shape[0] * scale)),
                               interpolation=cv2.INTER_AREA)
        return frame

    def _snapshot(self, frame, index):
        os.makedirs(self.args.save_dir, exist_ok=True)
        name = f"{self.title.lower().replace(' ', '-')}-{index:04d}.png"
        path = os.path.join(self.args.save_dir, name)
        cv2.imwrite(path, frame)
        print(f"[{self.title}] saved {path}")

    def close(self):
        if self.writer is not None:
            self.writer.release()
            self.writer = None
        self.pump.release()
        if not self.args.headless:
            try:
                cv2.destroyAllWindows()
            except cv2.error:
                pass
