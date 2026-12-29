# AI Coach

Record a video of a squat; the app analyses the movement and tells you what
changed between your reps.

Pose detection runs **entirely in the browser** — the video never leaves your
device.

## Status

Week 3 of 7. Working today:

- Pick a local video and play it
- MediaPipe Pose Landmarker running on-device (WASM + GPU)
- 33-point skeleton drawn over the video in real time
- The leg facing the camera is chosen by confidence, not by name, so a mirrored
  selfie video can't send the measurements to the occluded side

Next: per-rep metrics, then comparison between reps, then coaching text.

## Design notes

**The model does not decide anything.** MediaPipe returns 33 coordinates per
frame and has no concept of a squat, a rep, or good form. Every judgement in
this product is deterministic code, so the same video always produces the same
verdict and the whole thing is testable.

**Measure in world space, draw in image space.** `landmarks` are fractions of
the frame and are only good for drawing — computing an angle from them distorts
it, because x and y are scaled by different numbers. `worldLandmarks` are metric
3D coordinates, which is where angles are computed.

**Trust nothing with low visibility.** Occluded joints are estimated, not seen.
On the test footage the far knee averages 0.48 confidence and the near knee
0.93, which is why the side is picked per-video rather than hard-coded.

## Running it

```bash
npm install     # also copies the MediaPipe WASM runtime into public/wasm
npm run dev
```

The API is Python (FastAPI) and lives in `server/`. It needs [uv](https://docs.astral.sh/uv/),
which also installs the right Python:

```bash
uv sync                 # Python and the packages, in .venv
npm run check:server    # its lint, format and tests
npm run check           # everything, site and server
```

The 29 MB WASM runtime is a build artifact: it is gitignored and copied out of
`node_modules` by `scripts/copy-wasm.mjs` on every install.
