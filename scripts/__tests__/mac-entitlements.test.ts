// @vitest-environment node
import fs from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import yaml from 'js-yaml'

const ROOT = path.resolve(__dirname, '..', '..')
const config = yaml.load(fs.readFileSync(path.join(ROOT, 'electron-builder.yml'), 'utf8')) as {
  mac: { hardenedRuntime?: boolean; entitlements?: string; entitlementsInherit?: string }
}

// Under the hardened runtime, macOS refuses microphone access without ever
// showing its prompt -- and never lists the app under Privacy & Security >
// Microphone -- unless the signature carries the audio-input entitlement.
describe('macOS entitlements', () => {
  it('grants microphone access to the hardened-runtime app and its helpers', () => {
    expect(config.mac.hardenedRuntime).toBe(true)
    for (const key of ['entitlements', 'entitlementsInherit'] as const) {
      const file = config.mac[key]
      expect(file, `mac.${key}`).toBeTruthy()
      const plist = fs.readFileSync(path.join(ROOT, file!), 'utf8')
      expect(plist).toMatch(/<key>com\.apple\.security\.device\.audio-input<\/key>\s*<true\/>/)
      // Electron itself needs these under the hardened runtime (electron-builder's defaults).
      expect(plist).toContain('com.apple.security.cs.allow-jit')
      expect(plist).toContain('com.apple.security.cs.allow-unsigned-executable-memory')
    }
  })
})
