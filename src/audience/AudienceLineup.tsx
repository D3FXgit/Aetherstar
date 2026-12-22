import { AnimatePresence, motion } from 'framer-motion'
import { AudienceCover } from './AudienceCover'
import { AudienceSingerRow, AudienceSurface } from './AudienceSurface'
import { tokens } from '../design/tokens'
import { useT } from '../i18n'
import type { AudienceSinger, AudienceSong } from './types'

/**
 * Player selection as the room sees it: the song's cover in the middle, and
 * each singer arriving underneath with their mic number as the host picks them.
 *
 * Rows animate in and out because the moment someone is picked (or un-picked,
 * and the mic numbers shuffle down) is the whole point of this screen.
 */
export function AudienceLineup({
  song,
  singers,
  offeredSongs = [],
}: {
  song: AudienceSong | null
  singers: AudienceSinger[]
  offeredSongs?: AudienceSong[]
}) {
  const t = useT()
  if (offeredSongs.length > 0) return <PartyLineup song={song} singers={singers} offeredSongs={offeredSongs} />

  return (
    <AudienceSurface testId="audience-lineup">
      <div className="flex h-full w-full flex-col items-center justify-center gap-[4vh] px-[6vw] py-[5vh]">
        {song ? (
          <AudienceCover song={song} />
        ) : (
          <p className="text-[clamp(1.25rem,2.4vw,2.5rem)] font-semibold text-ink-tertiary">
            {t('audience.lineup.choosingSong')}
          </p>
        )}

        {singers.length === 0 ? (
          <p data-testid="audience-lineup-waiting" className="text-[clamp(1.1rem,1.8vw,1.75rem)] font-semibold text-ink-tertiary">
            {t('audience.lineup.waiting')}
          </p>
        ) : (
          <ul data-testid="audience-lineup-list" className="flex w-full max-w-[52vw] min-w-[min(100%,28rem)] flex-col gap-3">
            <AnimatePresence initial={false}>
              {singers.map((singer) => (
                <motion.div
                  key={`${singer.micNumber}-${singer.name}`}
                  layout
                  initial={{ opacity: 0, y: 18, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.98 }}
                  transition={tokens.spring.panelEnter}
                >
                  <AudienceSingerRow singer={singer} testId="audience-lineup-singer" />
                </motion.div>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
    </AudienceSurface>
  )
}

const HEADING_CLASS = 'text-[clamp(1.25rem,2.4vw,2.5rem)] font-semibold text-ink-tertiary'

/** The party draw: who sings next, and the songs on the table, the picked one lit. */
function PartyLineup({
  song,
  singers,
  offeredSongs,
}: {
  song: AudienceSong | null
  singers: AudienceSinger[]
  offeredSongs: AudienceSong[]
}) {
  const t = useT()
  return (
    <AudienceSurface testId="audience-party">
      <div className="flex h-full w-full flex-col items-center justify-center gap-[3vh] px-[4vw] py-[4vh]">
        <p className={HEADING_CLASS}>{t(singers.length > 0 ? 'audience.party.singers' : 'audience.lineup.waiting')}</p>
        <ul className="flex flex-wrap justify-center gap-3">
          {singers.map((singer) => (
            <AudienceSingerRow key={singer.micNumber} singer={singer} testId="audience-party-singer" />
          ))}
        </ul>
        <p className={HEADING_CLASS}>{t(offeredSongs.length === 1 ? 'party.songs.randomTitle' : 'audience.party.songs')}</p>
        <div className="flex w-full justify-center gap-[3vw]">
          {offeredSongs.map((offer) => {
            const picked = offer.path === song?.path
            return (
              <div
                key={offer.path}
                data-testid="audience-party-song"
                data-picked={picked}
                className="flex w-[34vmin] min-w-0 flex-col gap-2 text-center transition-[opacity,scale] duration-300 motion-reduce:transition-none"
                style={{ opacity: song && !picked ? 0.35 : 1, scale: picked ? '1.05' : '1' }}
              >
                <div className="aspect-square w-full overflow-hidden rounded-[6%] border border-line bg-surface-panel">
                  {offer.coverUrl && <img src={offer.coverUrl} alt="" className="h-full w-full object-cover" />}
                </div>
                <p className="truncate text-[clamp(1.1rem,2vw,2rem)] font-bold text-ink-primary">{offer.title}</p>
                <p className="truncate text-[clamp(0.9rem,1.4vw,1.4rem)] text-ink-secondary">{offer.artist}</p>
              </div>
            )
          })}
        </div>
      </div>
    </AudienceSurface>
  )
}
