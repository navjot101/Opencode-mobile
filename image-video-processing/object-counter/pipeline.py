"""The image-processing pipeline: motion -> blobs -> centroids -> counters.

Everything that touches pixels lives here so ``main.py`` only deals with the
HUD and keyboard.  Pure OpenCV + NumPy, no machine learning.
"""

from __future__ import annotations

import cv2
import math
import numpy as np

from tracker import CentroidTracker, LineCounter

# one colour per track ID, cycled
PALETTE = [
    (150, 230, 90),    # green
    (255, 170, 90),    # orange
    (80, 200, 250),    # yellow
    (220, 150, 255),   # pink
    (255, 210, 120),   # cyan
]


class Pipeline:
    """Background subtraction + contours + tracking + line crossing."""

    def __init__(self, width, height, min_area=None, max_distance=None,
                 history=400, line_x=0.55, trails=True):
        self.width, self.height = int(width), int(height)
        self.diagonal = math.hypot(self.width, self.height)
        # default area gate: 0.25% of the frame, but never below 600 px
        auto_area = max(600, int(self.width * self.height * 0.0025))
        self.min_area = int(min_area) if min_area else auto_area
        self.max_distance = float(max_distance) if max_distance else 0.08 * self.diagonal
        self.trails = trails

        # MOG2 = Mixture of Gaussians background model (shadows marked as 127)
        self.bg = cv2.createBackgroundSubtractorMOG2(
            history=int(history), varThreshold=32, detectShadows=True
        )
        self.k_open = np.ones((3, 3), np.uint8)
        self.k_dilate = np.ones((5, 5), np.uint8)

        line_x = min(0.95, max(0.05, float(line_x)))
        self.counter = LineCounter(
            int(line_x * self.width), int(0.12 * self.height), int(0.88 * self.height)
        )
        self.tracker = CentroidTracker(self.max_distance, max_missed=25)

        # heatmap at 1/4 resolution keeps the per-frame cost tiny
        self.heat_scale = 4
        self.heat = np.zeros(
            (max(1, self.height // self.heat_scale),
             max(1, self.width // self.heat_scale)), np.float32
        )

    # ------------------------------------------------------------------ core
    def process(self, frame):
        """Run the whole detection pipeline and draw the detection layer."""
        if frame.shape[0] != self.height or frame.shape[1] != self.width:
            frame = cv2.resize(frame, (self.width, self.height))

        # 1. smooth a little so sensor noise does not become "motion"
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        blur = cv2.GaussianBlur(gray, (5, 5), 0)

        # 2. foreground mask from the running background model
        mask = self.bg.apply(blur)

        # 3. MOG2 paints shadows gray (127); they must not become blobs
        mask[mask == 127] = 0

        # 4. small open removes speckles, dilate joins body parts together
        mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, self.k_open)
        mask = cv2.dilate(mask, self.k_dilate, iterations=1)

        # 5. contours -> area filter -> centroid + bounding box
        contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL,
                                       cv2.CHAIN_APPROX_SIMPLE)
        centroids, boxes = [], []
        for contour in contours:
            x, y, w, h = cv2.boundingRect(contour)
            # footprint area: more forgiving than contour area for thin limbs
            # and partly occluded people, which is exactly what a counter needs
            if w * h < self.min_area:
                continue
            moments = cv2.moments(contour)
            if moments["m00"] <= 0:
                continue
            cx = moments["m10"] / moments["m00"]
            cy = moments["m01"] / moments["m00"]
            centroids.append((cx, cy))
            boxes.append((x, y, x + w, y + h))

        # 6. keep IDs stable, then test the line for each visible track
        self.tracker.update(centroids, boxes)
        visible = {tid: self.tracker.tracks[tid] for tid in self.tracker.visible}
        events = self.counter.update(visible)

        # 7. heatmap: decay slowly, then add this frame's hits
        self.heat *= 0.999
        hits = np.zeros_like(self.heat)
        for cx, cy in centroids:
            cv2.circle(hits,
                       (int(cx / self.heat_scale), int(cy / self.heat_scale)),
                       4, 1.0, -1)
        self.heat += hits

        # 8. draw the detection layer (HUD is added by main.py)
        out = frame.copy()
        self._draw_trails(out)
        self._draw_tracks(out)
        self._draw_line(out)

        stats = {
            "in": self.counter.in_count,
            "out": self.counter.out_count,
            "visible": len(visible),          # tracks seen this frame
            "tracked": len(self.tracker.tracks),
            "detections": len(centroids),
            "events": events,
            "mask": mask,
        }
        return out, stats

    def reset(self):
        """R key: forget counts, tracks and heat."""
        self.counter.reset()
        self.tracker.reset()
        self.heat[:] = 0

    # ------------------------------------------------------------------ heat
    def overlay_heatmap(self, frame, strength=0.62, threshold=0.03):
        """Blend the accumulated heatmap over ``frame`` with COLORMAP_JET."""
        heat = cv2.resize(self.heat, (self.width, self.height),
                          interpolation=cv2.INTER_LINEAR)
        heat = cv2.GaussianBlur(heat, (0, 0), 9)
        peak = float(heat.max())
        if peak <= 1e-6:
            return frame
        norm = np.clip(heat / peak, 0.0, 1.0)
        color = cv2.applyColorMap((norm * 255).astype(np.uint8), cv2.COLORMAP_JET)
        alpha = np.where(norm > threshold, np.clip(norm * strength * 1.8, 0, strength), 0.0)
        alpha = alpha[..., None]
        frame[:] = (color * alpha + frame * (1.0 - alpha)).astype(np.uint8)
        return frame

    # ------------------------------------------------------------------ draw
    def _draw_trails(self, img):
        if not self.trails:
            return
        for tid, track in self.tracker.tracks.items():
            points = list(track.history)
            if len(points) < 2:
                continue
            colour = PALETTE[(tid - 1) % len(PALETTE)]
            for i in range(1, len(points)):
                fade = 0.3 + 0.7 * (i / len(points))   # old points stay visible
                shade = tuple(int(c * fade) for c in colour)
                p1 = (int(points[i - 1][0]), int(points[i - 1][1]))
                p2 = (int(points[i][0]), int(points[i][1]))
                cv2.line(img, p1, p2, shade, 2, cv2.LINE_AA)

    def _draw_tracks(self, img):
        for tid in self.tracker.visible:
            track = self.tracker.tracks[tid]
            colour = PALETTE[(tid - 1) % len(PALETTE)]
            if track.box is not None:
                x1, y1, x2, y2 = [int(v) for v in track.box]
                cv2.rectangle(img, (x1, y1), (x2, y2), colour, 2, cv2.LINE_AA)
                label = f"ID {tid}"
                (tw, th), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_DUPLEX, 0.45, 1)
                ty = max(18, y1 - 6)
                cv2.rectangle(img, (x1, ty - th - 6), (x1 + tw + 12, ty + 4),
                              (24, 22, 32), -1, cv2.LINE_AA)
                cv2.putText(img, label, (x1 + 6, ty), cv2.FONT_HERSHEY_DUPLEX,
                            0.45, colour, 1, cv2.LINE_AA)
            cx, cy = int(track.centroid[0]), int(track.centroid[1])
            cv2.circle(img, (cx, cy), 5, colour, -1, cv2.LINE_AA)
            cv2.circle(img, (cx, cy), 6, (245, 245, 250), 1, cv2.LINE_AA)

    def _draw_line(self, img):
        x, y1, y2 = int(self.counter.x), int(self.counter.y1), int(self.counter.y2)
        # soft glow underneath a crisp 2 px line
        glow = np.zeros_like(img)
        cv2.line(glow, (x, y1), (x, y2), (120, 245, 255), 11, cv2.LINE_AA)
        glow = cv2.GaussianBlur(glow, (0, 0), 7)
        cv2.addWeighted(glow, 0.7, img, 1.0, 0, dst=img)
        cv2.line(img, (x, y1), (x, y2), (150, 255, 255), 2, cv2.LINE_AA)
        for y in (y1, y2):
            cv2.circle(img, (x, y), 5, (150, 255, 255), -1, cv2.LINE_AA)
            cv2.circle(img, (x, y), 9, (150, 255, 255), 1, cv2.LINE_AA)

        # direction labels sit on opposite sides of the line
        font = cv2.FONT_HERSHEY_DUPLEX
        self._tag(img, "IN  >", (x + 12, y1 + 56), (70, 180, 60), font)
        self._tag(img, "<  OUT", (x - 12, y1 + 56), (60, 130, 230), font,
                  align_right=True)

    @staticmethod
    def _tag(img, label, org, colour, font, align_right=False):
        (tw, th), _ = cv2.getTextSize(label, font, 0.55, 1)
        x = org[0] - tw - 16 if align_right else org[0] - 8
        x = max(0, min(x, img.shape[1] - tw - 16))   # stay inside the frame
        box = (x, org[1] - th - 10, x + tw + 16, org[1] + 8)
        cv2.rectangle(img, (box[0], box[1]), (box[2], box[3]), (22, 20, 30), -1,
                      cv2.LINE_AA)
        cv2.rectangle(img, (box[0], box[1]), (box[2], box[3]), colour, 1,
                      cv2.LINE_AA)
        cv2.putText(img, label, (x + 8, org[1] - 1), font, 0.55, colour, 1,
                    cv2.LINE_AA)
