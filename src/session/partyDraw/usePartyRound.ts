// The party draw's state: load the catalogue, roster and mics, deal a round
// (singers + mystery songs), and react to passing a mic or picking a song.
import { useEffect, useMemo, useState } from 'react'
import { search } from '../../library/api'
import type { LibrarySong } from '../../library/types'
import { toLibraryMediaUrl } from '../../library/mediaUrl'
import { claimableMicNumbers, toggleMicAssignment } from '../../multiplayer/slots'
import { useMicSlotStore } from '../../multiplayer/store'
import { usePlayersStore } from '../../players/store'
import { useSfx } from '../../audio/useSfx'
import { useSongPreviewStore } from '../../audio/songPreviewStore'
import { useSessionStore } from '../sessionStore'
import { previewAudioPath } from '../previewAudioPath'
import { canRedoSongs, canSlotOptOut, executeOptOut, initPartyRound, redoSongs } from '../party/partyDrawLogic'
import type { PartyOptions } from '../types'
import { resizePartyLineup } from './resizeLineup'

export type PartyRoundStatus = 'loading' | 'ready' | 'no-mics' | 'no-players'

function previewTrackFor(song: LibrarySong | null): string | null {
  const path = previewAudioPath(song)
  return path ? toLibraryMediaUrl(path) : null
}

/** Resolves once a store's `load()` has finished -- or at once, for a stand-in that returns nothing. */
function whenLoaded(result: unknown, done: () => void) {
  if (result && typeof (result as Promise<unknown>).then === 'function') void (result as Promise<unknown>).then(done)
  else done()
}

