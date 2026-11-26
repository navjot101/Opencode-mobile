"""Pure-Python centroid tracker + virtual line counter.

No OpenCV here on purpose: this module can be unit-tested with plain tuples.
The pipeline hands us centroids (and bounding boxes) and we return stable IDs.
"""

from __future__ import annotations

import math
from collections import deque


class Track:
    """One object we are following."""

    def __init__(self, track_id, centroid, box=None, history=40):
        self.id = track_id
        self.centroid = (float(centroid[0]), float(centroid[1]))
        self.box = box                      # (x1, y1, x2, y2) or None
        self.history = deque(maxlen=history)  # recent centroids -> trail
        self.history.append(self.centroid)
        self.missed = 0                     # frames since we last saw it
        self.counted = False                # already crossed the line once

    def update(self, centroid, box=None):
        self.centroid = (float(centroid[0]), float(centroid[1]))
        if box is not None:
            self.box = box
        self.history.append(self.centroid)
        self.missed = 0


class CentroidTracker:
    """Greedy nearest-neighbour tracker.

    Each frame we pair every old track with the closest new centroid, but only
    if the distance is below ``max_distance``.  The shortest pairs win, so a
    track keeps its ID as long as the object moves less than that per frame.
    """

    def __init__(self, max_distance, max_missed=25, history=40):
        self.max_distance = float(max_distance)
        self.max_missed = int(max_missed)
        self.history = int(history)
        self.next_id = 1
        self.tracks = {}
        self.visible = []      # IDs seen in the last frame

    # ------------------------------------------------------------------
    def update(self, centroids, boxes=None):
        centroids = [(float(c[0]), float(c[1])) for c in centroids]
        boxes = boxes or [None] * len(centroids)

        # 1. every possible pair inside the gate, cheapest first
        pairs = []
        for tid, track in self.tracks.items():
            tx, ty = track.centroid
            for j, (cx, cy) in enumerate(centroids):
                dist = math.hypot(cx - tx, cy - ty)
                if dist <= self.max_distance:
                    pairs.append((dist, tid, j))
        pairs.sort(key=lambda p: p[0])

        # 2. greedy assignment: a track and a detection are used at most once
        used_tracks, used_detections = set(), set()
        for _, tid, j in pairs:
            if tid in used_tracks or j in used_detections:
                continue
            self.tracks[tid].update(centroids[j], boxes[j])
            used_tracks.add(tid)
            used_detections.add(j)

        # 3. unmatched tracks age; drop them after max_missed frames
        for tid in list(self.tracks):
            if tid in used_tracks:
                continue
            self.tracks[tid].missed += 1
            if self.tracks[tid].missed > self.max_missed:
                del self.tracks[tid]

        # 4. unmatched detections start brand-new tracks with fresh IDs
        for j, (cx, cy) in enumerate(centroids):
            if j not in used_detections:
                self.tracks[self.next_id] = Track(
                    self.next_id, (cx, cy), boxes[j], self.history
                )
                self.next_id += 1

        self.visible = [tid for tid, t in self.tracks.items() if t.missed == 0]
        return {tid: track.centroid for tid, track in self.tracks.items()}

    def reset(self):
        self.tracks.clear()
        self.visible = []
        self.next_id = 1


class LineCounter:
    """Counts tracks that cross a vertical segment.

    Left -> right is IN, right -> left is OUT.  A track is only counted once:
    the ``counted`` flag stops a person standing on the line (or walking back
    and forth over it) from adding to the totals on every wobble.
    """

    def __init__(self, x, y1, y2):
        self.x = float(x)
        self.y1, self.y2 = sorted((float(y1), float(y2)))
        self.in_count = 0
        self.out_count = 0
        self.events = []       # every accepted crossing, for toasts
        self._side = {}        # id -> -1 (left) / +1 (right)
        self._counted = set()

    # ------------------------------------------------------------------
    def side(self, point):
        """-1 left, +1 right, 0 on the line or outside the segment."""
        x, y = float(point[0]), float(point[1])
        if y < self.y1 or y > self.y2:
            return 0                      # not on the doorway segment -> ignore
        if x < self.x:
            return -1
        if x > self.x:
            return 1
        return 0

    def update(self, tracks):
        """``tracks`` is a dict id -> Track (or id -> (x, y))."""
        events = []
        items = tracks.items() if hasattr(tracks, "items") else enumerate(tracks)
        for tid, item in items:
            position = item.centroid if hasattr(item, "centroid") else item
            now = self.side(position)
            if now == 0:                  # on the line / above or below it
                continue
            before = self._side.get(tid)
            self._side[tid] = now
            if before is None or before == now:
                continue                  # first sighting or no crossing yet
            if tid in self._counted:
                continue                  # already contributed one event

            direction = "IN" if now > before else "OUT"
            self._counted.add(tid)
            if hasattr(item, "counted"):
                item.counted = True
            if direction == "IN":
                self.in_count += 1
            else:
                self.out_count += 1
            event = {"id": tid, "direction": direction,
                     "point": (float(position[0]), float(position[1]))}
            self.events.append(event)
            events.append(event)
        return events

    def reset(self):
        self.in_count = 0
        self.out_count = 0
        self.events.clear()
        self._side.clear()
        self._counted.clear()
