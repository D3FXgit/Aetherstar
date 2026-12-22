// Client-side search over the library's song list.
import Fuse from 'fuse.js'
import type { LibrarySong } from './types'

const FUSE_OPTIONS = {
  keys: [
    'artist',
    'title',
    'edition',
    // Both together, so a typo is still forgiven in "abba dancng queen".
    { name: 'artistAndTitle', getFn: (song: LibrarySong) => `${song.artist} ${song.title}` },
  ],
  threshold: 0.4,
}

/** Lower case without accents: "Beyoncé" is found by "beyonce". */
function fold(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

interface SongIndex {
  entries: { song: LibrarySong; artist: string; all: string }[]
  /** Built the first time a search needs it: only a query with no exact match does. */
  fuse: Fuse<LibrarySong> | null
}

/**
 * One index per song list, keyed on the array itself: the list only changes
 * when the library or its filters do -- not on every keystroke. The WeakMap
 * lets an index die with the list it indexed.
 */
const indexBySongs = new WeakMap<LibrarySong[], SongIndex>()

function indexFor(songs: LibrarySong[]): SongIndex {
  let index = indexBySongs.get(songs)
  if (!index) {
    const entries = songs.map((song) => {
      const artist = fold(song.artist)
      return { song, artist, all: `${artist} ${fold(song.title)} ${fold(song.edition ?? '')}` }
    })
    index = { entries, fuse: null }
    indexBySongs.set(songs, index)
  }
  return index
}

/**
 * Songs whose artist, title and edition between them contain every word of the
 * query, that artist's own songs first. Only when there are none is it treated
 * as a typo and matched fuzzily.
 */
export function fuzzyFilter(songs: LibrarySong[], query: string): LibrarySong[] {
  const words = fold(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return songs
  const index = indexFor(songs)

  const byArtist: LibrarySong[] = []
  const others: LibrarySong[] = []
  for (const { song, artist, all } of index.entries) {
    if (words.every((word) => artist.includes(word))) byArtist.push(song)
    else if (words.every((word) => all.includes(word))) others.push(song)
  }
  if (byArtist.length + others.length > 0) return [...byArtist, ...others]

  index.fuse ??= new Fuse(songs, FUSE_OPTIONS)
  return index.fuse.search(query).map((result) => result.item)
}
