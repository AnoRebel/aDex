<template>
  <UApp>
    <div id="adex-app">
      <NuxtPage />
    </div>
  </UApp>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useThemeStore } from '~/stores/theme'
import { useSettingsPersistence } from '~/composables/useSettingsPersistence'

const themeStore = useThemeStore()
const settingsPersistence = useSettingsPersistence()

onMounted(async () => {
  // Pull persisted settings off disk into the localStorage cache
  // BEFORE anything reads it. The theme store (and every settings
  // panel) reads `adex-settings`; if we hydrated after theme init the
  // first paint would use the stale cache, then visibly snap to the
  // persisted theme. Awaiting here keeps boot a single coherent state.
  try {
    await settingsPersistence.init()
  } catch (e) {
    console.warn('Settings persistence init warning:', e)
  }

  try {
    await themeStore.initialize()
  } catch (e) {
    console.warn('Theme initialization warning:', e)
  }
})

useHead({
  title: 'aDex',
  meta: [
    { name: 'description', content: 'A modern science fiction desktop environment' },
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
  ],
  link: [{ rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }],
})
</script>

<style>
/* The root container fills the viewport. All layout is handled by
   pages/index.vue and main.css -- no header, footer, or scrolling here. */
#adex-app {
  width: 100dvw;
  height: 100dvh;
  overflow: hidden;
}
</style>
