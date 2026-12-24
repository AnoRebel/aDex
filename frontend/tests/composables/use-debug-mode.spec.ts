// tests/composables/use-debug-mode.spec.ts

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const LogFrontend = vi.fn((_level: string, _message: string) => Promise.resolve())
vi.mock('~/lib/wailsjs/coordinator', () => ({ LogFrontend }))

async function start(debugMode: boolean) {
  localStorage.setItem('adex-settings', JSON.stringify({ advanced: { debugMode } }))
  vi.resetModules()
  const { initDebugMode } = await import('~/composables/useDebugMode')
  initDebugMode()
}

describe('debug mode', () => {
  const real = { ...console }
  beforeEach(() => {
    Object.assign(console, real)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    LogFrontend.mockClear()
  })

  it('sends nothing while off', async () => {
    await start(false)
    console.warn('quiet')
    expect(LogFrontend).not.toHaveBeenCalled()
  })

  it('sends console messages while on', async () => {
    await start(true)
    LogFrontend.mockClear()
    console.warn('lost', { panel: 'globe' }, new Error('boom'))
    expect(LogFrontend).toHaveBeenCalledOnce()
    const [level, message] = LogFrontend.mock.calls[0]!
    expect(level).toBe('warn')
    expect(message).toMatch(/^lost \{"panel":"globe"\} Error: boom/)
  })

  it('has no terminal input or output to send', () => {
    const app = resolve(import.meta.dirname, '../../app')
    for (const file of ['components/adex/AdexTerminal.vue', 'stores/terminal.ts', 'components/adex/AdexKeyboard.vue']) {
      const source = readFileSync(resolve(app, file), 'utf8').replace(/'[^'\n]*'/g, "''") // names, not messages
      expect(source).not.toMatch(/console\.\w+\([^)]*\b(data|input|payload|raw|bytes)\b/)
    }
  })
})
