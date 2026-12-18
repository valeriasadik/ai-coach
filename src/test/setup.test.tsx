// @vitest-environment jsdom
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

function Counter() {
  const [count, setCount] = useState(0)
  return <button onClick={() => setCount(count + 1)}>Taps: {count}</button>
}

describe('component test setup', () => {
  it('renders, clicks and matches with jest-dom', async () => {
    render(<Counter />)
    await userEvent.click(screen.getByRole('button'))
    expect(screen.getByRole('button')).toHaveTextContent('Taps: 1')
  })

  it('cleans up between tests', () => {
    render(<Counter />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })
})
