"""Pure mask + compositing helpers for BG Studio.

Everything here works on numpy arrays only (no MediaPipe, no UI) so the
pipeline can be unit-tested without a camera or a model.

The mask pipeline used by ``main.py`` is:

    confidence mask -> resize_mask -> smooth_mask (EMA) -> feather
                    -> apply_threshold -> compose(frame, mask, background)
"""

from __future__ import annotations

import cv2
import numpy as np

# Chroma-key green used by the "Green" mode (BGR).
GREEN = (64, 177, 60)

# Dark gradient presets cycled with the B key: (top BGR, bottom BGR).
GRADIENTS = {
    "slate": ((64, 54, 46), (16, 15, 20)),
    "ocean": ((98, 64, 34), (14, 20, 30)),
    "warm": ((40, 74, 116), (20, 14, 16)),
    "forest": ((58, 88, 52), (13, 19, 15)),
    "mono": ((52, 52, 52), (12, 12, 12)),
}


def clamp_threshold(value, low=0.05, high=0.95):
    """Keep the user's threshold inside a sane, non-degenerate range."""
    return float(np.clip(float(value), low, high))


def resize_mask(mask, width, height):
    """Step 1 - stretch the model mask to the frame size (bilinear)."""
    mask = np.asarray(mask, dtype=np.float32)
    if mask.ndim == 3:                      # some models return HxWx1
        mask = mask[:, :, 0]
    return cv2.resize(mask, (int(width), int(height)), interpolation=cv2.INTER_LINEAR)


def smooth_mask(prev, new, alpha=0.65):
    """Step 2 - exponential moving average to remove per-frame flicker.

    ``alpha`` weights the *new* mask (0.65 = 65% new, 35% history).
    Passing ``prev=None`` simply returns the new mask.
    """
    new = np.asarray(new, dtype=np.float32)
    if prev is None or prev.shape != new.shape:
        return new.copy()
    return (alpha * new + (1.0 - alpha) * prev).astype(np.float32)


def feather(mask, sigma=3.0):
    """Step 3 - soften the mask edge and keep every value in 0..1."""
    mask = np.clip(np.asarray(mask, dtype=np.float32), 0.0, 1.0)
    if sigma <= 0:
        return mask
    blurred = cv2.GaussianBlur(mask, (0, 0), sigmaX=sigma, sigmaY=sigma)
    return np.clip(blurred, 0.0, 1.0)


def apply_threshold(mask, threshold=0.5, softness=0.10):
    """Step 4 - move the edge with a soft threshold ramp.

    Raising the threshold shrinks the person, lowering it grows the person.
    ``softness`` keeps a small gradient instead of a hard 0/1 cut.
    """
    t = clamp_threshold(threshold)
    lo = max(0.0, t - softness)
    hi = min(1.0, t + softness)
    return np.clip((mask - lo) / max(hi - lo, 1e-6), 0.0, 1.0).astype(np.float32)


def aspect_fill(image, width, height):
    """Resize with a centre crop so the image keeps its aspect ratio."""
    ih, iw = image.shape[:2]
    scale = max(width / iw, height / ih)
    nw, nh = int(np.ceil(iw * scale)), int(np.ceil(ih * scale))
    interp = cv2.INTER_AREA if scale < 1.0 else cv2.INTER_LINEAR
    resized = cv2.resize(image, (max(nw, width), max(nh, height)), interpolation=interp)
    x = (resized.shape[1] - width) // 2
    y = (resized.shape[0] - height) // 2
    return np.ascontiguousarray(resized[y:y + height, x:x + width])


def vertical_gradient(width, height, top, bottom):
    """Cheap BGR vertical gradient, used when no background image is given."""
    top = np.asarray(top, dtype=np.float32)
    bottom = np.asarray(bottom, dtype=np.float32)
    ramp = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None, None]
    row = top[None, None, :] * (1.0 - ramp) + bottom[None, None, :] * ramp
    return np.repeat(row, width, axis=1).astype(np.uint8)


def make_background(kind, frame_shape, image=None):
    """Build a full-frame background.

    ``kind`` is "green", "mono", "image" or one of ``GRADIENTS``.  For
    "image", ``image`` is aspect-filled; a missing image falls back to the
    slate gradient so the app never crashes on a bad --bg path.
    """
    h, w = int(frame_shape[0]), int(frame_shape[1])
    if kind == "green":
        canvas = np.empty((h, w, 3), dtype=np.uint8)
        canvas[:] = GREEN
        return canvas
    if kind == "image":
        if image is not None:
            return aspect_fill(image, w, h)
        kind = "slate"
    top, bottom = GRADIENTS.get(kind, GRADIENTS["slate"])
    return vertical_gradient(w, h, top, bottom)


def compose(frame, mask, background):
    """Alpha composite: ``out = fg*mask + bg*(1-mask)`` in float32.

    ``mask`` may be HxW or HxWx1; it is broadcast over the three BGR channels.
    """
    fg = frame.astype(np.float32)
    bg = background.astype(np.float32)
    m = np.asarray(mask, dtype=np.float32)
    if m.ndim == 2:
        m = m[:, :, None]
    out = fg * m + bg * (1.0 - m)
    return np.clip(out, 0.0, 255.0).astype(np.uint8)
