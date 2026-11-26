"""Unit tests for the rule-based gesture classifier.

We build a synthetic right hand with the wrist at (0.5, 0.8) and fingers
pointing up.  Moving a fingertip above its PIP joint makes it "extended";
putting it back beside the MCP makes it "folded".  No camera needed.
"""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

PROJECT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT))

import gestures

WRIST = (0.50, 0.80)
FINGER_X = {"index": 0.50, "middle": 0.54, "ring": 0.58, "pinky": 0.62}


def make_hand(extended=(), thumb=False):
    """Return 21 landmark dicts; ``extended`` is a list of finger names."""
    hand = [{"x": WRIST[0], "y": WRIST[1]} for _ in range(21)]

    # Thumb: CMC, MCP, IP, tip (indices 1..4).
    if thumb:
        thumb_points = [(0.45, 0.72), (0.40, 0.68), (0.34, 0.65), (0.28, 0.62)]
    else:
        thumb_points = [(0.45, 0.72), (0.44, 0.68), (0.46, 0.64), (0.47, 0.62)]
    for i, (x, y) in enumerate(thumb_points, start=1):
        hand[i] = {"x": x, "y": y}

    # Index..pinky: MCP, PIP, DIP, tip (5..20).
    for finger, name in enumerate(("index", "middle", "ring", "pinky")):
        x = FINGER_X[name]
        base = 5 + finger * 4
        if name in extended:
            points = [(x, 0.58), (x, 0.51), (x, 0.455), (x, 0.40)]
        else:
            points = [(x, 0.58), (x, 0.53), (x, 0.56), (x, 0.59)]
        for j, (px, py) in enumerate(points):
            hand[base + j] = {"x": px, "y": py}
    return hand


class GestureTest(unittest.TestCase):
    def check(self, fingers, expected, thumb=False):
        hand = make_hand(extended=fingers, thumb=thumb)
        name, states = gestures.classify(hand)
        self.assertEqual(name, expected, f"states={states}")
        self.assertEqual(len(states), 5)

    def test_index_only_is_write(self):
        self.check(["index"], "WRITE")

    def test_two_fingers_is_multiply(self):
        self.check(["index", "middle"], "MULTIPLY")

    def test_three_fingers_is_divide(self):
        self.check(["index", "middle", "ring"], "DIVIDE")

    def test_four_fingers_is_minus(self):
        self.check(["index", "middle", "ring", "pinky"], "MINUS")

    def test_fist_is_equals(self):
        self.check([], "EQUALS")

    def test_open_palm_is_clear(self):
        self.check(["index", "middle", "ring", "pinky"], "CLEAR", thumb=True)

    def test_thumb_only_is_plus(self):
        self.check([], "PLUS", thumb=True)

    def test_finger_state_list_matches_gesture(self):
        hand = make_hand(extended=["index", "middle"], thumb=False)
        states = gestures.finger_states(hand)
        self.assertEqual(states, [False, True, True, False, False])

    def test_missing_landmarks_is_unknown(self):
        name, states = gestures.classify(None)
        self.assertEqual(name, "UNKNOWN")
        self.assertEqual(states, [False] * 5)


if __name__ == "__main__":
    unittest.main()
