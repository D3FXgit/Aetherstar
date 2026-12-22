import { describe, it, expect } from 'vitest'
import { fuzzyFilter } from '../fuzzySearch'
import type { LibrarySong } from '../types'

function makeSong(overrides: Partial<LibrarySong>): LibrarySong {
  return {
    path: '/library/x',
    artist: 'Artist',
    title: 'Title',
    durationMs: 100,
    thumbnailPath: null,
    mp3Path: null,
  videoPath: null,
    bpm: 0,
    gap: 0,
    hasVideo: false,
    hasCover: false,
    isDuet: false,
    isPlayable: true,
    addedAt: 1,
    ...overrides,
  }
}

describe('fuzzyFilter', () => {
  it('finds a typo-tolerant match', () => {
    const songs = [makeSong({ artist: 'Nova Lane', title: 'Paper Satellites' }), makeSong({ artist: 'Someone Else', title: 'Other Song' })]
    const results = fuzzyFilter(songs, 'nva lane')
    expect(results.map((s) => s.artist)).toContain('Nova Lane')
  })

  const ABBA = makeSong({ path: '/a', artist: 'ABBA', title: 'Dancing Queen' })
  const QUEEN = makeSong({ path: '/q', artist: 'Queen', title: 'Bohemian Rhapsody' })
  const BEYONCE = makeSong({ path: '/b', artist: 'Beyoncé', title: 'Halo' })
  const LIBRARY = [ABBA, BEYONCE, QUEEN]

  it('puts an artist\'s own songs before titles that mention them', () => {
    expect(fuzzyFilter(LIBRARY, 'queen')).toEqual([QUEEN, ABBA])
  })

  it('finds artist and title words together, in any order, and forgives a typo in them', () => {
    expect(fuzzyFilter(LIBRARY, 'queen abba')).toEqual([ABBA])
    expect(fuzzyFilter(LIBRARY, 'abba dancng queen')[0]).toBe(ABBA)
  })

  it('ignores accents and case', () => {
    expect(fuzzyFilter(LIBRARY, 'BEYONCE')).toEqual([BEYONCE])
  })

  it('returns the full list unchanged when the query is empty', () => {
    const songs = [makeSong({}), makeSong({ path: '/library/y' })]
    expect(fuzzyFilter(songs, '')).toEqual(songs)
  })
})
