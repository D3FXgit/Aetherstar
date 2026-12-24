// @vitest-environment node
const { formatCaptureKey, parseCaptureKey } = require('../captureKey.cjs')

describe('formatCaptureKey', () => {
  it('returns the bare deviceId for channel 0 (backward-compatible)', () => {
    expect(formatCaptureKey('dev-1', 0)).toBe('dev-1')
  })

  it('appends a #channelIndex suffix for any other channel', () => {
    expect(formatCaptureKey('dev-1', 2)).toBe('dev-1#2')
  })
})

describe('parseCaptureKey', () => {
  it('parses a bare deviceId as channel 0', () => {
    expect(parseCaptureKey('dev-1')).toEqual({ deviceId: 'dev-1', channelIndex: 0 })
  })

  it('parses a composite key into deviceId + channelIndex', () => {
    expect(parseCaptureKey('dev-1#2')).toEqual({ deviceId: 'dev-1', channelIndex: 2 })
  })

  // A SingStar wireless receiver's CoreAudio UID has a '#' in it. Splitting at
  // that one sent "…Wireless Mic " to the addon, which found no such device.
  const SINGSTAR = 'AppleUSBAudioEngine:Nam Tai E&E Products Ltd.:Wireless Mic #012345678:1130000:1'

  it('keeps a # inside the device id as part of the id (channel 0)', () => {
    expect(parseCaptureKey(SINGSTAR)).toEqual({ deviceId: SINGSTAR, channelIndex: 0 })
  })

  it('keeps a # inside the device id as part of the id (other channels)', () => {
    expect(parseCaptureKey(`${SINGSTAR}#1`)).toEqual({ deviceId: SINGSTAR, channelIndex: 1 })
  })

  it('round-trips a device id that itself ends in #<digits> on every channel', () => {
    for (const channelIndex of [0, 1, 3]) {
      expect(parseCaptureKey(formatCaptureKey('dev#7', channelIndex))).toEqual({ deviceId: 'dev#7', channelIndex })
    }
  })
})
