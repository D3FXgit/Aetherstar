import { render } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { LibrarySearchFilters, LibrarySong } from '../../../library/types'
import { SongGrid } from '../SongGrid'

const noop = vi.fn()

function renderGrid(filters: LibrarySearchFilters, resetKey: unknown) {
  return (
    <SongGrid
      songs={[]}
      selectedPath={null}
      favorites={new Set()}
      resetKey={resetKey}
      filters={filters}
      onSelect={noop}
      onQuickStart={noop}
      onHover={noop}
    />
  )
}

describe('SongGrid', () => {
  // Regression: an empty result list used to ask react-window to scroll to row
  // 0, which throws "Invalid index specified: 0" and crashed song select.
  it('does not crash when the list is empty and the filters change', () => {
    const { rerender } = render(renderGrid({} as LibrarySearchFilters, 'a'))
    expect(() => rerender(renderGrid({ query: 'nothing' } as LibrarySearchFilters, 'b'))).not.toThrow()
  })

  it('shows the release year after the artist, and nothing extra without one', () => {
    const base = {
      path: '/library/a', title: 'Hoy no me puedo levantar', artist: 'Mecano', durationMs: 1000, thumbnailPath: null,
      mp3Path: null, videoPath: null, bpm: 120, gap: 0, hasVideo: false, hasCover: false, isDuet: false,
      isPlayable: true, addedAt: 0,
    } as LibrarySong
    const tiles = (songs: LibrarySong[]) =>
      render(
        <SongGrid songs={songs} selectedPath={null} favorites={new Set()} resetKey="k" filters={{}}
          onSelect={noop} onQuickStart={noop} onHover={noop} />,
      )
    const dated = tiles([{ ...base, year: 1983 }])
    expect(dated.getByText('Mecano · 1983')).toBeInTheDocument()
    dated.unmount()
    const undated = tiles([base])
    expect(undated.getByText('Mecano')).toBeInTheDocument()
    expect(undated.container.textContent).not.toContain('undefined')
  })
})
