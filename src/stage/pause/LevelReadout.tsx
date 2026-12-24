import { useT } from '../../i18n'
import { useLevelReadoutStore } from './songLevels'

/** The brief "Music 70%" pill shown after an arrow key changes a level mid-song. */
export function LevelReadout() {
  const t = useT()
  const readout = useLevelReadoutStore((state) => state.readout)
  if (!readout) return null

  // Passed as a string: t() localises numbers, and a percentage needs none.
  const percent = String(Math.round(readout.value * 100))
  const key = readout.kind === 'music' ? 'sing.levels.music' : readout.micOff ? 'sing.levels.micOff' : 'sing.levels.mic'
  return (
    <div className="pointer-events-none fixed inset-x-0 top-8 z-[110] flex justify-center">
      <div
        role="status"
        data-testid="level-readout"
        className="rounded-full border border-white/10 bg-[#0e0e14]/90 px-6 py-3 text-2xl font-semibold text-[var(--ae-text-primary)]"
      >
        {t(key, { percent })}
      </div>
    </div>
  )
}
