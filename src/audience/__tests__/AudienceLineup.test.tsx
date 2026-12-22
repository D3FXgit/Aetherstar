import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AudienceLineup } from '../AudienceLineup'

const SINGERS = [
  { playerId: 'p1', name: 'Alex', micNumber: 1, avatarUrl: '' },
  { playerId: 'p2', name: 'Sam', micNumber: 2, avatarUrl: '' },
]
const SONGS = ['One', 'Two', 'Three'].map((title) => ({ path: `/${title}`, title, artist: 'Nova', coverUrl: null }))

describe('AudienceLineup during the party draw', () => {
  it('names who has to sing and lights the picked song', () => {
    render(<AudienceLineup song={SONGS[1]} singers={SINGERS} offeredSongs={SONGS} />)
    expect(screen.getAllByTestId('audience-party-singer').map((row) => row.dataset.micNumber)).toEqual(['1', '2'])
    expect(screen.getByText('Alex')).toBeInTheDocument()
    expect(screen.getByText('Sam')).toBeInTheDocument()
    expect(screen.getAllByTestId('audience-party-song').map((card) => card.dataset.picked)).toEqual(['false', 'true', 'false'])
  })

  it('does not ask which song it will be when a random one is already set', () => {
    render(<AudienceLineup song={SONGS[0]} singers={SINGERS} offeredSongs={[SONGS[0]]} />)
    expect(screen.getByText('Your random song')).toBeInTheDocument()
  })
})
