"""Rule-based hand-gesture recognition for SkyCalc.

MediaPipe gives us 21 landmarks per hand.  We only need to know which
fingers are *extended* and then look the pattern up in a small table --
there is no machine learning here, just distances.

Landmark indices (MediaPipe hand model)
---------------------------------------
    0 wrist
    1..4   thumb   (4 = tip)
    5..8   index   (8 = tip)
    9..12  middle  (12 = tip)
    13..16 ring    (16 = tip)
    17..20 pinky   (20 = tip)

Finger-extension rule
---------------------
For the four long fingers we compare the distance from the wrist to the
fingertip with the distance from the wrist to the PIP joint (the knuckle in
the middle of the finger).  A straight finger has its tip clearly farther
away, so::

    extended = dist(wrist, tip) > 1.10 * dist(wrist, pip)

The thumb is different: it sticks out sideways instead of up.  When the
thumb folds it curls towards the index MCP, so the tip-to-index-MCP
distance is a good "openness" measure.  We normalise that distance by the
palm width (thumb MCP -> index MCP) and, as a second opinion, by the
thumb's reach from the wrist::

    extended = tip_to_index_mcp > 1.10 * thumb_mcp_to_index_mcp
               or tip_to_index_mcp > 0.50 * tip_to_wrist

Everything is scale invariant because we only use ratios of distances.
``classify()`` accepts MediaPipe landmark objects (``.x`` / ``.y``), plain
dicts (``{"x": ..., "y": ...}``) or ``(x, y)`` pairs, which keeps the unit
tests camera-free.
"""

from __future__ import annotations

import math

WRIST = 0
THUMB_MCP, THUMB_IP, THUMB_TIP = 2, 3, 4
INDEX_MCP, INDEX_PIP, INDEX_TIP = 5, 6, 8
MIDDLE_MCP, MIDDLE_PIP, MIDDLE_TIP = 9, 10, 12
RING_MCP, RING_PIP, RING_TIP = 13, 14, 16
PINKY_MCP, PINKY_PIP, PINKY_TIP = 17, 18, 20

#: Margin that protects against landmark jitter: a finger must be at least
#: 10 % farther away than the folded reference to count as extended.
MARGIN = 1.10

#: Gesture names -> operator they insert (or action they trigger).
GESTURES = {
    "WRITE": None,
    "PLUS": "+",
    "MULTIPLY": "*",
    "DIVIDE": "/",
    "MINUS": "-",
    "EQUALS": "=",
    "CLEAR": "C",
    "UNKNOWN": None,
}

#: Pretty symbol for the HUD.
SYMBOLS = {
    "WRITE": "write",
    "PLUS": "+",
    "MULTIPLY": "\u00d7",
    "DIVIDE": "\u00f7",
    "MINUS": "\u2212",
    "EQUALS": "=",
    "CLEAR": "clear",
    "UNKNOWN": "?",
}

#: Gestures that do something after being held for HOLD_SECONDS.
ACTIONS = {"PLUS", "MULTIPLY", "DIVIDE", "MINUS", "EQUALS", "CLEAR"}
HOLD_SECONDS = 0.8


def _xy(landmark):
    """Return ``(x, y)`` from any supported landmark representation."""
    if hasattr(landmark, "x"):
        return float(landmark.x), float(landmark.y)
    if isinstance(landmark, dict):
        return float(landmark["x"]), float(landmark["y"])
    return float(landmark[0]), float(landmark[1])


def _dist(a, b):
    return math.hypot(a[0] - b[0], a[1] - b[1])


def finger_states(landmarks):
    """Return ``[thumb, index, middle, ring, pinky]`` booleans."""
    p = [_xy(lm) for lm in landmarks]
    wrist = p[WRIST]

    # --- four long fingers: tip farther from the wrist than the PIP? -------
    long_fingers = []
    for tip, pip in (
        (INDEX_TIP, INDEX_PIP),
        (MIDDLE_TIP, MIDDLE_PIP),
        (RING_TIP, RING_PIP),
        (PINKY_TIP, PINKY_PIP),
    ):
        extended = _dist(wrist, p[tip]) > MARGIN * _dist(wrist, p[pip])
        long_fingers.append(extended)

    # --- thumb: how far did the tip move away from the index knuckle? ------
    tip = p[THUMB_TIP]
    index_mcp = p[INDEX_MCP]
    tip_to_index = _dist(tip, index_mcp)
    palm_width = _dist(p[THUMB_MCP], index_mcp) or 1e-6
    tip_to_wrist = _dist(tip, wrist)
    thumb = (tip_to_index > MARGIN * palm_width
             or tip_to_index > 0.50 * tip_to_wrist)

    return [thumb] + long_fingers


def classify(landmarks):
    """Map 21 landmarks to ``(gesture_name, [thumb..pinky])``.

    The thumb is ignored for the 1/2/3/4-finger operator gestures, because
    while writing the thumb often drifts a little; it only matters for
    CLEAR (open palm) and PLUS (thumb alone).
    """
    if landmarks is None or len(landmarks) < 21:
        return "UNKNOWN", [False] * 5

    thumb, index, middle, ring, pinky = finger_states(landmarks)
    count = index + middle + ring + pinky

    if thumb and index and middle and ring and pinky:
        name = "CLEAR"          # open palm
    elif thumb and count == 0:
        name = "PLUS"           # thumbs up / thumb only
    elif count == 0:
        name = "EQUALS"         # fist
    elif index and count == 1:
        name = "WRITE"          # index only
    elif index and middle and count == 2:
        name = "MULTIPLY"       # two fingers
    elif index and middle and ring and count == 3:
        name = "DIVIDE"         # three fingers
    elif index and middle and ring and pinky:
        name = "MINUS"          # four fingers
    else:
        name = "UNKNOWN"

    return name, [thumb, index, middle, ring, pinky]
