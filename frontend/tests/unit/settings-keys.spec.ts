// tests/unit/settings-keys.spec.ts
//
// Settings are read from the shared store by name, and each reader declares its
// own partial type, so a misspelt name compiles and silently does nothing.
// Check every name the app reads against the ones the backend saves.

import { readFileSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = resolve(import.meta.dirname, '../../..')
const appDir = resolve(root, 'frontend/app')

/** section -> saved keys, from the Go settings model. */
function savedKeys() {
  const go = readFileSync(resolve(root, 'internal/models/ui_settings.go'), 'utf8')
  const sections: Record<string, Set<string>> = {}
  for (const [, name, body] of go.matchAll(/type UI(\w+)Settings struct \{([\s\S]*?)\n\}/g)) {
    sections[name!.toLowerCase()] = new Set([...body!.matchAll(/json:"(\w+)"/g)].map(m => m[1]!))
  }
  return sections
}

describe('settings names', () => {
  it('reads only settings that are saved', () => {
    const saved = savedKeys()
    const read = new RegExp(`\\?\\.(${Object.keys(saved).join('|')})\\?\\.(\\w+)`, 'g')
    const unknown: string[] = []
    let checked = 0
    for (const file of readdirSync(appDir, { recursive: true, encoding: 'utf8' })) {
      if (!/\.(vue|ts)$/.test(file)) continue
      const source = readFileSync(resolve(appDir, file), 'utf8')
      if (!source.includes("'adex-settings'")) continue
      for (const [, section, key] of source.matchAll(read)) {
        checked++
        if (!saved[section!]!.has(key!)) unknown.push(`${file}: ${section}.${key}`)
      }
    }
    expect(checked).toBeGreaterThan(20)
    expect(unknown).toEqual([])
  })
})
