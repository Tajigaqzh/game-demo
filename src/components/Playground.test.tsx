import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { Playground } from './Playground'

describe('Playground', () => {
  it('increments the counter when clicked', async () => {
    const user = userEvent.setup()
    render(<Playground />)

    const button = screen.getByRole('button', { name: '点击次数：0' })
    await user.click(button)

    expect(screen.getByRole('button', { name: '点击次数：1' })).toBeInTheDocument()
  })
})
