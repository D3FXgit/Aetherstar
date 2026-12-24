import { isConfigured, type MicSlot } from './types'

/**
 * Only a *trailing* `#<digits>` is a channel suffix: device ids can contain '#'
 * themselves (a SingStar wireless receiver's CoreAudio UID is
 * "...:Wireless Mic #012345678:1130000:1"). Mirrors electron/audio/captureKey.cjs.
 */
const CHANNEL_SUFFIX = /^(.+)#(\d+)$/

export function formatCaptureKey(deviceId: string, channelIndex: number): string {
  // A device id that itself ends in `#<digits>` gets an explicit `#0` so it
  // is not read back as some other device's channel.
  return channelIndex === 0 && !CHANNEL_SUFFIX.test(deviceId) ? deviceId : `${deviceId}#${channelIndex}`
}

/**
 * The device half of a capture key -- the renderer's counterpart to
 * `parseCaptureKey` in electron/audio/captureKey.cjs, and deliberately the same
 * trailing-`#<digits>` rule so the two never disagree about which physical
 * device a running capture belongs to.
 *
 * This exists for disconnect handling: `activeCaptures` is keyed by capture key
 * while `AUDIO_DEVICE_LIST_CHANGED` reports device *ids*, so answering "did the
 * hardware behind this capture just vanish?" needs the mapping back.
 */
export function deviceIdOfCaptureKey(captureKey: string): string {
  // `.+` before the '#': a key that is nothing but a suffix has no device half,
  // and an empty string would match no device and so silently mark the capture
  // as lost -- it is returned whole instead.
  return CHANNEL_SUFFIX.exec(captureKey)?.[1] ?? captureKey
}

/**
 * The capture key of one mic slot, or null when the mic has no input configured.
 *
 * The single place a mic number becomes something the audio layer can open.
 */
export function captureKeyOfSlot(slot: MicSlot): string | null {
  return isConfigured(slot) ? formatCaptureKey(slot.deviceId, slot.channelIndex) : null
}

/**
 * The distinct capture keys a set of mic slots needs running.
 *
 * De-duplicated on purpose: two mics pointed at the same device *and* channel
 * are one physical input, and the native layer opens one stream for it.
 */
export function captureKeysForSlots(slots: MicSlot[]): string[] {
  const keys = new Set<string>()
  for (const slot of slots) {
    const key = captureKeyOfSlot(slot)
    if (key !== null) keys.add(key)
  }
  return [...keys]
}

/**
 * What to start and what to stop to get from one set of running captures to another.
 *
 * Takes plain key arrays rather than any domain object: the only question here
 * is set difference, and keeping it that way is what lets both the mic-slot
 * store and a caller holding an arbitrary key list share one implementation.
 */
export function diffCaptureKeys(oldKeys: string[], newKeys: string[]): { toStart: string[]; toStop: string[] } {
  const before = new Set(oldKeys)
  const after = new Set(newKeys)

  return {
    toStart: [...after].filter((key) => !before.has(key)),
    toStop: [...before].filter((key) => !after.has(key)),
  }
}
