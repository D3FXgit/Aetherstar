// `party-draw` phase (Mystery Roulette): singers are drawn fairly, least-sung
// first, and offered a handful of mystery songs to pick from. Passing a mic
// swaps in someone from the bench and re-deals the songs. The host can also
// choose the singers, or take whatever single random song comes up.
import { useEffect } from 'react'
import { AnimatePresence } from 'framer-motion'
import { useT } from '../i18n'
import { useSceneStore } from '../scenes/sceneStore'
import { du, useDesignScale } from '../scenes/designUnits'
import { useSongPreviewStore } from '../audio/songPreviewStore'
import { setAudienceAssignSelection, setAudienceOfferedSongs } from '../audience/audienceBroadcast'
import { micNumberFor } from '../multiplayer/slots'
import { useSessionStore } from './sessionStore'
import {
  BUTTON_HOVER_CLASS,
  SESSION_COLORS,
  TEXT,
  displayType,
  primaryButtonStyle,
  secondaryButtonStyle,
} from './sessionTheme'
import { PartyDrawFrame, PartyNotice } from './partyDraw/PartyDrawFrame'
import { PartyChoice, PartyModeSwitcher, PlayerCountPicker } from './partyDraw/PartyControls'
import { PartySongGallery } from './partyDraw/PartySongGallery'
import { useSongBests } from './partyDraw/useSongBests'
import { micColor } from '../design/tokens'
import { SingerSlotCard } from './partyDraw/SingerSlotCard'
import { SelectablePlayerBadge } from './SelectablePlayerBadge'
import { usePartyRound } from './partyDraw/usePartyRound'

function SectionHeading({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex flex-wrap items-baseline" style={{ gap: du(14) }}>
      <h2 style={displayType(28, { fontWeight: 800 })}>{title}</h2>
      <span style={{ fontSize: `max(0.875rem, ${du(16)})`, color: TEXT.tertiary, fontWeight: 600 }}>{hint}</span>
    </div>
  )
}

