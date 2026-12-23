// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { reviewSet } from '../domain/review'
import SaveClipButton from './SaveClipButton'

const SIZE = { width: 478, height: 850 }

afterEach(() => vi.unstubAllGlobals())

async function clickSave() {
  render(
    <SaveClipButton
      fileName="Bad squat.mp4"
      size={SIZE}
      heightCm={null}
      frames={[]}
      world={[]}
      review={reviewSet({ samples: [], frames: [], size: SIZE })}
    />,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Save clip data' }))
}

describe('SaveClipButton', () => {
  it('sends the clip to the dev server and says where it was saved', async () => {
    const fetchMock = vi.fn(async () => new Response('data/private/clips/bad-squat.clip.json'))
    vi.stubGlobal('fetch', fetchMock)

    await clickSave()

    expect(await screen.findByText(/bad-squat\.clip\.json/)).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      '/__dev/clips',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"clip":"bad-squat"'),
      }),
    )
  })

  it('says why when it could not be saved', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Clip name not allowed', { status: 400 })),
    )

    await clickSave()

    expect(await screen.findByText(/Not saved: Clip name not allowed/)).toBeInTheDocument()
  })
})
