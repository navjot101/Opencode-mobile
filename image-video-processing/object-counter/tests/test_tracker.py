"""Unit tests for the pure-Python tracker and line counter (no video needed)."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from tracker import CentroidTracker, LineCounter, Track


class TestCentroidTracker(unittest.TestCase):
    def test_same_object_keeps_id(self):
        tracker = CentroidTracker(max_distance=50, max_missed=5)
        first = tracker.update([(100, 100)])
        second = tracker.update([(104, 102)])
        self.assertEqual(list(first), [1])
        self.assertEqual(list(second), [1])
        self.assertAlmostEqual(second[1][0], 104)
        self.assertAlmostEqual(second[1][1], 102)

    def test_new_objects_get_incrementing_ids(self):
        tracker = CentroidTracker(max_distance=50, max_missed=5)
        tracker.update([(100, 100)])
        ids = tracker.update([(100, 100), (400, 300)])
        self.assertEqual(set(ids), {1, 2})
        self.assertEqual(tracker.next_id, 3)

    def test_missing_track_expires_after_max_missed(self):
        tracker = CentroidTracker(max_distance=50, max_missed=3)
        tracker.update([(100, 100)])
        for _ in range(3):
            ids = tracker.update([])
            self.assertIn(1, ids)          # allowed to miss a few frames
        ids = tracker.update([])           # 4th miss > max_missed
        self.assertEqual(ids, {})
        self.assertEqual(tracker.tracks, {})

    def test_nearest_centroid_wins(self):
        tracker = CentroidTracker(max_distance=100, max_missed=5)
        tracker.update([(0, 0)])
        # one old track, two detections: the close one must keep ID 1
        ids = tracker.update([(80, 0), (10, 0)])
        self.assertAlmostEqual(ids[1][0], 10)
        new_id = [tid for tid in ids if tid != 1][0]
        self.assertAlmostEqual(ids[new_id][0], 80)


class TestLineCounter(unittest.TestCase):
    def test_left_to_right_counts_in_once(self):
        counter = LineCounter(x=100, y1=0, y2=200)
        track = Track(1, (90, 100))
        counter.update({1: track})         # first sighting, no crossing yet
        track.update((110, 100))
        events = counter.update({1: track})
        self.assertEqual(counter.in_count, 1)
        self.assertEqual(counter.out_count, 0)
        self.assertEqual(events[0]["direction"], "IN")
        # keep moving right: still only one count
        track.update((130, 100))
        counter.update({1: track})
        self.assertEqual(counter.in_count, 1)
        self.assertEqual(counter.out_count, 0)

    def test_right_to_left_counts_out_once(self):
        counter = LineCounter(x=100, y1=0, y2=200)
        track = Track(7, (120, 80))
        counter.update({7: track})
        track.update((95, 80))
        counter.update({7: track})
        self.assertEqual(counter.in_count, 0)
        self.assertEqual(counter.out_count, 1)

    def test_oscillation_does_not_double_count(self):
        counter = LineCounter(x=100, y1=0, y2=200)
        track = Track(3, (90, 100))
        counter.update({3: track})
        for x in (110, 90, 110, 90, 110):
            track.update((x, 100))
            counter.update({3: track})
        self.assertEqual(counter.in_count + counter.out_count, 1)

    def test_outside_segment_does_not_count(self):
        counter = LineCounter(x=100, y1=50, y2=150)
        track = Track(5, (90, 300))        # y is below the segment
        counter.update({5: track})
        track.update((110, 300))
        counter.update({5: track})
        self.assertEqual(counter.in_count, 0)
        self.assertEqual(counter.out_count, 0)

        # entering the segment already on the right side is not a crossing
        track.update((120, 100))
        counter.update({5: track})
        self.assertEqual(counter.in_count, 0)


if __name__ == "__main__":
    unittest.main()
