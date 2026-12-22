import { AudienceCover } from './AudienceCover'
import { AudienceSurface } from './AudienceSurface'
import { useT } from '../i18n'
import type { AudienceSong } from './types'

/** One song for the room to look at: the one highlighted in the song list, or on in the jukebox. */
export function AudienceBrowse({ song, nowPlaying }: { song: AudienceSong; nowPlaying: boolean }) {
  const t = useT()
  return (
    <AudienceSurface testId="audience-browse">
      <div className="flex h-full w-full flex-col items-center justify-center gap-[4vh] px-[6vw] py-[5vh]">
        <p className="text-[clamp(1.25rem,2.4vw,2.5rem)] font-semibold text-ink-tertiary">
          {t(nowPlaying ? 'audience.browse.nowPlaying' : 'audience.browse.title')}
        </p>
        <AudienceCover song={song} sizeVMin={48} />
      </div>
    </AudienceSurface>
  )
}
