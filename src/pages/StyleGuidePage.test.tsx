// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '../test/render-app'

describe('style guide', () => {
  it('is reachable in development and renders every section', async () => {
    renderApp('/styleguide')
    expect(
      await screen.findByRole('heading', { name: 'Style guide', level: 1 }),
    ).toBeInTheDocument()
    for (const section of [
      'Colour',
      'Type',
      'Buttons',
      'Fields',
      'Segmented',
      'Empty state',
      'Dialog',
    ]) {
      expect(screen.getByRole('heading', { name: section })).toBeInTheDocument()
    }
  })
})
