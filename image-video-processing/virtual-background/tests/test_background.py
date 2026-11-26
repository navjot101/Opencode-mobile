"""Unit tests for the pure compositing helpers (no model needed)."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from background import (GREEN, apply_threshold, aspect_fill, clamp_threshold,  # noqa: E402
                        compose, feather, make_background, resize_mask, smooth_mask)


class ComposeTests(unittest.TestCase):
    def setUp(self):
        self.frame = np.full((40, 60, 3), 200, dtype=np.uint8)
        self.bg = np.full((40, 60, 3), 40, dtype=np.uint8)

    def test_zero_mask_returns_background(self):
        out = compose(self.frame, np.zeros((40, 60), np.float32), self.bg)
        self.assertTrue(np.array_equal(out, self.bg))

    def test_one_mask_returns_foreground(self):
        out = compose(self.frame, np.ones((40, 60), np.float32), self.bg)
        self.assertLessEqual(int(np.abs(out.astype(int) - self.frame.astype(int)).max()), 2)

    def test_half_mask_mixes_both(self):
        out = compose(self.frame, np.full((40, 60), 0.5, np.float32), self.bg)
        self.assertGreater(int(out.min()), 40)
        self.assertLess(int(out.max()), 200)
        self.assertAlmostEqual(float(out.mean()), 120.0, delta=2.0)


class MaskTests(unittest.TestCase):
    def test_resize_mask_shape(self):
        out = resize_mask(np.zeros((256, 256), np.float32), 768, 576)
        self.assertEqual(out.shape, (576, 768))
        self.assertEqual(out.dtype, np.float32)

    def test_smooth_mask_math(self):
        prev = np.zeros((4, 4), np.float32)
        new = np.ones((4, 4), np.float32)
        out = smooth_mask(prev, new, alpha=0.5)
        self.assertTrue(np.allclose(out, 0.5))

    def test_smooth_mask_first_frame_is_copy(self):
        new = np.full((4, 4), 0.3, np.float32)
        self.assertTrue(np.array_equal(smooth_mask(None, new, 0.65), new))

    def test_feather_stays_in_range_and_blurs_edge(self):
        mask = np.zeros((40, 40), np.float32)
        mask[:, 20:] = 1.0
        out = feather(mask, sigma=3.0)
        self.assertGreaterEqual(float(out.min()), 0.0)
        self.assertLessEqual(float(out.max()), 1.0)
        # A pixel exactly on the hard edge is now partially foreground.
        self.assertTrue(0.05 < out[20, 20] < 0.95)

    def test_apply_threshold_range_and_shrink(self):
        mask = np.full((10, 10), 0.5, np.float32)
        out = apply_threshold(mask, 0.5)
        self.assertGreaterEqual(float(out.min()), 0.0)
        self.assertLessEqual(float(out.max()), 1.0)
        # Raising the threshold must not grow the mask.
        shrunk = apply_threshold(np.full((10, 10), 0.6, np.float32), 0.7)
        grown = apply_threshold(np.full((10, 10), 0.6, np.float32), 0.4)
        self.assertLess(float(shrunk.mean()), float(grown.mean()))

    def test_threshold_clamping(self):
        self.assertEqual(clamp_threshold(-2.0), 0.05)
        self.assertEqual(clamp_threshold(9.0), 0.95)
        self.assertEqual(clamp_threshold(0.42), 0.42)


class BackgroundTests(unittest.TestCase):
    def test_aspect_fill_exact_shape(self):
        image = np.zeros((100, 300, 3), np.uint8)   # wide photo
        out = aspect_fill(image, 240, 320)          # portrait frame
        self.assertEqual(out.shape, (320, 240, 3))

    def test_make_background_image_uses_aspect_fill(self):
        image = np.zeros((300, 100, 3), np.uint8)   # tall photo
        out = make_background("image", (120, 200, 3), image)
        self.assertEqual(out.shape, (120, 200, 3))

    def test_make_background_green_and_fallback(self):
        out = make_background("green", (50, 70, 3))
        self.assertTrue(np.array_equal(out[0, 0], np.array(GREEN, np.uint8)))
        # Missing image must fall back to a gradient, not crash.
        out = make_background("image", (50, 70, 3), image=None)
        self.assertEqual(out.shape, (50, 70, 3))

    def test_aspect_fill_crops_not_stretches(self):
        # Two left/right stripes: crop keeps them as vertical stripes.
        image = np.zeros((100, 200, 3), np.uint8)
        image[:, :100] = (255, 0, 0)
        out = aspect_fill(image, 100, 100)
        self.assertGreater(int(out[:, 0, 0].mean()), int(out[:, -1, 0].mean()))


if __name__ == "__main__":
    unittest.main()
