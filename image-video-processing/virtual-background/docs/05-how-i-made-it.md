# 05 — How I made it

The order I actually built it, written so I can explain it in a viva.

## 1. The idea

Everyone uses video calls, and virtual backgrounds are the most visible image
processing feature in daily life. I wanted to build the real thing instead of
using Zoom's built-in one: segment the person, then composite a new background.

## 2. First test: can I separate a person from the background?

MediaPipe's **Selfie Segmenter** takes one RGB frame and returns a mask: a
number between 0 and 1 for every pixel (1 = person, 0 = background). The model
works at **256×256**, so my first step was to resize the mask to the camera frame.

At this point the mask was already surprisingly good. The problems came next.

## 3. Problem: the mask flickers

Each frame is segmented independently, so the edge jumps by a pixel or two every
frame. I added an **EMA** (exponential moving average):

```
mask_t = alpha * new_mask + (1 - alpha) * old_mask        alpha = 0.65
```

This trades a tiny bit of lag for a much calmer edge.

## 4. Problem: hard, jagged edges

A 0/1 mask gives a paper-cut look. I blurred the mask with a Gaussian and used a
**soft threshold** so the edge becomes a small gradient instead of a step. The
`[` and `]` keys move the threshold so the user can make the cut-out bigger or
smaller.

## 5. Compositing

The formula is one line:

```
out = foreground * mask + background * (1 - mask)
```

I do it in `float32` and only convert back to `uint8` at the end; doing it in
8-bit would create visible bands. `background.compose()` is a pure function, so
it can be tested with a fake mask and no camera.

## 6. Four modes

I reused the same mask for four looks:
1. **Blur** — blur the original frame, keep the person sharp.
2. **Image** — a photo or a generated gradient behind the person.
3. **Green** — a flat chroma-key colour.
4. **Mono** — grayscale person on a dark grey background.

The background image is resized with an **aspect-fill crop**, not a stretch, so
faces and buildings keep their shape.

## 7. The HUD

The first version was just the composited frame. I added:
- a top bar with FPS,
- mode pills that highlight the active mode,
- a live **MASK** thumbnail (so you can see what the model sees),
- coverage %, the edge threshold and the background name,
- key hints and a toast.

I tested the layout at 768×576 as well as 720p; at small sizes the pills wrap
into a 2×2 block and the stats move under the mask panel so the face stays clear.

## 8. Testing

The important choice was to keep the maths in `background.py` with no camera
code. That allowed 13 unit tests:
- all-zero mask → exactly the background,
- all-one mask → exactly the foreground,
- half mask → both,
- feather values stay in 0..1,
- aspect-fill output has the exact frame shape.

There is also one integration test that runs the real segmenter on `sample.jpg`
and checks that the person covers more than 2% of the image. On the sample it is
about **21.7%**.

## 9. Problems I hit and how I fixed them

| Problem | Fix |
|---------|-----|
| Mask was 256×256, frame was 720p | resized the mask to the frame |
| Edge flickered | temporal EMA |
| Jagged cut-out | Gaussian feather + soft threshold |
| Colour banding | float32 compositing |
| Stretched background photo | aspect-fill crop |
| Stats covered the face on small frames | responsive layout |
| Model sees one "person" mask | documented as a limitation |
| No camera on the build machine | `--source` accepts photos/videos, `--headless` |

## 10. What I would add next

- a proper green-screen **despill** (remove green reflections from hair),
- background blur strength slider,
- multiple background images and arrow-key switching,
- a portrait mode using the same mask,
- temporal median instead of EMA for even calmer edges.

## 11. What I learned

- A segmentation model is only half the project; smoothing and compositing
  decide how good it looks.
- Small pure functions (`compose`, `aspect_fill`) are easy to test and explain.
- The mask preview is not decoration — it helps debug the model instantly.
