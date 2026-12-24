// tests/stores/theme-startup.spec.ts
//
// Startup used to apply the legacy store's default and save it, so the theme
// picked in Settings was lost on every restart.

import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useThemeStore } from '~/stores/theme'
import { _internals } from '~/composables/useAdexTheme'

describe('theme at startup', () => {
  beforeEach(() => {
    localStorage.clear()
    _internals.reset()
    document.documentElement.removeAttribute('data-theme')
    setActivePinia(createPinia())
  })

  it('applies the theme saved in Settings', async () => {
    localStorage.setItem('adex-settings', JSON.stringify({ display: { theme: 'red' } }))
    await useThemeStore().initialize()
    expect(document.documentElement.getAttribute('data-theme')).toBe('red')
    expect(document.documentElement.style.getPropertyValue('--accent-rgb')).toBe('204, 0, 34')
  })

  it('falls back to Tron without one', async () => {
    await useThemeStore().initialize()
    expect(document.documentElement.getAttribute('data-theme')).toBe('tron')
  })
})
