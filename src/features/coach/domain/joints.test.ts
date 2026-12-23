import { describe, expect, it } from 'vitest'
import { markedJoints } from './joints'
import { LANDMARK, LEFT_LEG, RIGHT_LEG } from './landmarks'

describe('markedJoints', () => {
  it('numbers exactly the four joints the app measures, top to bottom', () => {
    const joints = markedJoints(LEFT_LEG)

    expect(joints.map((j) => j.label)).toEqual(['1', '2', '3', '4'])
    expect(joints.map((j) => j.name)).toEqual(['shoulder', 'hip', 'knee', 'ankle'])
  })

  it('numbers the leg it is given, with the shoulder of the same side', () => {
    // A number on the far shoulder next to three on the near leg would be
    // drawing a body that does not exist.
    expect(markedJoints(RIGHT_LEG).map((j) => j.index)).toEqual([
      LANDMARK.RIGHT_SHOULDER,
      LANDMARK.RIGHT_HIP,
      LANDMARK.RIGHT_KNEE,
      LANDMARK.RIGHT_ANKLE,
    ])
  })
})
