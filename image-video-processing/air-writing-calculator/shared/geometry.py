"""Small shared building blocks: angles, smoothing and helpers."""

from __future__ import annotations

import math
from typing import Iterable, Sequence

Point = Sequence[float]


def angle_deg(a: Point, b: Point, c: Point) -> float:
    """Angle at vertex ``b`` formed by the segments b->a and b->c, in degrees.

    This is the only "math" used by the fitness coach.  It returns 0..180
    and is independent of how far away the joints are.
    """
    ang = math.degrees(
        math.atan2(c[1] - b[1], c[0] - b[0])
        - math.atan2(a[1] - b[1], a[0] - b[0])
    )
    ang = abs(ang)
    return 360.0 - ang if ang > 180.0 else ang


def distance(a: Point, b: Point) -> float:
    return math.hypot(a[0] - b[0], a[1] - b[1])


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))


def clamp01(value: float) -> float:
    return clamp(value, 0.0, 1.0)


class EMA:
    """Exponential moving average, used to remove jitter from landmarks.

    ``alpha`` close to 1 follows the raw value, close to 0 is very smooth.
    """

    def __init__(self, alpha: float = 0.4):
        self.alpha = alpha
        self.value: float | None = None

    def update(self, sample: float) -> float:
        if self.value is None:
            self.value = sample
        else:
            self.value = self.alpha * sample + (1.0 - self.alpha) * self.value
        return self.value

    def reset(self) -> None:
        self.value = None


class PointSmoother:
    """EMA for (x, y) pixel points."""

    def __init__(self, alpha: float = 0.5):
        self.alpha = alpha
        self.point: tuple[float, float] | None = None

    def update(self, point: Iterable[float]) -> tuple[float, float]:
        x, y = float(point[0]), float(point[1])
        if self.point is None:
            self.point = (x, y)
        else:
            px, py = self.point
            self.point = (
                self.alpha * x + (1.0 - self.alpha) * px,
                self.alpha * y + (1.0 - self.alpha) * py,
            )
        return self.point


def rdp(points: list[tuple[float, float]], epsilon: float) -> list[tuple[float, float]]:
    """Ramer-Douglas-Peucker path simplification.

    A drawn stroke can contain hundreds of points; 20-30 are enough for both
    recognition and drawing, and it makes the recogniser faster.
    """
    if len(points) < 3:
        return list(points)

    start, end = points[0], points[-1]
    dx, dy = end[0] - start[0], end[1] - start[1]
    norm = math.hypot(dx, dy) or 1e-9

    farthest, max_dist = -1, -1.0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        dist = abs(dy * px - dx * py + end[0] * start[1] - end[1] * start[0]) / norm
        if dist > max_dist:
            farthest, max_dist = i, dist

    if max_dist > epsilon:
        left = rdp(points[: farthest + 1], epsilon)
        right = rdp(points[farthest:], epsilon)
        return left[:-1] + right
    return [start, end]


def resample(points: list[tuple[float, float]], n: int) -> list[tuple[float, float]]:
    """Resample a path to exactly ``n`` evenly spaced points (used by $1)."""
    if len(points) < 2:
        return list(points) * n

    total = sum(distance(points[i], points[i - 1]) for i in range(1, len(points)))
    if total <= 0:
        return [tuple(points[0])] * n

    step = total / (n - 1)
    out = [tuple(points[0])]
    accumulated = 0.0
    i = 1
    while i < len(points):
        d = distance(points[i], points[i - 1])
        if accumulated + d >= step:
            t = (step - accumulated) / d if d else 0.0
            new = (
                points[i - 1][0] + t * (points[i][0] - points[i - 1][0]),
                points[i - 1][1] + t * (points[i][1] - points[i - 1][1]),
            )
            out.append(new)
            points = list(points)
            points.insert(i, new)
            accumulated = 0.0
        else:
            accumulated += d
        i += 1
        if len(out) == n:
            break

    while len(out) < n:
        out.append(out[-1])
    return out[:n]
