// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render-app'

describe('style guide', () => {
  it('is reachable in development and renders every section in both themes', async () => {
    renderApp('/styleguide')
    expect(
      await screen.findByRole('heading', { name: 'Style guide', level: 1 }),
    ).toBeInTheDocument()
    for (const section of ['Colour', 'Type', 'Buttons', 'Fields', 'Segmented', 'Overlays']) {
      expect(screen.getAllByRole('heading', { name: section })).toHaveLength(2)
    }
  })
})
