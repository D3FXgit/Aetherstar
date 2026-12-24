// Capture keys: a bare deviceId means channel 0, `${deviceId}#${channelIndex}`
// any other channel, so startCapture/stopCapture keep a single-string
// signature. Only ipc-handlers.cjs parses this before calling the addon.
//
// Device ids can themselves contain '#' (a SingStar wireless receiver's
// CoreAudio UID is "...:Wireless Mic #012345678:1130000:1"), so only a
// *trailing* `#<digits>` is a channel suffix. A device id that happens to end
// in `#<digits>` gets an explicit `#0` on channel 0 so it still round-trips.
// src/multiplayer/captureKey.ts mirrors this rule exactly.
const CHANNEL_SUFFIX = /^(.+)#(\d+)$/

function formatCaptureKey(deviceId, channelIndex) {
  return channelIndex === 0 && !CHANNEL_SUFFIX.test(deviceId) ? deviceId : `${deviceId}#${channelIndex}`
}

function parseCaptureKey(key) {
  const match = CHANNEL_SUFFIX.exec(key)
  if (!match) return { deviceId: key, channelIndex: 0 }
  return { deviceId: match[1], channelIndex: Number(match[2]) }
}

module.exports = { formatCaptureKey, parseCaptureKey }
