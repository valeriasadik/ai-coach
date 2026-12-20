# 008 — Replay and share

Status: in progress

## Why

After the analysis the coach shows tables. What makes people stop scrolling on
LinkedIn is the reel format: the lift playing at normal speed with the
skeleton on it and a trainer's panel that updates as each rep happens. The
analysis already holds everything needed; this spec draws it over time and
turns it into a video file.

## Scope

1. **Replay** in the app after analysis: a 9:16 canvas (1080×1920) with
   - header: exercise, view, "rep N of M", the score of the last finished rep
     (0–100, decided in 007: the score lives on shareable output);
   - one chip per rep that fills in with its score when the rep finishes;
   - the hip-height trace drawn up to "now", with a cursor and rep numbers;
   - live values: phase (Getting ready, Lowering, Bottom, Rising, Standing,
     Set done), knee angle, trunk lean, rise speed;
   - the video with the skeleton on it, measured joints numbered;
   - the one fix, shown at the end of the set.
   Play, pause and a scrubber. Smooth at any speed: the skeleton is
   interpolated between the analysed frames, the model does not run again.
2. **Export**: render the replay frame by frame into an H.264 MP4 (WebCodecs
   via Mediabunny, loaded only when exporting), then share it with the phone's
   share sheet when available, otherwise download it. Nothing is uploaded.
3. **Real units** (007 F): with the user's height, hip travel in cm and rise
   speed in m/s, marked "≈". Height is asked once on the coach screen and kept
   in this browser. Without it, the replay shows angles and percentages.

## Rules

- Same honesty as 007: values that were not seen show "—".
- Scale: the user's height ÷ the tallest standing body in the clip
  (nose-to-ankle × 1.12). Needs head and feet in frame.
- No good/bad colours on the replay either: one accent, words carry meaning.
- Export uses only the analysed data and the local video file.

## Acceptance

1. After analysis, Play shows the replay with the skeleton following the body
   and the panel changing phase within each rep.
2. Rep chips fill in only after that rep has finished.
3. With height 171 cm, hip travel and speed show in cm and m/s with "≈".
4. Export produces an MP4 of the clip's length that plays on a phone.
5. The one fix appears in the last seconds of the replay and the export.
