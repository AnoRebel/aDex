<template>
  <div class="mod-panel mod-geo-globe">
    <div class="section-title">
      <span class="title-left">{{ t('panels.globe.title') }}</span>
      <span class="title-right">{{ t('panels.globe.countries') }}</span>
      <PanelEnlarge @change="onEnlarge" />
    </div>

    <div ref="containerRef" class="globe-container">
      <canvas
        ref="canvasRef"
        class="geo-globe-canvas"
        :tabindex="enlarged ? 0 : undefined"
        :aria-label="t('panels.globe.explore.hint')"
      />
    </div>

    <!-- Same readouts as the classic globe: swapping the projection should
         not cost the user the ISP and connection count. `title` exposes the
         full value when CSS ellipsis-truncates the row. -->
    <GlobeExplorer
      v-if="enlarged"
      v-bind="explorer"
      :home="{ known: geo.lat !== null && geo.lon !== null, coords: endpointLabel, place: locationLabel, isp: ispName }"
      @choose="choose"
    />
    <div v-else class="geo-globe-meta">
      <div class="geo-row">
        <span>{{ t('panels.globe.endpoint') }}</span>
        <span :title="endpointLabel">{{ endpointLabel }}</span>
      </div>
      <div class="geo-row">
        <span>{{ t('panels.globe.location') }}</span>
        <span class="geo-truncate" :title="locationLabel">{{ locationLabel }}</span>
      </div>
      <div v-if="ispName" class="geo-row">
        <span>ISP</span>
        <span class="geo-truncate" :title="ispName">{{ ispName }}</span>
      </div>
      <div class="geo-row">
        <span>{{ t('panels.globe.connections') }}</span>
        <span>{{ activeConnectionCount }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * Country-outline globe — the alternative to the stylised dot-grid globe,
 * selectable in Settings → Theme → Globe style.
 *
 * All rendering happens in a Web Worker against an OffscreenCanvas. The
 * canvas is transferred once at mount and the main thread never draws to it
 * again; this component only measures the DOM (size, theme colour) and posts
 * that state across, because a worker has no DOM of its own.
 *
 * That split is the point: the globe redraws real country geometry, and doing
 * it on the main thread put it in direct competition with the terminal, the
 * charts and input handling. Off-thread, a slow frame here cannot stutter
 * anything else.
 *
 * 2D canvas rather than WebGL: the GPU path has crashed the renderer on this
 * platform, and a slowly rotating outline map does not need it.
 *
 * Geometry is the 110m world atlas (~105 KB), loaded lazily so a user on the
 * classic globe never downloads it.
 */
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useDocumentVisibility, useResizeObserver, useDevicePixelRatio, useStorage } from '@vueuse/core'
import { feature } from 'topojson-client'
import { useGlobeOverlay } from '~/composables/useGlobeOverlay'
import { useGlobePointer } from '~/composables/useGlobePointer'
import GlobeExplorer from '~/components/adex/GlobeExplorer.vue'
import PanelEnlarge from '~/components/adex/PanelEnlarge.vue'
import { toVec } from '~/utils/globeOverlay'
import { useNetworkStore } from '~/stores/network'
import { useI18n } from '~/composables/useI18n'
import { GetSelfGeoIP } from '~/lib/wailsjs/coordinator'

const { t } = useI18n()

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const networkStore = useNetworkStore()
const { pixelRatio } = useDevicePixelRatio()

const geo = ref<{
  lat: number | null
  lon: number | null
  city: string
  country: string
  isp: string
}>({
  lat: null, lon: null, city: '', country: '', isp: '',
})

const ispName = computed(() => geo.value.isp)

// Matches AdexGlobe: the count of connections the network store is tracking.
const activeConnectionCount = computed(() => networkStore.activeConnections?.length ?? 0)

const endpointLabel = computed(() => {
  const { lat, lon } = geo.value
  if (lat === null || lon === null) return '—'
  const ns = lat >= 0 ? 'N' : 'S'
  const ew = lon >= 0 ? 'E' : 'W'
  return `${Math.abs(lat).toFixed(2)}${ns} ${Math.abs(lon).toFixed(2)}${ew}`
})

const locationLabel = computed(() => {
  const { city, country } = geo.value
  // 'Resolving...' rather than a dash, matching the classic globe: the
  // lookup is asynchronous and usually does land.
  return [city, country].filter(Boolean).join(', ') || t('panels.globe.resolving')
})

let worker: Worker | null = null

const { overlay, selected, whereIs, explorer, colours } = useGlobeOverlay(() =>
  geo.value.lat === null || geo.value.lon === null ? null : toVec(geo.value.lat, geo.value.lon))

