// composables/useGlobeOverlay.ts
//
// What both globes draw besides the map: open connections by country, whether
// satellites show, and the theme colours a canvas cannot read from CSS itself.

import { computed, ref, watch } from 'vue'
import { useDocumentVisibility, useEventListener, useIntervalFn, useStorage } from '@vueuse/core'
import { GetConnectionTraces } from '~/lib/wailsjs/coordinator'
import type { Trace } from '~/utils/globeOverlay'

const REFRESH_MS = 5000

export function useGlobeOverlay() {
  const settings = useStorage<{
    display?: { globeConnections?: boolean; globeSatellites?: boolean }
  }>('adex-settings', {})
  const showTraces = computed(() => settings.value?.display?.globeConnections ?? true)
  const satellites = computed(() => settings.value?.display?.globeSatellites ?? true)

  const traces = ref<Trace[]>([])
  async function refresh() {
    try {
      const found = await GetConnectionTraces()
      traces.value = showTraces.value ? (found ?? []) : []
    } catch {
      traces.value = [] // the services are still starting, or shutting down
    }
  }
  const visibility = useDocumentVisibility()
  const timer = useIntervalFn(refresh, REFRESH_MS, { immediate: false, immediateCallback: true })
  watch(() => showTraces.value && visibility.value === 'visible', (on) => {
    if (on) timer.resume()
    else timer.pause()
    if (!showTraces.value) traces.value = []
  }, { immediate: true })

  const readColours = () => {
    const style = getComputedStyle(document.documentElement)
    const accent = `rgb(${style.getPropertyValue('--accent-rgb').trim() || '170, 207, 209'})`
    return { accent, satelliteColour: style.getPropertyValue('--globe-satellite').trim() || accent }
  }
  const colours = ref(readColours())
  useEventListener(document, 'theme.changed', () => { colours.value = readColours() })

  return { traces, satellites, colours }
}
