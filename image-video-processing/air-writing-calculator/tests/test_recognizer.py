"""Unit tests for the $1 digit recogniser."""

from __future__ import annotations

import math
import random
import sys
import unittest
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT))

import recognizer
from shared.geometry import resample


def centroid(points):
    n = len(points)
    return (sum(p[0] for p in points) / n, sum(p[1] for p in points) / n)


def rotate(points, degrees):
    cx, cy = centroid(points)
    a = math.radians(degrees)
    c, s = math.cos(a), math.sin(a)
    return [((x - cx) * c - (y - cy) * s + cx,
             (x - cx) * s + (y - cy) * c + cy) for x, y in points]


def scale(points, factor):
    cx, cy = centroid(points)
    return [((x - cx) * factor + cx, (y - cy) * factor + cy)
            for x, y in points]


def jitter(points, amount, seed):
    rng = random.Random(seed)
    return [(x + rng.uniform(-amount, amount),
             y + rng.uniform(-amount, amount)) for x, y in points]


class RecognizerTest(unittest.TestCase):
    def test_identical_template_scores_one(self):
        for label in "0123456789":
            for variant in range(len(recognizer._RAW_TEMPLATES[label])):
                points = recognizer.template_points(label, variant)
                got, score, top3 = recognizer.recognize(points)
                self.assertEqual(got, label)
                self.assertAlmostEqual(score, 1.0, places=3)
                self.assertEqual(top3[0][0], label)

    def test_digit_accuracy_under_noise_scale_rotation(self):
        """Every digit must survive its own distortions 80 % of the time."""
        for label in "0123456789":
            hits = total = 0
            for variant in range(len(recognizer._RAW_TEMPLATES[label])):
                base = recognizer.template_points(label, variant)
                for i, (factor, angle) in enumerate(
                        [(0.7, -30), (0.7, 30), (1.4, -30), (1.4, 30),
                         (0.7, 0), (1.4, 0), (1.0, -30), (1.0, 30)]):
                    points = jitter(base, 0.01, seed=variant * 100 + i)
                    points = scale(points, factor)
                    points = rotate(points, angle)
                    points = resample(points, 64)

                    got, score, _ = recognizer.recognize(points)
                    total += 1
                    if got == label:
                        hits += 1
            accuracy = hits / total
            self.assertGreaterEqual(
                accuracy, 0.8,
                f"digit {label}: only {hits}/{total} ({accuracy:.0%})")

    def test_top3_is_sorted_and_has_three_entries(self):
        _, _, top3 = recognizer.recognize(recognizer.template_points("8"))
        self.assertEqual(len(top3), 3)
        scores = [score for _, score in top3]
        self.assertEqual(scores, sorted(scores, reverse=True))

    def test_garbage_scores_low(self):
        for seed in range(10):
            rng = random.Random(seed)
            points = [(rng.random(), rng.random()) for _ in range(64)]
            label, score, top3 = recognizer.recognize(points)
            self.assertLess(score, 0.55,
                            f"random points matched {label} with {score:.2f}")
            self.assertEqual(top3[0][0], label)

    def test_short_input_is_rejected(self):
        self.assertEqual(recognizer.recognize([]), ("?", 0.0, []))
        self.assertEqual(recognizer.recognize([(0.5, 0.5)]), ("?", 0.0, []))


if __name__ == "__main__":
    unittest.main()
