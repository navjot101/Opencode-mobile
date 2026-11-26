"""A small, student-friendly implementation of the **$1 Unistroke
Recognizer** (Wobbrock, Wilson & Li, 2007) for the digits 0-9.

Why $1?
-------
A digit written in the air is just an ordered list of (x, y) points.  The
same "7" can be big, small, shifted or tilted, so comparing raw points
would fail.  $1 fixes that in five cheap steps:

1. **Resample** the stroke to ``N = 64`` equally spaced points, so drawing
   speed and the number of captured frames do not matter.
2. **Rotate to the indicative angle**: the angle from the first point to
   the centroid is made zero.  This removes most of the tilt.
3. **Scale** the bounding box so its largest side is 1.0.
4. **Translate** the centroid to the origin.
5. **Golden-section search** over rotations in +/-45 degrees around the
   indicative angle, then score the best alignment::

       score = 1 - average_point_distance / half_diagonal

   ``half_diagonal`` is half the diagonal of the stroke's bounding box,
   so a perfect match scores 1.0 and a completely different shape scores
   close to 0.

Templates are prepared once at import time.  Recognition compares the
candidate against every template, which is ``O(N * T)`` distance work per
rotation, with ``N = 64`` and ``T = 13`` templates -- far below a
millisecond in practice.  The algorithm is invariant to translation,
scale and (thanks to steps 2 + 5) rotation.

The raw templates below are drawn in a 0..1 box (y grows downwards, like
OpenCV).  Round digits (0, 2, 3, 5, 6, 8, 9) are generated from arcs,
which keeps the file short and makes the shapes clean.
"""

from __future__ import annotations

import math

from shared.geometry import resample

N = 64                      # points used for every stroke / template
SIZE = 1.0                  # size of the largest bounding-box side
ROTATION_RANGE = math.radians(45.0)
PHI = (math.sqrt(5.0) - 1.0) / 2.0   # golden ratio conjugate


# ------------------------------------------------------------------ helpers
def _arc(cx, cy, rx, ry, a0, a1, n=16):
    """Points along an ellipse from ``a0`` to ``a1`` degrees (y down)."""
    pts = []
    for i in range(n):
        a = math.radians(a0 + (a1 - a0) * i / (n - 1))
        pts.append((cx + rx * math.cos(a), cy + ry * math.sin(a)))
    return pts


def _centroid(points):
    n = len(points)
    return (sum(p[0] for p in points) / n, sum(p[1] for p in points) / n)


def _rotate(points, theta):
    """Rotate around the centroid (so the centroid stays put)."""
    cx, cy = _centroid(points)
    cos_t, sin_t = math.cos(theta), math.sin(theta)
    return [
        ((x - cx) * cos_t - (y - cy) * sin_t + cx,
         (x - cx) * sin_t + (y - cy) * cos_t + cy)
        for x, y in points
    ]


def _indicative_angle(points):
    cx, cy = _centroid(points)
    return math.atan2(cy - points[0][1], cx - points[0][0])


def _scale(points):
    """Scale so the bounding box's longest side is ``SIZE`` and centre it."""
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    side = max(max(xs) - min(xs), max(ys) - min(ys), 1e-9)
    factor = SIZE / side
    cx, cy = _centroid(points)
    return [((x - cx) * factor, (y - cy) * factor) for x, y in points]


def prepare(points):
    """Run the $1 pre-processing pipeline and return 64 normalised points."""
    pts = [(float(p[0]), float(p[1])) for p in points]
    pts = resample(pts, N)
    pts = _rotate(pts, -_indicative_angle(pts))
    return _scale(pts)


def _path_distance(a, b):
    """Average point-to-point distance between two equal-length paths."""
    total = 0.0
    for (ax, ay), (bx, by) in zip(a, b):
        total += math.hypot(ax - bx, ay - by)
    return total / len(a)


def _distance_at(points, template, theta):
    return _path_distance(_rotate(points, theta), template)


