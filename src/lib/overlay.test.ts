import { describe, expect, it } from 'vitest'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { LANDMARK } from './landmarks'
import { markedJoints } from './overlay'

function pose(visibility: Partial<Record<number, number>>): NormalizedLandmark[] {
  return Array.from({ length: 33 }, (_, i) => ({
    x: 0.5,
    y: 0.5,
    z: 0,
    visibility: visibility[i] ?? 0.5,
    presence: 1,
  })) as NormalizedLandmark[]
}

const RIGHT = [LANDMARK.RIGHT_HIP, LANDMARK.RIGHT_KNEE, LANDMARK.RIGHT_ANKLE]
const LEFT = [LANDMARK.LEFT_HIP, LANDMARK.LEFT_KNEE, LANDMARK.LEFT_ANKLE]

function leg(indices: number[], value: number) {
  return Object.fromEntries(indices.map((i) => [i, value]))
}

describe('markedJoints', () => {
  it('numbers exactly the four joints the app measures', () => {
    const joints = markedJoints(pose({}))

    expect(joints.map((j) => j.label)).toEqual(['1', '2', '3', '4'])
    expect(joints.map((j) => j.name)).toEqual(['shoulder', 'hip', 'knee', 'ankle'])
  })

  it('numbers the side facing the camera, not a fixed side', () => {
    const cameraRight = markedJoints(pose({ ...leg(LEFT, 0.4), ...leg(RIGHT, 0.95) }))
    const cameraLeft = markedJoints(pose({ ...leg(LEFT, 0.95), ...leg(RIGHT, 0.4) }))

    expect(cameraRight.map((j) => j.index)).toEqual([
      LANDMARK.RIGHT_SHOULDER,
      LANDMARK.RIGHT_HIP,
      LANDMARK.RIGHT_KNEE,
      LANDMARK.RIGHT_ANKLE,
    ])
    expect(cameraLeft.map((j) => j.index)).toEqual([
      LANDMARK.LEFT_SHOULDER,
      LANDMARK.LEFT_HIP,
      LANDMARK.LEFT_KNEE,
      LANDMARK.LEFT_ANKLE,
    ])
  })

  it('takes the shoulder from the same side as the leg', () => {
    // A number on the far shoulder next to three on the near leg would be
    // drawing a body that does not exist.
    const joints = markedJoints(pose({ ...leg(LEFT, 0.4), ...leg(RIGHT, 0.95) }))
    const sides = joints.map((j) => (j.index % 2 === 0 ? 'right' : 'left'))

    expect(new Set(sides).size).toBe(1)
  })
})