export function SessionPartyDraw() {
  const t = useT()
  const setMode = useSessionStore((state) => state.setMode)
  const round = usePartyRound()
  const { status, options, lineup, offeredSongs: offered, selectedSong, players } = round
  const scale = useDesignScale()
  // Hooks before any early return: an empty list fetches nothing.
  const bests = useSongBests(offered.map((song) => song.path))

  // The second screen follows the draw: who is up, what is on offer, what is picked.
  const ready = status === 'ready'
  useEffect(() => {
    setAudienceAssignSelection(ready ? lineup : null)
    return () => setAudienceAssignSelection(null)
  }, [ready, lineup])
  useEffect(() => {
    setAudienceOfferedSongs(ready ? offered : [], selectedSong?.path ?? null)
    return () => setAudienceOfferedSongs([], null)
  }, [ready, offered, selectedSong])

  if (status === 'loading') {
    return (
      <PartyDrawFrame>
        <PartyNotice title={t('party.loading')} />
      </PartyDrawFrame>
    )
  }

  if (status === 'no-mics' || status === 'no-players') {
    const noMics = status === 'no-mics'
    return (
      <PartyDrawFrame>
        <PartyNotice
          title={t(noMics ? 'party.noMics.title' : 'party.noPlayers.title')}
          description={t(noMics ? 'party.noMics.description' : 'party.noPlayers.description')}
          action={
            <button
              type="button"
              className={BUTTON_HOVER_CLASS}
              style={primaryButtonStyle()}
              onClick={() => useSceneStore.getState().navigate(noMics ? 'hardware-setup' : 'players')}
            >
              {t(noMics ? 'party.noMics.action' : 'party.noPlayers.action')}
            </button>
          }
        />
      </PartyDrawFrame>
    )
  }

  const choosing = options.singers === 'chosen'
  const canStart = selectedSong !== null && lineup.length > 0
  // The pick is painted in the first drawn singer's mic colour.
  const accentColor = micColor(round.claimable[0] ?? 1)

  return (
    <PartyDrawFrame
      trailing={
        <PartyModeSwitcher
          onSwitch={(mode) => {
            useSongPreviewStore.getState().clearPreview()
            setMode(mode)
          }}
        />
      }
    >
      {/* Gives way first on a short window: the strip scrolls, the songs keep their room. */}
      <section className="flex min-h-0 shrink flex-col" style={{ gap: du(12) }} data-testid="party-singers">
        <div className="flex shrink-0 flex-wrap items-center justify-between" style={{ gap: du(16) }}>
          <SectionHeading
            title={t('party.singers.title')}
            hint={choosing ? t('party.singers.chosenHint', { count: round.maxSelectable }) : t('party.singers.hint')}
          />
          <div className="flex flex-wrap items-center" style={{ gap: du(16) }}>
            {!choosing && round.maxSelectable > 1 && (
              <PlayerCountPicker max={round.maxSelectable} value={round.activePlayerCount} onChange={round.changePlayerCount} />
            )}
            <PartyChoice
              label={t('party.singers.mode')}
              testId="party-singers-mode"
              value={options.singers}
              options={[
                { value: 'drawn', label: t('party.singers.drawn') },
                { value: 'chosen', label: t('party.singers.chosen') },
              ]}
              onChange={(singers) => round.changeOptions({ singers })}
            />
          </div>
        </div>
        {/* `relative`: popLayout lifts a leaving card out of the flow at once and
            pins it absolutely, which needs a positioned parent -- without one it
            is pinned against some ancestor and visibly jumps while it fades. A
            stable scrollbar gutter, so a scrollbar appearing on a short window
            cannot narrow the strip, re-wrap the cards and resize the gallery again. */}
        <div
          className="relative flex min-h-0 flex-wrap items-center overflow-y-auto"
          // The strip clips, so a chosen badge's ring needs room beside it.
          style={{ gap: du(20), scrollbarGutter: 'stable', paddingInline: choosing ? du(8) : undefined }}
          data-testid="party-singers-strip"
        >
          {choosing &&
            players.map((player) => (
              <SelectablePlayerBadge
                key={player.id}
                name={player.name}
                avatarUrl={player.avatarUrl}
                micNumber={micNumberFor(lineup, player.id, round.claimable)}
                size={Math.round(120 * scale)}
                disabled={lineup.length >= round.maxSelectable && !lineup.includes(player.id)}
                onClick={() => round.toggleSinger(player.id)}
              />
            ))}
          <AnimatePresence mode="popLayout">
            {!choosing && lineup.map((playerId, slotIndex) => {
              const player = players.find((p) => p.id === playerId)
              return (
                <SingerSlotCard
                  key={`singer-slot-${slotIndex}-${playerId}`}
                  slotIndex={slotIndex}
                  name={player?.name ?? null}
                  avatarUrl={player?.avatarUrl ?? ''}
                  micNumber={round.claimable[slotIndex] ?? slotIndex + 1}
                  timesSung={round.sessionSingCounts[playerId] ?? 0}
                  canPass={round.canPass(slotIndex)}
                  onPass={() => round.passMic(slotIndex)}
                />
              )
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* Everything left over is the gallery's; see partyDraw/galleryLayout.ts. */}
      <section className="flex flex-1 flex-col" style={{ gap: du(4) }} data-testid="party-songs">
        <div className="flex shrink-0 flex-wrap items-center justify-between" style={{ gap: du(16) }}>
          <SectionHeading
            title={options.songs === 'random' ? t('party.songs.randomTitle') : t('party.songs.title', { count: offered.length })}
            hint={choosing ? '' : t('party.songs.hint')}
          />
          <div className="flex flex-wrap items-center" style={{ gap: du(16) }}>
            {/* aria-disabled, not disabled: using it up must not drop gamepad focus. */}
            <button
              type="button"
              aria-disabled={!round.canRedo}
              onClick={round.redo}
              data-testid="party-redo"
              className={BUTTON_HOVER_CLASS}
              style={secondaryButtonStyle(round.canRedo ? undefined : { opacity: 0.4, cursor: 'not-allowed' })}
            >
              {t(round.canRedo ? 'party.redo.available' : 'party.redo.used')}
            </button>
            <PartyChoice
              label={t('party.songs.mode')}
              testId="party-songs-mode"
              value={options.songs}
              options={[
                { value: 'three', label: t('party.songs.three') },
                { value: 'random', label: t('party.songs.random') },
              ]}
              onChange={(songs) => round.changeOptions({ songs })}
            />
          </div>
        </div>
        <PartySongGallery
          songs={offered}
          selectedPath={selectedSong?.path ?? null}
          accentColor={accentColor}
          bests={bests}
          holderName={(playerId) => players.find((p) => p.id === playerId)?.name ?? null}
          onSelect={round.selectSong}
          onQuickStart={(song) => round.start(song)}
          onPreview={round.previewSong}
        />
      </section>

      <footer className="flex shrink-0 items-center justify-between" style={{ gap: du(24) }} data-testid="party-footer">
        <p className="truncate" style={{ fontSize: `max(1rem, ${du(20)})`, fontWeight: 700, color: TEXT.secondary }}>
          {lineup.length === 0
            ? t('party.footer.pickSingers')
            : selectedSong
              ? t('party.footer.upNext', { title: selectedSong.title })
              : t('party.footer.pick')}
        </p>
        <button
          type="button"
          disabled={!canStart}
          onClick={() => round.start()}
          data-testid="party-start-button"
          className={BUTTON_HOVER_CLASS}
          style={primaryButtonStyle(
            undefined,
            canStart
              ? { padding: `${du(18)} ${du(48)}` }
              : { padding: `${du(18)} ${du(48)}`, background: SESSION_COLORS.raised, color: TEXT.tertiary, cursor: 'not-allowed' },
          )}
        >
          {t('party.start')}
        </button>
      </footer>
    </PartyDrawFrame>
  )
}
