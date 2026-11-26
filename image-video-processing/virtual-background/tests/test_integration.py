"""Integration test: the real Selfie Segmenter finds the person in messi5.jpg."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

ASSET = ROOT / "sample.jpg"   # drop any person photo here to enable this test

try:
    from shared.landmarker import create_segmenter, mp_image
    from background import resize_mask
    HAS_MEDIAPIPE = True
except ImportError:  # mediapipe not installed on this machine
    HAS_MEDIAPIPE = False


@unittest.skipUnless(HAS_MEDIAPIPE, "mediapipe is not available")
@unittest.skipUnless(ASSET.exists(), f"test asset missing: {ASSET}")
class SegmenterIntegrationTests(unittest.TestCase):
    def test_person_mask_covers_more_than_two_percent(self):
        frame = cv2.imread(str(ASSET))
        self.assertIsNotNone(frame)

        segmenter = create_segmenter("IMAGE")
        try:
            result = segmenter.segment(mp_image(frame))
        finally:
            segmenter.close()

        self.assertTrue(result.confidence_masks, "segmenter returned no mask")
        raw = np.squeeze(result.confidence_masks[0].numpy_view())
        mask = resize_mask(raw, frame.shape[1], frame.shape[0])
        person = float((mask > 0.5).mean())
        self.assertGreater(person, 0.02, f"only {person:.1%} of pixels were person")
        self.assertLess(person, 0.95, "mask covers almost everything")


if __name__ == "__main__":
    unittest.main()
