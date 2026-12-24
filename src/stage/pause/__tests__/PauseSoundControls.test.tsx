import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMicMonitorStore } from '../../../audio/micMonitorStore'
import type { LibrarySong } from '../../../library/types'
import { useSessionStore } from '../../../session/sessionStore'
import { DEFAULT_MIXER_VOLUMES, useAppPreferencesStore } from '../../../settings/appPreferencesStore'
import { PauseLayer } from '../PauseLayer'
import { usePauseStore } from '../pauseStore'

function stubMonitorApi() {
  const stored = { enabled: true, level: 0.5, feedbackProtection: true }
  const api = {
    getMicMonitor: vi.fn(async () => ({ ...stored })),
    setMicMonitor: vi.fn(async (next: typeof stored) => {
      Object.assign(stored, next)
      return { ...stored }
    }),
  }
  ;(window as unknown as { api: unknown }).api = { audio: api }
  return api
}

function selectSong(hasStems: boolean) {
  useSessionStore.setState({
    selectedSong: { title: 'Song', artist: 'Artist', hasStems } as unknown as LibrarySong,
  })
}

function openMenu() {
  render(<PauseLayer enabled />)
  usePauseStore.getState().pause()
}

describe('pause menu sound controls', () => {
  beforeEach(() => {
    useAppPreferencesStore.setState({ mixer: { ...DEFAULT_MIXER_VOLUMES, music: 0.6 } })
    useMicMonitorStore.setState({ enabled: true, level: 0.5, feedbackProtection: true, loaded: false })
    usePauseStore.getState().reset()
    selectSong(false)
  })

  afterEach(() => {
    delete (window as unknown as { api?: unknown }).api
  })

  it('shows a Sound section under the actions, and Resume keeps focus', async () => {
    stubMonitorApi()
    openMenu()
    expect(await screen.findByRole('heading', { name: /sound/i })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: /music/i })).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: /microphone level/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /resume/i })).toHaveFocus()
  })

  it('moving Music changes the music volume', async () => {
    stubMonitorApi()
    openMenu()
    fireEvent.change(await screen.findByRole('slider', { name: /music/i }), { target: { value: '0.3' } })
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.3)
  })

  it('shows Guide vocals only for songs with a separate vocal track', async () => {
    stubMonitorApi()
    openMenu()
    await screen.findByRole('heading', { name: /sound/i })
    expect(screen.queryByRole('slider', { name: /guide vocals/i })).not.toBeInTheDocument()
  })

  it('shows Guide vocals for a song with stems', async () => {
    stubMonitorApi()
    selectSong(true)
    openMenu()
    expect(await screen.findByRole('slider', { name: /guide vocals/i })).toBeInTheDocument()
  })

  it('the switches write the mic setting through', async () => {
    const api = stubMonitorApi()
    openMenu()
    const protection = await screen.findByRole('checkbox', { name: /feedback protection/i })
    await waitFor(() => expect(protection).toBeEnabled())
    fireEvent.click(protection)
    await waitFor(() =>
      expect(api.setMicMonitor).toHaveBeenLastCalledWith(expect.objectContaining({ feedbackProtection: false })),
    )
    fireEvent.click(screen.getByRole('checkbox', { name: /hear the microphones/i }))
    await waitFor(() => expect(api.setMicMonitor).toHaveBeenLastCalledWith(expect.objectContaining({ enabled: false })))
  })
})
