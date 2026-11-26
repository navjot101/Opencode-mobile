# 06 — Lab evaluation notes

Keep this open during the lab exam.

## Aim

To separate a person from the background in real time with a segmentation
model and replace the background using alpha compositing.

## Requirements

- Python 3.10–3.12, OpenCV, MediaPipe, NumPy
- Webcam, or the included `sample.jpg`
- The whole folder — the model is inside `models/`

## Before the examiner (2 minutes)

```bash
cd virtual-background
bash setup.sh
source .venv/bin/activate
python -m unittest discover -s tests -v      # Ran 14 tests ... OK
```

Open `python main.py` and check that your upper body is selected. Keep
`python main.py --source sample.jpg` ready if the camera is busy.

---

## Demo procedure (4 minutes)

1. **Mode 1 (Blur).** Move your head. Say: *"The mask decides per pixel whether
   it is person or background; the background is blurred, the person is not."*
2. **Mode 2 (Image).** Press `B` twice to change the gradient. Show that the
   background does not stretch (aspect-fill).
3. **Mode 3 (Green).** Say: *"This is the same mask; only the background colour
   changed. A video editor could chroma-key this."*
4. **Mode 4 (Mono).** Show the grayscale person.
5. Press `[` and `]` while in Blur/Green: the edge around your hair moves.
6. Press `S`: a snapshot is saved in `snapshots/`.
7. Point at the **MASK** thumbnail and the coverage % — explain that the model
   outputs a probability mask, not a hard cut.

### Expected observations

| Action | Expected |
|--------|----------|
| Mode 1 | background blurred, person sharp |
| Mode 2 / `B` | background changes smoothly, no stretching |
| Mode 3 | pure green behind the person |
| Mode 4 | person grey, background dark grey |
| `[` / `]` | person shrinks / grows slightly |
| `S` | `snapshots/bg_<date>_<time>.png` created |
| Sample photo | "21.7% person" coverage, mask shows the body |

---

## Viva questions and short answers

1. **What does the segmenter output?**
   A probability mask (0..1) for "person" at 256×256, which I resize to the
   frame.
2. **What is alpha compositing?**
   `out = fg·m + bg·(1−m)` per pixel; `m` is the person probability.
3. **Why float32?**
   The multiplication creates fractional values; rounding each step in 8-bit
   causes banding and dark edges.
4. **Why the EMA?**
   Independent masks flicker frame to frame. The EMA keeps 65% of the new mask
   and 35% of the old one, trading a little lag for stability.
5. **Why feather the mask?**
   A hard 0/1 edge looks like a paper cut; a Gaussian creates a soft gradient.
6. **What do `[` and `]` change?**
   The soft threshold's centre; higher threshold shrinks the person, lower
   grows it.
7. **How is the background image fitted?**
   Scale by `max(width/iw, height/ih)` then centre-crop — aspect-fill, so no
   stretching.
8. **What are the modes?**
   Blur, Image, Green, Mono — all reuse the same mask.
9. **What are the limitations?**
   One person per mask, hair/soft edges, fast motion, strong backlight; the
   selfie model is biased toward close-up faces.
10. **Why does the sample show only 21% coverage?**
    The person occupies part of the frame; coverage is the mask average, not a
    quality score.
11. **How did you test without a camera?**
    Unit tests for the maths plus `--source` on a photo/video and `--headless`.
12. **What is the difference between segmentation and detection?**
    Detection gives boxes; segmentation gives a class/probability **per pixel**.

---

## Marks checklist

- [ ] App runs and the person is separated cleanly.
- [ ] All four modes demonstrated.
- [ ] Edge adjustment and snapshot shown.
- [ ] Alpha formula written/explained.
- [ ] EMA + feathering explained.
- [ ] Mask preview and coverage pointed out.
- [ ] Tests shown passing.
- [ ] Limitations and improvements stated.

## If something goes wrong

| Problem | Quick fix |
|---------|-----------|
| Camera black | Close other apps, `--source 1` |
| Person not selected | More light in front, plain background, come closer |
| Edge noisy | Press `[`/`]`, reduce movement |
| Low FPS | `--width 640 --height 480` |
| Camera fails | `python main.py --source sample.jpg` |

## One-line summary

*"A selfie-segmentation model gives a per-pixel person mask; I smooth it over
time with an EMA, feather it, and alpha-composite the person over a new
background in float32."*
