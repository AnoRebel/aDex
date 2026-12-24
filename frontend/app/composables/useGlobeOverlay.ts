// composables/useGlobeOverlay.ts
//
// What both globes draw besides the map: open connections by country, whether
// satellites show, and the theme colours a canvas cannot read from CSS itself.

import { computed, ref, shallowRef, watch } from 'vue'
import { useDocumentVisibility, useEventListener, useIntervalFn, useStorage } from '@vueuse/core'
import { GetConnectionTraces, GetSatelliteOrbits } from '~/lib/wailsjs/coordinator'
import { overlayItems, type PlacedSatellite, type Trace, type Vec } from '~/utils/globeOverlay'
import type { Satellite, SatelliteDetails } from '~/utils/realSatellites'

const REFRESH_MS = 5000
const ORBITS_MS = 60 * 60 * 1000
const ORBITS_RETRY_MS = 60 * 1000

/** `home` is the user's own position, or null while it is unknown. */
export function useGlobeOverlay(home: () => Vec | null) {
  const settings = useStorage<{
    display?: { globeConnections?: boolean; globeSatellites?: boolean; globeRealSatellites?: boolean }
  }>('adex-settings', {})
  const showTraces = computed(() => settings.value?.display?.globeConnections ?? true)
  const showSatellites = computed(() => settings.value?.display?.globeSatellites ?? true)
  const real = computed(() => showSatellites.value && (settings.value?.display?.globeRealSatellites ?? false))

  const traces = ref<Trace[]>([])
  async function refresh() {
    try {
      const found = await GetConnectionTraces()
      traces.value = showTraces.value ? (found ?? []).map(c => ({ ...c, addresses: c.addresses ?? [] })) : []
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

  // Real satellites. Until the orbits arrive, or if they cannot, the decorative
  // ones show. The backend keeps the copy and limits the downloads.
  const positions = shallowRef<PlacedSatellite[] | null>(null)
  const satelliteList = shallowRef<Satellite[]>([])
  let place: (() => PlacedSatellite[]) | null = null
  let describe: ((satellite: Satellite) => SatelliteDetails | null) | null = null
  let nextFetch = 0
  async function track() {
    if (Date.now() >= nextFetch) {
      nextFetch = Date.now() + ORBITS_RETRY_MS
      try {
        const [json, orbit] = await Promise.all([GetSatelliteOrbits(), import('~/utils/realSatellites')])
        const orbits = orbit.readOrbits(json)
        satelliteList.value = [...orbits].sort((a, b) => a.name.localeCompare(b.name))
        place = () => orbit.placeSatellites(orbits, new Date())
        describe = satellite => orbit.describeSatellite(satellite, new Date())
        nextFetch = Date.now() + ORBITS_MS
      } catch (error) {
        console.debug('[globe] real satellites unavailable:', error)
      }
    }
    const placed = real.value && place ? place() : []
    positions.value = placed.length ? placed : null
  }
  const tracker = useIntervalFn(track, 1000, { immediate: false, immediateCallback: true })
  watch(() => real.value && visibility.value === 'visible', (on) => {
    if (on) tracker.resume()
    else tracker.pause()
    if (!real.value) { positions.value = null; nextFetch = 0 }
  }, { immediate: true })
  const satellites = computed(() => showSatellites.value && (positions.value ?? true))

  const readColours = () => {
    const style = getComputedStyle(document.documentElement)
    const accent = `rgb(${style.getPropertyValue('--accent-rgb').trim() || '170, 207, 209'})`
    return { accent, satelliteColour: style.getPropertyValue('--globe-satellite').trim() || accent }
  }
  const colours = ref(readColours())
  useEventListener(document, 'theme.changed', () => { colours.value = readColours() })

  // The enlarged globe: what is selected, and the details that change with time.
  const selected = ref<string | null>(null)
  const satelliteDetails = computed(() => {
    // Moves with the positions, once a second.
    if (!positions.value || !selected.value?.startsWith('satellite:')) return null
    const found = satelliteList.value.find(s => `satellite:${s.id}` === selected.value)
    return found && describe ? describe(found) : null
  })
  const overlay = computed(() => ({
    home: home(),
    traces: traces.value,
    satellites: satellites.value,
    selected: selected.value,
    ...colours.value,
  }))
  const whereIs = (key: string) => overlayItems(overlay.value).find(item => item.key === key)?.at ?? null
  const explorer = computed(() => ({
    selected: selected.value,
    traces: traces.value,
    satellites: positions.value ? satelliteList.value : [],
    realSatellites: positions.value !== null,
    satelliteDetails: satelliteDetails.value,
  }))

  return { overlay, selected, whereIs, explorer, colours }
}
