<!-- GlobeExplorer.vue — beside the enlarged globe: details of what is selected,
     and a list of everything on the globe, for finding it and for the keyboard. -->
<template>
  <div class="globe-explorer">
    <section class="ge-card" aria-live="polite">
      <template v-if="details">
        <h3 class="ge-name">{{ details.name }}</h3>
        <dl>
          <div v-for="[label, value] in details.rows" :key="label" class="ge-row">
            <dt>{{ label }}</dt><dd>{{ value }}</dd>
          </div>
        </dl>
      </template>
      <p v-else class="ge-hint">{{ t('panels.globe.explore.hint') }}</p>
    </section>

    <input
      v-model="search"
      type="text"
      class="ge-search"
      :placeholder="t('panels.globe.explore.search')"
      :aria-label="t('panels.globe.explore.search')"
      autocomplete="off"
      spellcheck="false"
      @keydown="onSearchKey"
    />

    <div class="ge-list">
      <template v-for="group in groups" :key="group.title">
        <h4>{{ group.title }} <span>{{ group.items.length }}</span></h4>
        <button
          v-for="item in group.items"
          :key="item.key"
          type="button"
          class="ge-item"
          :aria-pressed="item.key === selected"
          @click="emit('choose', item.key)"
        >
          <span>{{ item.name }}</span><span>{{ item.note }}</span>
        </button>
      </template>
      <p v-if="!realSatellites" class="ge-hint">{{ t('panels.globe.explore.decorative') }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useI18n } from '~/composables/useI18n'
import type { Trace } from '~/utils/globeOverlay'
import type { SatelliteDetails } from '~/utils/realSatellites'

const props = defineProps<{
  /** 'home', 'country:<code>' or 'satellite:<number>'. */
  selected: string | null
  home: { known: boolean; coords: string; place: string; isp: string }
  traces: Trace[]
  satellites: { id: number; name: string }[]
  realSatellites: boolean
  satelliteDetails: SatelliteDetails | null
}>()
const emit = defineEmits<{ choose: [key: string] }>()

const { t, locale } = useI18n()
const search = ref('')

const regions = computed(() => new Intl.DisplayNames([locale.value], { type: 'region' }))
function countryName(code: string): string {
  try { return regions.value.of(code) ?? code } catch { return code }
}

const groups = computed(() => {
  const wanted = search.value.trim().toLowerCase()
  const all = [
    {
      title: t('panels.globe.explore.you'),
      items: props.home.known ? [{ key: 'home', name: props.home.place, note: '' }] : [],
    },
    {
      title: t('panels.globe.connections'),
      items: props.traces.map(c => ({ key: `country:${c.country}`, name: countryName(c.country), note: String(c.count) })),
    },
    {
      title: t('panels.globe.explore.satellites'),
      items: props.satellites.map(s => ({ key: `satellite:${s.id}`, name: s.name, note: '' })),
    },
  ]
  return all
    .map(g => ({ ...g, items: g.items.filter(i => i.name.toLowerCase().includes(wanted)) }))
    .filter(g => g.items.length)
})

const number = (value: number, digits = 0) =>
  value.toLocaleString(locale.value, { maximumFractionDigits: digits, minimumFractionDigits: digits })

const details = computed<{ name: string; rows: [string, string][] } | null>(() => {
  if (props.selected === 'home' && props.home.known) {
    const rows: [string, string][] = [[t('panels.globe.explore.position'), props.home.coords]]
    if (props.home.isp) rows.push(['ISP', props.home.isp])
    return { name: props.home.place, rows }
  }
  const country = props.traces.find(c => `country:${c.country}` === props.selected)
  if (country) {
    return {
      name: countryName(country.country),
      rows: [
        [t('panels.globe.connections'), String(country.count)],
        [t('panels.globe.explore.addresses'), country.addresses.join('\n')],
      ],
    }
  }
  const s = props.satelliteDetails
  if (!s) return null
  return {
    name: s.name,
    rows: [
      [t('panels.globe.explore.catalogue'), String(s.id)],
      [t('panels.globe.explore.altitude'), `${number(s.altitude)} km`],
      [t('panels.globe.explore.speed'), `${number(s.speed, 1)} km/s`],
      [t('panels.globe.explore.position'), formatCoords(s.latitude, s.longitude)],
      [t('panels.globe.explore.period'), `${number(s.period)} min`],
      [t('panels.globe.explore.inclination'), `${number(s.inclination, 1)}°`],
    ],
  }
})

function formatCoords(lat: number, lon: number): string {
  return `${Math.abs(lat).toFixed(2)}${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(2)}${lon >= 0 ? 'E' : 'W'}`
}

/** Keep typing here from reaching app shortcuts, but let Esc close the panel. */
function onSearchKey(event: KeyboardEvent) {
  if (event.key !== 'Escape' && !event.ctrlKey) event.stopPropagation()
}
</script>

<style scoped>
.globe-explorer {
  display: flex;
  flex-direction: column;
  gap: 1vh;
  min-height: 0;
  font-size: clamp(12px, 1.4vh, 18px);
}
.ge-card {
  min-height: 11em;
  padding: 0.8em;
  border: var(--border_width) solid rgba(var(--accent-rgb), 0.3);
  background: rgba(var(--accent-rgb), 0.05);
}
.ge-name { font-size: 1.2em; margin-bottom: 0.4em; }
.ge-row { display: flex; justify-content: space-between; gap: 1em; line-height: 1.5; }
.ge-row dt { text-transform: uppercase; opacity: max(0.7, var(--faint-floor, 0)); flex: none; }
.ge-row dd { text-align: right; white-space: pre-line; overflow-wrap: anywhere; max-height: 9em; overflow-y: auto; }
.ge-hint { opacity: max(0.7, var(--faint-floor, 0)); line-height: 1.5; }
.ge-search {
  padding: 0.5em 0.7em;
  background: transparent;
  color: inherit;
  font: inherit;
  border: var(--border_width) solid rgba(var(--accent-rgb), 0.4);
}
.ge-list { flex: 1 1 0; min-height: 0; overflow-y: auto; scrollbar-width: thin; scrollbar-color: rgba(var(--accent-rgb), 0.25) transparent; }
.ge-list h4 { margin: 0.8em 0 0.3em; letter-spacing: 0.1em; opacity: max(0.7, var(--faint-floor, 0)); text-transform: uppercase; }
.ge-item {
  display: flex;
  justify-content: space-between;
  gap: 1em;
  width: 100%;
  padding: 0.3em 0.6em;
  text-align: left;
  color: inherit;
  cursor: pointer;
}
.ge-item:hover { background: rgba(var(--accent-rgb), 0.1); }
.ge-item[aria-pressed='true'] { background: rgba(var(--accent-rgb), 0.25); }
.ge-item:focus-visible, .ge-search:focus-visible { outline: 1px solid var(--accent); outline-offset: -1px; }
</style>