export function usePartyRound() {
  const confirmPartyDraw = useSessionStore((state) => state.confirmPartyDraw)
  const sessionSingCounts = useSessionStore((state) => state.sessionSingCounts)
  const players = usePlayersStore((state) => state.players)
  const slots = useMicSlotStore((state) => state.slots)
  const playSfx = useSfx((state) => state.play)

  const [catalog, setCatalog] = useState<LibrarySong[]>([])
  const [catalogLoaded, setCatalogLoaded] = useState(false)
  const [playersLoaded, setPlayersLoaded] = useState(false)
  const [slotsLoaded, setSlotsLoaded] = useState(false)
  const roundState = useSessionStore((state) => state.partyRound)
  const setRoundState = useSessionStore((state) => state.setPartyRound)
  const options = useSessionStore((state) => state.partyOptions)
  const setPartyOptions = useSessionStore((state) => state.setPartyOptions)
  const [pickedSong, setSelectedSong] = useState<LibrarySong | null>(null)
  const [roundStatus, setRoundStatus] = useState<PartyRoundStatus>('loading')

  // The same mic authority as Solo/Duet: configured mics, or all eight on a fresh setup.
  const claimable = useMemo(() => claimableMicNumbers(slots), [slots])

  const maxSelectable = Math.max(1, Math.min(players.length, claimable.length))
  const activePlayerCount = Math.min(options.singerCount, maxSelectable)

  const chosenIds = useMemo(
    () => options.chosenIds.filter((id) => players.some((player) => player.id === id)).slice(0, maxSelectable),
    [options.chosenIds, players, maxSelectable],
  )
  /** Who sings, in mic order. */
  const lineup = useMemo(
    () => (options.singers === 'chosen' ? chosenIds : (roundState?.assignedPlayerIds ?? [])),
    [options.singers, chosenIds, roundState],
  )
  // A random song is the first of the same deal, so switching back and forth never buys a free redo.
  const offeredSongs = useMemo(
    () => (roundState?.offeredSongs ?? []).slice(0, options.songs === 'random' ? 1 : undefined),
    [roundState, options.songs],
  )
  const selectedSong = options.songs === 'random' ? (offeredSongs[0] ?? null) : pickedSong

  useEffect(() => {
    return () => useSongPreviewStore.getState().clearPreview()
  }, [])

  useEffect(() => {
    let cancelled = false
    void search({}).then((songs) => {
      if (cancelled) return
      setCatalog(songs)
      setCatalogLoaded(true)
    })
    whenLoaded(usePlayersStore.getState().load(), () => {
      if (!cancelled) setPlayersLoaded(true)
    })
    whenLoaded(useMicSlotStore.getState().load(), () => {
      if (!cancelled) setSlotsLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const allLoaded = catalogLoaded && playersLoaded && slotsLoaded

  // Deal only once everything is in: drawing against a half-loaded roster or
  // mic list would deal the wrong singers. Not on a change of the singer
  // count: that keeps the songs and the singers already drawn (the count is
  // read from the store here, and changePlayerCount resizes the line-up).
  useEffect(() => {
    if (!allLoaded) return
    const { partyRound, partyOptions } = useSessionStore.getState()
    const count = Math.min(partyOptions.singerCount, maxSelectable)
    // Back from the countdown (or from another mode): the same draw is still on the table.
    if (
      partyRound &&
      claimable.length > 0 &&
      partyRound.assignedPlayerIds.length === count &&
      partyRound.assignedPlayerIds.every((id) => players.some((player) => player.id === id)) &&
      partyRound.offeredSongs.length > 0 &&
      partyRound.offeredSongs.every((offered) => catalog.some((song) => song.path === offered.path))
    ) {
      setRoundStatus('ready')
      return
    }
    const result = initPartyRound({
      catalog,
      allPlayers: players,
      claimableMicNumbers: claimable.slice(0, count),
      sessionSingCounts,
    })
    setRoundStatus(result.status)
    if (result.status === 'ready') {
      setRoundState(result.state)
      setSelectedSong(null)
    }
  }, [allLoaded, catalog, players, claimable, maxSelectable, sessionSingCounts, setRoundState])

  /**
   * One commit: the count and the resized line-up land together, so the
   * singers strip changes height at most once and the song cards -- and the
   * pick among them, and its preview -- are left alone.
   */
  const changePlayerCount = (count: number) => {
    const next = Math.max(1, Math.min(count, maxSelectable))
    if (next === activePlayerCount) return
    playSfx('click')
    setPartyOptions({ singerCount: next })
    if (roundState) setRoundState(resizePartyLineup(roundState, next, players))
  }

  const changeOptions = (next: Pick<Partial<PartyOptions>, 'singers' | 'songs'>) => {
    playSfx('click')
    // Choosing starts from the singers on screen rather than from nobody.
    if (next.singers === 'chosen' && chosenIds.length === 0) setPartyOptions({ ...next, chosenIds: lineup })
    else setPartyOptions(next)
  }

  /** Put a player on the chosen line-up, or take them off it. */
  const toggleSinger = (playerId: string) => {
    playSfx(chosenIds.includes(playerId) ? 'back' : 'click')
    setPartyOptions({ chosenIds: toggleMicAssignment(chosenIds, playerId, claimable.slice(0, maxSelectable)) })
  }

  const canRedo = Boolean(roundState && canRedoSongs(roundState))

  /** The round's one redo: new songs, same singers. */
  const redo = () => {
    if (!roundState || !canRedo) return
    playSfx('uiBing')
    useSongPreviewStore.getState().clearPreview()
    setRoundState(redoSongs(roundState))
    setSelectedSong(null)
  }

  const canPass = (slotIndex: number) => Boolean(roundState && canSlotOptOut(slotIndex, roundState, players))

  /** Hand a mic to someone on the bench; the songs are re-dealt with it. */
  const passMic = (slotIndex: number) => {
    if (!roundState || !canSlotOptOut(slotIndex, roundState, players)) return
    playSfx('uiBing')
    useSongPreviewStore.getState().clearPreview()
    const { state: nextState, replacedPlayerId } = executeOptOut(slotIndex, roundState, players)
    if (replacedPlayerId) {
      setRoundState(nextState)
      setSelectedSong(null)
    }
  }

  const requestPreviewOf = (song: LibrarySong) =>
    useSongPreviewStore
      .getState()
      .requestPreview(previewTrackFor(song), { previewStartSec: song.previewStartSec ?? undefined })

  const selectSong = (song: LibrarySong) => {
    // Re-picking the picked card is a no-op, so the two clicks of a double click sound once.
    if (selectedSong?.path === song.path) return
    playSfx('click')
    setSelectedSong(song)
    requestPreviewOf(song)
  }

  /**
   * Audition a card the player is resting on (focus, or a pointer that
   * stopped). Null hands the preview back to the picked song, or to silence
   * when nothing is picked yet. Never changes the pick.
   */
  const previewSong = (song: LibrarySong | null) => {
    const target = song ?? selectedSong
    if (target) requestPreviewOf(target)
    else useSongPreviewStore.getState().clearPreview()
  }

  const start = (song: LibrarySong | null = selectedSong) => {
    if (!song || lineup.length === 0) return
    useSongPreviewStore.getState().clearPreview()
    playSfx('confirm')
    confirmPartyDraw(song, lineup)
  }

  return {
    status: allLoaded ? roundStatus : ('loading' as const),
    options,
    lineup,
    offeredSongs,
    selectedSong,
    players,
    claimable,
    sessionSingCounts,
    maxSelectable,
    activePlayerCount,
    changePlayerCount,
    changeOptions,
    toggleSinger,
    canRedo,
    redo,
    canPass,
    passMic,
    selectSong,
    previewSong,
    start,
  }
}
