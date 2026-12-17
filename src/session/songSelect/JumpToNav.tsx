import { useT } from '../../i18n'
import { useSfx } from '../../audio/useSfx'
import type { RailMode } from './filters'
import { ACCENT_CYAN, FOCUS_OUTLINE_GUTTER, SURFACE, TEXT, sectionLabelStyle, u } from './layout'

export interface RailEntry {
  key: string
  label: string
  count: number
}

interface JumpToNavProps {
  entries: RailEntry[]
  activeKey: string | null
  onChange: (key: string | null) => void
  mode: RailMode
  onModeChange: (mode: RailMode) => void
}

const MODES: { mode: RailMode; labelKey: string }[] = [
  { mode: 'letters', labelKey: 'songSelect.rail.letters' },
  { mode: 'decades', labelKey: 'songSelect.rail.decades' },
]

const activeStyle = { background: 'oklch(0.78 0.19 195 / .2)', border: `1px solid ${ACCENT_CYAN}` }

/**
 * The jump rail: one whole row per letter (or per release decade), the only
 * thing legible from a sofa. A switch on top picks which of the two it jumps by.
 */
export function JumpToNav({ entries, activeKey, onChange, mode, onModeChange }: JumpToNavProps) {
  const t = useT()
  const playSfx = useSfx((state) => state.play)
  return (
    <div
      className="flex shrink-0 flex-col overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ width: u(180), gap: u(10), padding: FOCUS_OUTLINE_GUTTER }}
      data-testid="jump-to-nav"
    >
      <div className="flex shrink-0" style={{ gap: u(6), marginBottom: u(4) }}>
        {MODES.map(({ mode: option, labelKey }) => {
          const isActive = mode === option
          return (
            <button
              key={option}
              type="button"
              aria-pressed={isActive}
              onClick={() => {
                if (isActive) return
                playSfx('click')
                onModeChange(option)
              }}
              className="flex-1 transition-colors duration-150 hover:bg-[var(--ae-surface-hover,#2a2638)]"
              style={{
                padding: `${u(8)} ${u(4)}`,
                borderRadius: u(10),
                fontWeight: 700,
                fontSize: u(15),
                color: isActive ? TEXT.primary : TEXT.secondary,
                background: SURFACE.raised,
                border: `1px solid ${SURFACE.line}`,
                ...(isActive ? activeStyle : null),
              }}
            >
              {t(labelKey)}
            </button>
          )
        })}
      </div>
      <span style={{ ...sectionLabelStyle, marginBottom: u(4) }}>{t('songSelect.jumpTo')}</span>
      {entries.map(({ key, label, count }) => {
        const isActive = activeKey === key
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isActive}
            onClick={() => {
              playSfx('click')
              onChange(isActive ? null : key)
            }}
            className="flex shrink-0 items-center justify-between transition-colors duration-150 hover:bg-[var(--ae-surface-hover,#2a2638)]"
            style={{
              padding: `${u(12)} ${u(18)}`,
              borderRadius: u(14),
              background: SURFACE.raised,
              border: `1px solid ${SURFACE.line}`,
              ...(isActive ? activeStyle : null),
            }}
          >
            <span style={{ fontWeight: 700, fontSize: u(24), color: TEXT.primary }}>{label}</span>
            <span style={{ fontWeight: 500, fontSize: u(16), color: TEXT.secondary, fontVariantNumeric: 'tabular-nums' }}>
              {count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
