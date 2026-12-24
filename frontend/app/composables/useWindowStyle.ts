import { useStorage } from '@vueuse/core'
import { watch } from 'vue'

/** Opacity bounds in percent. Must match the clamp in the Go settings store. */
export const MIN_WINDOW_OPACITY = 60
export const MAX_WINDOW_OPACITY = 100
export const DEFAULT_WINDOW_OPACITY = 85

/** Whether THIS window was created see-through. The backend says so in the
 *  start URL. The saved setting is not the answer: it can change mid-session,
 *  and clearing the page over a solid window shows a flat colour. */
export function isWindowTranslucent(): boolean {
  return document.documentElement.dataset.window === 'translucent'
}

/** Show a background opacity right away. Has no visible effect on a solid
 *  window, whose styles do not read it. */
export function applyWindowOpacity(percent: unknown): void {
  const n = typeof percent === 'number' && Number.isFinite(percent) ? percent : DEFAULT_WINDOW_OPACITY
  const clamped = Math.min(Math.max(n, MIN_WINDOW_OPACITY), MAX_WINDOW_OPACITY)
  document.documentElement.style.setProperty('--window-opacity', `${clamped}%`)
}

/** Mark a see-through window and keep its opacity in step with Settings.
 *  Runs before the app mounts, because terminals read the mark on creation. */
export function initWindowStyle(search: string = window.location.search): void {
  if (new URLSearchParams(search).get('window') !== 'translucent') return
  document.documentElement.dataset.window = 'translucent'

  const settings = useStorage<{ advanced?: { windowOpacity?: number } }>('adex-settings', {})
  watch(() => settings.value?.advanced?.windowOpacity, applyWindowOpacity, { immediate: true })
}
