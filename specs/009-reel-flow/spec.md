# 009 — The reel's flow: height first, analysis you can watch

Status: draft (20 Dec 2026). To build after Valeria's deadlift clips (22 Dec).

## What the reference reel really does (re-watched frame by frame)

- It is **not real-time** either. Its own web tool (0:55 in the reel) is a
  form: "2 Your height" (cm or ft/in), "3 Your video" with an accuracy choice
  ("Best: every frame, 30 a second" or "Faster"), and a "Grade my reps"
  button, with "Runs entirely in your browser. Your video never leaves your
  device." Same architecture as ours.
- What makes it feel live is **what you see while it processes**: each frame
  appears with the points drawn on it, a counter ("33 points", "421 of 1,235
  frames"), the height-to-pixels maths ("5 ft 9 in → 1,070 px → 0.164 cm per
  pixel"), and the chart and rep table filling in rep by rep.
- The result is a **rendered video** with the trainer panel, which is what
  gets posted.

## Scope

1. **Steps before the video:** 1 Exercise (squat, deadlift), 2 Your height
   (remembered), 3 Your video + accuracy (Best: 30 frames a second; Faster: 10),
   then "Grade my reps".
2. **Analysis you can watch:** the processing screen is the replay canvas,
   drawn as each frame is analysed: the frame with its skeleton, "frame N of M",
   the scale maths once the body is seen standing, the hip trace growing, and
   rep chips appearing as reps are found (reps re-detected on the samples so
   far every second of video, which is cheap).
3. **Straight to the result:** when grading ends, the replay starts playing on
   its own, with "Export video" right under it.
4. **Later, a true live mode** with the camera: the skeleton and rep counter in
   real time while training (needs rep detection that works on the fly, a
   separate spec).

## Decisions (20 Dec 2026)

1. Accuracy default: **Best** (every frame, 30 a second). "Faster" stays as an option.
2. The height maths screen ("171 cm → N px → X cm per pixel") is shown while
   processing **and** as the opening seconds of the exported video.
