import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useMicMonitorStore } from '../../../audio/micMonitorStore'
import { DEFAULT_MIXER_VOLUMES, useAppPreferencesStore } from '../../../settings/appPreferencesStore'
import { usePauseStore } from '../pauseStore'
import { LevelReadout } from '../LevelReadout'
import { PauseLayer } from '../PauseLayer'
import { LEVEL_READOUT_MS, useArmSongLevelKeys, useLevelReadoutStore } from '../songLevels'
import { useSongLevelKeys } from '../useSongLevelKeys'

/** Stands in for StageMedia: a song is playing while this is mounted. */
function PlayingSong() {
  useArmSongLevelKeys(true)
  return null
}

function Harness({ enabled = true, playing = true }: { enabled?: boolean; playing?: boolean }) {
  useSongLevelKeys(enabled)
  return (
    <>
      {playing && <PlayingSong />}
      <input aria-label="name" />
      <LevelReadout />
    </>
  )
}

function stubMonitorApi(initial = { enabled: true, level: 0.5, feedbackProtection: true }) {
  const stored = { ...initial }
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

const press = (key: string, target: Element | Window = window) => fireEvent.keyDown(target, { key })

describe('useSongLevelKeys', () => {
  beforeEach(() => {
    useAppPreferencesStore.setState({ mixer: { ...DEFAULT_MIXER_VOLUMES, music: 0.6 } })
    useMicMonitorStore.setState({ enabled: true, level: 0.5, feedbackProtection: true, loaded: true })
    usePauseStore.getState().reset()
    useLevelReadoutStore.setState({ readout: null })
  })

  afterEach(() => {
    vi.useRealTimers()
    delete (window as unknown as { api?: unknown }).api
  })

  it('↑ raises the music by 10% and shows it', () => {
    render(<Harness />)
    press('ArrowUp')
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.7)
    expect(screen.getByRole('status')).toHaveTextContent(/music 70\s?%/i)
  })

  it('↓ never takes the music below zero', () => {
    useAppPreferencesStore.setState({ mixer: { ...DEFAULT_MIXER_VOLUMES, music: 0.05 } })
    render(<Harness />)
    press('ArrowDown')
    press('ArrowDown')
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0)
  })

  it('→ raises the mic level, ← lowers it, and both write the setting through', async () => {
    const api = stubMonitorApi()
    render(<Harness />)
    await act(async () => {
      press('ArrowRight')
    })
    expect(useMicMonitorStore.getState().level).toBe(0.6)
    expect(api.setMicMonitor).toHaveBeenLastCalledWith(expect.objectContaining({ level: 0.6, enabled: true }))
    expect(screen.getByRole('status')).toHaveTextContent(/mic 60\s?%/i)
    await act(async () => {
      press('ArrowLeft')
    })
    expect(useMicMonitorStore.getState().level).toBe(0.5)
  })

  it('says so when the mic level changes while hearing the microphones is off', async () => {
    stubMonitorApi({ enabled: false, level: 0.5, feedbackProtection: true })
    useMicMonitorStore.setState({ enabled: false })
    render(<Harness />)
    await act(async () => {
      press('ArrowRight')
    })
    expect(useMicMonitorStore.getState().enabled).toBe(false)
    expect(screen.getByRole('status')).toHaveTextContent(/hear the microphones is off/i)
  })

  it('leaves the mic setting alone until the saved setting has loaded', async () => {
    const api = stubMonitorApi()
    useMicMonitorStore.setState({ enabled: false, level: 0.5, loaded: false })
    api.getMicMonitor.mockImplementation(() => new Promise(() => {}))
    render(<Harness />)
    await act(async () => {
      press('ArrowRight')
    })
    expect(api.setMicMonitor).not.toHaveBeenCalled()
  })

  it.each(['menu', 'resuming'] as const)('does nothing while the song is in the %s phase', (phase) => {
    usePauseStore.setState({ phase })
    render(<Harness />)
    press('ArrowUp')
    press('ArrowRight')
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.6)
    expect(useMicMonitorStore.getState().level).toBe(0.5)
  })

  it('does nothing when disabled or when typing in a field', () => {
    const { rerender } = render(<Harness enabled={false} />)
    press('ArrowUp')
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.6)

    rerender(<Harness />)
    press('ArrowUp', screen.getByRole('textbox', { name: 'name' }))
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.6)
  })

  it('does nothing on the song screen while no song is playing (loading, or a load error)', () => {
    render(<Harness playing={false} />)
    press('ArrowUp')
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.6)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('hides the readout after a moment', () => {
    vi.useFakeTimers()
    render(<Harness />)
    press('ArrowUp')
    expect(screen.getByRole('status')).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(LEVEL_READOUT_MS + 10)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('is live on the song screen through the pause layer', () => {
    render(
      <>
        <PlayingSong />
        <PauseLayer enabled />
      </>,
    )
    press('ArrowUp')
    expect(useAppPreferencesStore.getState().mixer.music).toBe(0.7)
  })
})
