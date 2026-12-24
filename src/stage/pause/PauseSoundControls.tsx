import { useEffect, useId, type ReactNode } from 'react'
import { useMicMonitorStore } from '../../audio/micMonitorStore'
import { GlassSlider } from '../../design/primitives/GlassSlider'
import { GlassToggle } from '../../design/primitives/GlassToggle'
import { useT } from '../../i18n'
import { useSessionStore } from '../../session/sessionStore'
import { useAppPreferencesStore } from '../../settings/appPreferencesStore'
import type { MixerChannel } from '../../settings/types'

/**
 * The pause menu's Sound section: the levels a singer reaches for mid-song.
 * Same stores and same labels as Settings, so a change here is the setting
 * itself and shows up there afterwards. Compact rows (no descriptions) to fit
 * under the menu's actions.
 */
export function PauseSoundControls() {
  const t = useT()
  const headingId = useId()
  const mixer = useAppPreferencesStore((state) => state.mixer)
  const setMixerVolume = useAppPreferencesStore((state) => state.setMixerVolume)
  const hasStems = useSessionStore((state) => state.selectedSong?.hasStems === true)
  const monitor = useMicMonitorStore()

  useEffect(() => {
    if (!useMicMonitorStore.getState().loaded) void useMicMonitorStore.getState().load()
  }, [])

  const percent = (value: number) => t('common.percent', { value: Math.round(value * 100) })
  const mixerSlider = (channel: MixerChannel) => {
    const label = t(`settings.volume.${channel}.label`)
    return (
      <Row label={label}>
        <GlassSlider
          label={t('settings.volume.sliderLabel', { channel: label })}
          data-testid={`pause-volume-${channel}`}
          className="w-48"
          value={mixer[channel]}
          min={0}
          max={1}
          step={0.05}
          valueText={percent(mixer[channel])}
          onChange={(next) => setMixerVolume(channel, next)}
        />
      </Row>
    )
  }

  return (
    <section aria-labelledby={headingId} className="mt-8 border-t border-white/10 pt-6" data-testid="pause-sound">
      <h3 id={headingId} className="text-lg font-semibold text-[var(--ae-text-secondary)]">
        {t('sing.pause.sound')}
      </h3>
      <div className="mt-3 flex flex-col gap-3">
        {mixerSlider('music')}
        {hasStems && mixerSlider('guideVocals')}
        <Row label={t('settings.monitor.hear.label')}>
          <GlassToggle
            label={t('settings.monitor.hear.label')}
            data-testid="pause-mic-monitor-toggle"
            checked={monitor.enabled}
            disabled={!monitor.loaded}
            onChange={(next) => void monitor.setEnabled(next)}
          />
        </Row>
        <Row label={t('settings.monitor.level.label')}>
          <GlassSlider
            label={t('settings.monitor.level.label')}
            data-testid="pause-mic-monitor-level"
            className="w-48"
            value={monitor.level}
            min={0}
            max={1}
            step={0.05}
            valueText={percent(monitor.level)}
            disabled={!monitor.loaded || !monitor.enabled}
            onChange={(next) => void monitor.setLevel(next)}
          />
        </Row>
        <Row label={t('settings.monitor.protection.label')}>
          <GlassToggle
            label={t('settings.monitor.protection.label')}
            data-testid="pause-mic-monitor-protection"
            checked={monitor.feedbackProtection}
            disabled={!monitor.loaded || !monitor.enabled}
            onChange={(next) => void monitor.setFeedbackProtection(next)}
          />
        </Row>
      </div>
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-base text-[var(--ae-text-primary)]">{label}</span>
      {children}
    </div>
  )
}
