// composables/useDebugMode.ts
//
// While Settings → Advanced → Debug mode is on, copy console messages and
// uncaught errors (plugins/errorHandler reports those there) to the backend's debug.log. A packaged app has no console to
// look at. Never log what the user types or what a terminal prints.

import { computed, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import { LogFrontend } from '~/lib/wailsjs/coordinator'

const LEVELS = ['debug', 'log', 'info', 'warn', 'error'] as const

export function describe(value: unknown): string {
  if (value instanceof Error) return value.stack || String(value)
  if (typeof value !== 'object' || value === null) return String(value)
  try {
    return JSON.stringify(value)
  } catch {
    return String(value) // circular
  }
}

export function initDebugMode() {
  const settings = useStorage<{ advanced?: { debugMode?: boolean } }>('adex-settings', {})
  const enabled = computed(() => settings.value?.advanced?.debugMode === true)

  // A failed send must stay silent: logging it would send again.
  const send = (level: string, ...parts: unknown[]) => {
    if (enabled.value) void LogFrontend(level, parts.map(describe).join(' ')).catch(() => undefined)
  }

  for (const level of LEVELS) {
    const original = console[level].bind(console)
    console[level] = (...args: unknown[]) => {
      original(...args)
      send(level === 'log' ? 'info' : level, ...args)
    }
  }
  watch(enabled, (on) => { if (on) send('info', 'Debug mode on', navigator.userAgent) }, { immediate: true })
}
