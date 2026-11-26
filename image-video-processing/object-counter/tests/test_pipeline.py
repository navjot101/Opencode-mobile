"""End-to-end test with a synthetic video: 5 squares walk across the line."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pipeline import Pipeline

WIDTH, HEIGHT = 640, 360
LINE_X = 0.55
ROWS = (60, 120, 180, 240, 300)     # five lanes, squares are 40x40
WARMUP = 8                          # let MOG2 learn an empty background first


def make_frame(index):
    frame = np.full((HEIGHT, WIDTH, 3), 110, np.uint8)
    if index < WARMUP:
        return frame
    shift = (index - WARMUP) * 8    # 8 px per frame, left -> right
    for row in ROWS:
        cx = 20 + shift
        cv2.rectangle(frame, (cx - 20, row - 20), (cx + 20, row + 20),
                      (245, 245, 245), -1)
    return frame


class TestPipeline(unittest.TestCase):
    def test_squares_cross_and_are_counted(self):
        pipeline = Pipeline(WIDTH, HEIGHT, line_x=LINE_X)
        last = None
        for index in range(60):
            frame = make_frame(index)
            out, stats = pipeline.process(frame)
            last = out

            # output frame keeps the input geometry and BGR uint8 format
            self.assertEqual(out.shape, (HEIGHT, WIDTH, 3))
            self.assertEqual(out.dtype, np.uint8)

        counted = pipeline.counter.in_count
        print(f"\nsynthetic video: IN={counted} OUT={pipeline.counter.out_count}")
        self.assertGreaterEqual(counted, 1, "pipeline should count crossing squares")
        self.assertGreaterEqual(counted, 4, "ideally all five squares are counted")
        self.assertLessEqual(pipeline.counter.out_count, 1)

    def test_heatmap_overlay_and_reset(self):
        pipeline = Pipeline(WIDTH, HEIGHT)
        for index in range(20):
            pipeline.process(make_frame(index))
        out = pipeline.overlay_heatmap(make_frame(20).copy())
        self.assertEqual(out.shape, (HEIGHT, WIDTH, 3))
        self.assertEqual(out.dtype, np.uint8)
        pipeline.reset()
        self.assertEqual(pipeline.counter.in_count, 0)
        self.assertLess(float(pipeline.heat.max()), 1e-6)


if __name__ == "__main__":
    unittest.main()
