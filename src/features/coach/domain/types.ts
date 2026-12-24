/**
 * The shapes the coach's maths reads from a pose model.
 *
 * Declared here instead of importing MediaPipe's types, so the domain does not
 * depend on the model that produces the points. MediaPipe's landmarks have
 * these fields, so they can be passed in directly.
 */

/** A point in metric 3D space (MediaPipe `worldLandmarks`). */
export type Point3D = { x: number; y: number; z: number }

/** A point as a fraction of the frame, with how sure the model is that it saw it. */
export type FramePoint = { x: number; y: number; visibility: number }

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
  /**
   * How far the thigh points above horizontal, in degrees. 0 is parallel with
   * the floor. Measured in image space - see thighAngleDegrees.
   */
  thighAngle: number
  /**
   * Distance between the ankles from front to back, as a share of the shin's
   * length on screen. NaN when an ankle was not seen.
   */
  ankleGap: number
  /** Knee angle in degrees, measured in 3D world space (not on screen). */
  kneeAngle: number
  /**
   * How far the trunk is tilted from upright, in degrees. 0 is vertical.
   * Measured in image space on purpose - see trunkLeanDegrees.
   */
  trunkLean: number
  /**
   * How far the shin is tilted from upright, in degrees. Positive with the knee
   * ahead of the ankle. Measured in image space, like the trunk.
   */
  shinLean: number
  /** How well the model could see the leg we measured, 0 to 1. */
  confidence: number
}

/** The 33 normalized points of one analysed frame, used to judge the camera set-up. */
export type FramingFrame = {
  t: number
  points: FramePoint[]
}
