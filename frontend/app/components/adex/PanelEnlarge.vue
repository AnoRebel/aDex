<!-- PanelEnlarge.vue — the button in a panel's title that opens the panel large.

     The panel itself becomes a popover: it is never remounted, so its data,
     charts and scroll position carry on. Esc or a click outside closes it. -->
<template>
  <button
    ref="button"
    type="button"
    class="panel-enlarge"
    :aria-expanded="open"
    :aria-label="open ? t('panels.shrink') : t('panels.enlarge')"
    :title="open ? t('panels.shrink') : t('panels.enlarge')"
    @click.stop="toggle"
  >{{ open ? '×' : '⤢' }}</button>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import { useI18n } from '~/composables/useI18n'

const emit = defineEmits<{ change: [open: boolean] }>()
const { t } = useI18n()
const button = ref<HTMLButtonElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const open = ref(false)

function toggle() {
  const el = button.value?.closest<HTMLElement>('.mod-panel, .adex-filesystem')
  if (!el) return
  if (open.value) { el.hidePopover(); return }
  panel.value = el
  el.setAttribute('popover', 'auto')
  el.setAttribute('role', 'dialog')
  el.setAttribute('aria-label', el.querySelector('.section-title, .fs-header-title')?.firstElementChild?.textContent?.trim() || t('panels.enlarge'))
  el.showPopover()
  open.value = true
  emit('change', true)
}

useEventListener(panel, 'toggle', (event: ToggleEvent) => {
  // A menu inside the panel may be a popover of its own.
  if (event.target !== panel.value || event.newState === 'open') return
  for (const name of ['popover', 'role', 'aria-label']) panel.value?.removeAttribute(name)
  open.value = false
  emit('change', false)
})
</script>