/** The worker cannot see CSS variables or settings, so it is sent both. Copied
 *  as JSON because reactive objects cannot cross to a worker. */
function pushOverlay() {
  post({ type: 'overlay', overlay: JSON.parse(JSON.stringify(overlay.value)) })
}
watch(overlay, pushOverlay)

const enlarged = ref(false)
function onEnlarge(open: boolean) {
  enlarged.value = open
  if (!open) { selected.value = null; post({ type: 'release' }) }
}
function choose(key: string) {
  selected.value = key
  const at = whereIs(key)
  if (at) post({ type: 'face', at: { x: at.x, y: at.y, z: at.z } })
}
// The worker knows where things are on screen, so it does the picking.
useGlobePointer(canvasRef, enlarged, {
  drag: (dx, dy) => post({ type: 'drag', dx, dy }),
  zoom: factor => post({ type: 'zoom', factor }),
  pick: (x, y) => post({ type: 'pick', x, y }),
})

/** The location lookup asks an outside service; Settings → Network can stop it. */
const networkSettings = useStorage<{ network?: { geoipEnabled?: boolean } }>('adex-settings', {})

function post(msg: Record<string, unknown>) {
  worker?.postMessage(msg)
}

/** Send the container's current CSS size; the worker owns the backing store. */
function pushSize() {
  const el = containerRef.value
  if (!el || !worker) return
  const rect = el.getBoundingClientRect()
  if (rect.width < 8 || rect.height < 8) return
  post({ type: 'resize', width: rect.width, height: rect.height, dpr: pixelRatio.value || 1 })
}

async function refreshGeo() {
  if (networkSettings.value?.network?.geoipEnabled === false) return
  try {
    const raw: any = await GetSelfGeoIP()
    const lat = Number(raw?.latitude ?? raw?.lat)
    const lon = Number(raw?.longitude ?? raw?.lon)
    geo.value = {
      lat: Number.isFinite(lat) ? lat : null,
      lon: Number.isFinite(lon) ? lon : null,
      city: String(raw?.city ?? ''),
      country: String(raw?.country ?? raw?.country_name ?? ''),
      isp: String(raw?.isp ?? raw?.org ?? ''),
    }
  } catch {
    // Geo lookup is decorative; the globe still renders without it.
  }
}

// Suspend while hidden — a render loop nobody can see is wasted work, and
// the worker cannot observe document visibility itself.
const visibility = useDocumentVisibility()
watch(visibility, v => post({ type: 'visibility', visible: v === 'visible' }))

useResizeObserver(containerRef, pushSize)
watch(pixelRatio, pushSize)

onMounted(async () => {
  await nextTick()
  const canvas = canvasRef.value
  const container = containerRef.value
  if (!canvas || !container) return

  const topo = (await import('world-atlas/countries-110m.json')).default as any
  const land = feature(topo, topo.objects.countries) as any

  worker = new Worker(new URL('~/workers/geoGlobe.worker.ts', import.meta.url), { type: 'module' })
  worker.onmessage = (event: MessageEvent<{ picked: string | null }>) => { selected.value = event.data.picked }

  const rect = container.getBoundingClientRect()
  const offscreen = canvas.transferControlToOffscreen()
  worker.postMessage({
    type: 'init',
    canvas: offscreen,
    features: land.features,
    width: rect.width,
    height: rect.height,
    dpr: pixelRatio.value || 1,
    colour: colours.value.accent,
  }, [offscreen])
  pushOverlay()

  void refreshGeo()
})

onUnmounted(() => {
  post({ type: 'dispose' })
  worker?.terminate()
  worker = null
})
</script>

<style scoped>
.geo-globe-canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}

/* Takes whatever the panel has left. The worker draws the largest circle that
   fits, so the box needs no fixed shape. */
.globe-container {
  position: relative;
  width: 100%;
  flex: 1 1 0;
  min-height: 0;
  overflow: hidden;
  margin: 0.3vh 0;
}

.mod-geo-globe {
  display: flex;
  flex-direction: column;
}

/* The readouts are the panel's reason for existing alongside the map; never
   let the globe compress them away. */
.geo-globe-meta {
  flex: 0 0 auto;
  font-size: 1.1vh;
  color: var(--color_accent, rgb(170, 207, 209));
}

.geo-row {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  opacity: max(0.85, var(--faint-floor, 0));
}

.geo-row > span:first-child { opacity: max(0.6, var(--faint-floor, 0)); flex: none; }

/* ISP and location routinely overflow a column this narrow; clip them rather
   than letting the row wrap and shift the panel height. */
.geo-truncate {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  min-width: 0;
}
</style>
