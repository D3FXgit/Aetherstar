import { useEffect } from 'react'
import { useMicMonitorStore } from '../../audio/micMonitorStore'
import { isTextEntryElement } from '../../input/spatialNavigation'
import { usePauseStore } from './pauseStore'
import { LEVEL_KEY_STEP, nudgeSongMicLevel, nudgeSongMusic, songLevelKeysArmed, useLevelReadoutStore } from './songLevels'

const MUSIC_KEYS: Record<string, number> = { ArrowUp: LEVEL_KEY_STEP, ArrowDown: -LEVEL_KEY_STEP }
const MIC_KEYS: Record<string, number> = { ArrowRight: LEVEL_KEY_STEP, ArrowLeft: -LEVEL_KEY_STEP }

/**
 * While a song is being sung: ↑/↓ change the music, →/← the microphone level.
 *
 * Only in the `running` phase of a song that is actually playing (see
 * useArmSongLevelKeys) -- in the pause menu, the 3-2-1 lead-in, and the
 * loading and error screens the arrows move focus as they do everywhere else. Listens in the capture phase
 * so spatial navigation (which also listens on window) never sees a handled
 * arrow. Held keys repeat, so holding ↓ fades the music out.
 */
export function useSongLevelKeys(enabled: boolean): void {
  useEffect(() => {
    if (!enabled) return
    // The mic level lives in the main process; it has to be known before an
    // arrow can change it (see nudgeSongMicLevel).
    if (!useMicMonitorStore.getState().loaded) void useMicMonitorStore.getState().load()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (usePauseStore.getState().phase !== 'running' || !songLevelKeysArmed()) return
      const target = event.target instanceof Element ? event.target : null
      if (isTextEntryElement(target)) return

      const music = MUSIC_KEYS[event.key]
      if (music !== undefined) {
        event.preventDefault()
        useLevelReadoutStore.getState().show('music', nudgeSongMusic(music))
        return
      }
      const mic = MIC_KEYS[event.key]
      if (mic !== undefined) {
        event.preventDefault()
        const level = nudgeSongMicLevel(mic)
        if (level !== null) {
          useLevelReadoutStore.getState().show('mic', level, !useMicMonitorStore.getState().enabled)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)
    return () => window.removeEventListener('keydown', handleKeyDown, true)
  }, [enabled])
}
