/**
 * One analysed frame of video.
 *
 * An array of these is the whole product: rep detection, depth comparison and
 * the coaching text all read from it and nothing else.
 */
export type FrameSample = {
  /** Seconds into the video. */
  t: number
  /**
   * Hip height as a fraction of the frame height, 0 to 1.
   * BIGGER means LOWER on screen, because image coordinates grow downwards.
   */
  hipY: number
  /** Knee angle in degrees, measured in 3D world space (not on screen). */
  kneeAngle: number
  /**
   * How far the trunk is tilted from upright, in degrees. 0 is vertical.
   * Measured in image space on purpose - see trunkLeanDegrees.
   */
  trunkLean: number
  /** How well the model could see the leg we measured, 0 to 1. */
  confidence: number
}