def _best_angle(points, template):
    """Golden-section search for the best rotation in +/-45 degrees.

    Golden-section search shrinks a bracket around the minimum of a
    unimodal function.  The distance-to-template is well behaved over this
    small range, so ~16 iterations already find the minimum; we simply
    keep the best evaluated angle instead of relying on a closed form.
    """
    lo, hi = -ROTATION_RANGE, ROTATION_RANGE
    c = hi - PHI * (hi - lo)
    d = lo + PHI * (hi - lo)
    fc, fd = _distance_at(points, template, c), _distance_at(points, template, d)

    for _ in range(16):
        if fc < fd:
            hi, d, fd = d, c, fc
            c = hi - PHI * (hi - lo)
            fc = _distance_at(points, template, c)
        else:
            lo, c, fc = c, d, fd
            d = lo + PHI * (hi - lo)
            fd = _distance_at(points, template, d)
        if hi - lo < 1e-4:
            break

    best_theta, best_dist = (c, fc) if fc < fd else (d, fd)
    # Always also test 0 degrees: identical strokes must score exactly 1.0.
    zero_dist = _distance_at(points, template, 0.0)
    if zero_dist < best_dist:
        return 0.0, zero_dist
    return best_theta, best_dist


def _score(distance, points):
    xs = [p[0] for p in points]
    ys = [p[1] for p in points]
    half_diagonal = 0.5 * math.hypot(max(xs) - min(xs), max(ys) - min(ys))
    return max(0.0, 1.0 - distance / max(half_diagonal, 1e-9))


# ------------------------------------------------------------------ templates
# Each digit has one or more single-stroke variants.  Extra variants for
# 1, 4 and 7 capture the common ways people write those digits.
_RAW_TEMPLATES = {
    "0": [
        _arc(0.50, 0.50, 0.30, 0.42, -90, -450),
    ],
    "1": [
        [(0.34, 0.16), (0.52, 0.06), (0.52, 0.92)],
        [(0.42, 0.10), (0.52, 0.05), (0.52, 0.92)],
    ],
    "2": [
        _arc(0.50, 0.36, 0.28, 0.26, 180, 360)
        + [(0.22, 0.86), (0.82, 0.86)],
    ],
    "3": [
        _arc(0.50, 0.30, 0.26, 0.22, 200, 430)
        + _arc(0.50, 0.68, 0.28, 0.22, -70, 170),
    ],
    "4": [
        [(0.64, 0.06), (0.18, 0.62), (0.86, 0.62),
         (0.64, 0.62), (0.64, 0.94)],
        [(0.55, 0.05), (0.22, 0.60), (0.84, 0.60),
         (0.55, 0.60), (0.55, 0.94)],
    ],
    "5": [
        [(0.82, 0.10), (0.30, 0.10), (0.28, 0.44)]
        + _arc(0.54, 0.66, 0.28, 0.24, 175, -40),
    ],
    "6": [
        [(0.68, 0.08), (0.42, 0.16), (0.28, 0.38)]
        + _arc(0.50, 0.68, 0.25, 0.24, 180, 540),
    ],
    "7": [
        [(0.16, 0.12), (0.84, 0.12), (0.45, 0.92)],
        [(0.14, 0.15), (0.80, 0.15), (0.58, 0.52), (0.42, 0.90)],
    ],
    "8": [
        _arc(0.50, 0.28, 0.22, 0.22, 90, -270)
        + _arc(0.50, 0.72, 0.26, 0.24, -90, 270),
    ],
    "9": [
        _arc(0.50, 0.34, 0.25, 0.26, 0, 360)
        + [(0.75, 0.40), (0.70, 0.92)],
    ],
}

# ``TEMPLATES`` is the prepared version used by recognize(): (label, points).
TEMPLATES = [
    (label, prepare(points))
    for label, variants in _RAW_TEMPLATES.items()
    for points in variants
]


def template_points(label, variant=0):
    """Return the raw (0..1) points of a template -- handy for tests/demo."""
    return list(_RAW_TEMPLATES[label][variant])


# ------------------------------------------------------------------ recogniser
def recognize(points):
    """Recognise a single stroke.

    Returns ``(label, score, top3)`` where ``top3`` is a list of at most
    three ``(label, score)`` pairs sorted best first.  Low scores are not
    hidden: the caller decides whether to trust them (SkyCalc shows ``?``
    below ``--min-score``, 0.55 by default).
    """
    if points is None or len(points) < 2:
        return "?", 0.0, []

    candidate = prepare(points)
    best_per_label = {}
    for label, template in TEMPLATES:
        _, distance = _best_angle(candidate, template)
        score = _score(distance, candidate)
        if score > best_per_label.get(label, -1.0):
            best_per_label[label] = score

    ranked = sorted(best_per_label.items(), key=lambda item: item[1], reverse=True)
    top3 = [(label, round(score, 4)) for label, score in ranked[:3]]
    label, score = ranked[0]
    return label, round(score, 4), top3
