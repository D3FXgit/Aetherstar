import { describe, expect, it } from 'vitest'
import type { LibrarySong } from '../../../library/types'
import {
  SORT_LABEL_KEYS,
  SORT_ORDERS,
  UNKNOWN_DECADE,
  decadeCounts,
  decadeKeyOf,
  decadeLabel,
  sortByYear,
} from '../filters'

function song(artist: string, year?: number): LibrarySong {
  return {
    path: `/library/${artist}/${year ?? 'none'}`,
    artist,
    title: 'Song',
    year,
    durationMs: 1000,
    thumbnailPath: null,
    mp3Path: null,
    videoPath: null,
    bpm: 120,
    gap: 0,
    hasVideo: false,
    hasCover: false,
    isDuet: false,
    isPlayable: true,
    addedAt: 0,
  } as LibrarySong
}

describe('decade helpers', () => {
  it('files a song under its decade, or the unknown bucket without a year', () => {
    expect(decadeKeyOf(song('A', 1983))).toBe('1980')
    expect(decadeKeyOf(song('A', 2000))).toBe('2000')
    expect(decadeKeyOf(song('A'))).toBe(UNKNOWN_DECADE)
    expect(UNKNOWN_DECADE).toBe('?')
  })

  it('labels decades as 1980s and leaves the unknown bucket as ?', () => {
    expect(decadeLabel('1980')).toBe('1980s')
    expect(decadeLabel('?')).toBe('?')
  })

  it('counts songs per decade, oldest first, unknown last', () => {
    const songs = [song('A', 1983), song('B', 1961), song('C', 1989), song('D')]
    expect(decadeCounts(songs)).toEqual([
      ['1960', 1],
      ['1980', 2],
      ['?', 1],
    ])
  })

  it('sorts by year with unknown years last and equal years by artist', () => {
    const songs = [song('Zed', 1983), song('Nobody'), song('Abba', 1983), song('Mid', 1975)]
    expect(sortByYear(songs).map((s) => `${s.artist}:${s.year ?? '?'}`)).toEqual([
      'Mid:1975',
      'Abba:1983',
      'Zed:1983',
      'Nobody:?',
    ])
  })
})

describe('sort orders', () => {
  it('offers Year after Title, and every order has a label', () => {
    expect(SORT_ORDERS.indexOf('year')).toBe(SORT_ORDERS.indexOf('title') + 1)
    for (const order of SORT_ORDERS) expect(SORT_LABEL_KEYS[order]).toMatch(/^songSelect\.sort\./)
  })
})
