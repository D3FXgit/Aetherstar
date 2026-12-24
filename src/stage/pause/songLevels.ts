// Level changes made mid-song (arrow keys, the pause menu). Both go through
// the same stores Settings uses, so a change here is the setting, not a
// per-song override, and Settings shows it afterwards.
import { useEffect } from 'react'
import { create } from 'zustand'
import { useMicMonitorStore } from '../../audio/micMonitorStore'
import { useAppPreferencesStore } from '../../settings/appPreferencesStore'

/** One arrow press: 10% of the slider. */
export const LEVEL_KEY_STEP = 0.1

/** How long the on-screen readout stays after the last change. */
export const LEVEL_READOUT_MS = 1500

const toStep = (value: number) => Math.round(Math.min(1, Math.max(0, value)) * 100) / 100

/** Moves the Music channel; returns the new 0..1 value. */
export function nudgeSongMusic(delta: number): number {
  const preferences = useAppPreferencesStore.getState()
  preferences.setMixerVolume('music', toStep(preferences.mixer.music + delta))
  return useAppPreferencesStore.getState().mixer.music
}

/**
 * Moves the microphone (monitor) level; returns the new 0..1 value, or null
 * when the saved setting has not loaded yet -- writing then would replace the
 * user's saved switch and level with the store's defaults.
 */
export function nudgeSongMicLevel(delta: number): number | null {
  const monitor = useMicMonitorStore.getState()
  if (!monitor.loaded) return null
  const next = toStep(monitor.level + delta)
  void monitor.setLevel(next)
  return next
}

export interface LevelReadoutState {
  readout: { kind: 'music' | 'mic'; value: number; micOff: boolean } | null
  show: (kind: 'music' | 'mic', value: number, micOff?: boolean) => void
}

let hideTimer: ReturnType<typeof setTimeout> | null = null

export const useLevelReadoutStore = create<LevelReadoutState>((set) => ({
  readout: null,
  show: (kind, value, micOff = false) => {
    if (hideTimer) clearTimeout(hideTimer)
    set({ readout: { kind, value, micOff } })
    hideTimer = setTimeout(() => {
      hideTimer = null
      set({ readout: null })
    }, LEVEL_READOUT_MS)
  },
}))

/**
 * How many song stages are playing right now. The song screen also shows a
 * loading spinner and "couldn't load this song" errors, where the arrows must
 * keep moving focus; only a stage with a working clock arms the level keys.
 */
const useArmedStore = create<{ armed: number }>(() => ({ armed: 0 }))

/** Arms the mid-song level keys while `active` (StageMedia: while its audio works). */
export function useArmSongLevelKeys(active: boolean): void {
  useEffect(() => {
    if (!active) return
    useArmedStore.setState((state) => ({ armed: state.armed + 1 }))
    return () => useArmedStore.setState((state) => ({ armed: state.armed - 1 }))
  }, [active])
}

export function songLevelKeysArmed(): boolean {
  return useArmedStore.getState().armed > 0
}
