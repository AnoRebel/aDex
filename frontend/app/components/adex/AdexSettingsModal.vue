<template>
  <Transition name="settings-modal">
    <div v-if="modelValue" class="settings-overlay" @click.self="handleOverlayClick">
      <div
        ref="modalRef"
        class="settings-modal"
        :style="modalStyle"
      >
        <!-- Header — doubles as the drag handle. -->
        <div class="settings-header" @pointerdown="startDrag">
          <div class="settings-header-title">
            <span class="settings-header-bracket">[</span>
            {{ t('settings.title') }}
            <span class="settings-header-bracket">]</span>
          </div>
          <button class="settings-close-btn" @click="cancel" :title="t('settings.closeTitle')">
            X
          </button>
        </div>

        <!-- Body: sidebar + content -->
        <div class="settings-body">
          <!-- Category Sidebar -->
          <div class="settings-sidebar">
            <div
              v-for="cat in categories"
              :key="cat.id"
              class="settings-sidebar-item"
              :class="{ active: activeCategory === cat.id }"
              @click="activeCategory = cat.id"
            >
              <span class="sidebar-marker">{{ activeCategory === cat.id ? '>' : ' ' }}</span>
              {{ t(`settings.categories.${cat.id}`) }}
            </div>
          </div>

          <!-- Settings Content -->
          <div class="settings-content">
            <!-- SHELL -->
            <div v-if="activeCategory === 'terminal'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.terminal.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.terminal.shellPath') }}</label>
                <input
                  v-model="localSettings.shell.path"
                  type="text"
                  class="settings-input"
                  :placeholder="shellPlaceholder"
                  @change="onShellPathChange"
                />
                <p class="settings-hint">
                  {{ t('settings.terminal.shellPathHint') }}
                </p>
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.terminal.shellArgs') }}</label>
                <input
                  v-model="localSettings.shell.args"
                  type="text"
                  class="settings-input"
                  placeholder="--login"
                />
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.terminal.workingDirectory') }}</label>
                <input
                  v-model="localSettings.shell.workingDirectory"
                  type="text"
                  class="settings-input"
                  placeholder="/"
                />
              </div>
            </div>

            <!-- THEME -->
            <div v-if="activeCategory === 'theme'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.theme.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.theme.themeCount', { count: themeIndex.length }) }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.theme"
                  :items="themeMenuItems"
                  value-key="id"
                  label-key="displayName"
                  :search-input="{ placeholder: t('settings.theme.searchThemes') }"
                  class="settings-select"
                  @update:model-value="onThemeApply"
                />
                <p class="settings-hint">
                  {{ t('settings.theme.themeHint') }}
                </p>
              </div>

              <!-- Layout preset override — independent of theme.
                   Each layout maps to a CSS file in assets/css/layouts/.
                   `theme` (the default option here) means "follow the
                   theme's bundled layout choice" so eDex-themed presets
                   like tron-disrupted automatically pick `disrupted`. -->
              <div class="settings-field">
                <label class="settings-label">{{ t('settings.theme.layoutPreset') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.layout"
                  :items="layoutItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                  @update:model-value="persistCurrentSettings"
                />
                <p class="settings-hint">
                  <strong>{{ t('settings.theme.layoutHints.themeDefaultName') }}</strong> {{ t('settings.theme.layoutHints.themeDefault') }}<br/>
                  <strong>{{ t('settings.theme.layoutHints.defaultName') }}</strong> {{ t('settings.theme.layoutHints.default') }}<br/>
                  <strong>Disrupted</strong> {{ t('settings.theme.layoutHints.disrupted') }}<br/>
                  <strong>Notype</strong> {{ t('settings.theme.layoutHints.notype') }}<br/>
                  <strong>Fulltype</strong> {{ t('settings.theme.layoutHints.fulltype') }}<br/>
                  <strong>{{ t('settings.theme.layoutHints.terminalFocusName') }}</strong> {{ t('settings.theme.layoutHints.terminalFocus') }}<br/>
                  <strong>Typeleft</strong> {{ t('settings.theme.layoutHints.typeleft') }}<br/>
                  <strong>Colorfilter</strong> {{ t('settings.theme.layoutHints.colorfilter') }}
                </p>
                <p class="settings-hint">
                  <RichText
                    :msg="t('settings.theme.customLayoutsHint')"
                    :values="{
                      title: ['strong', t('settings.theme.customLayoutsTitle')],
                      path: ['code', customLayoutsPath || 'layouts.json'],
                      id: ['code', 'id'],
                      regions: ['code', 'regions'],
                      left: ['code', 'left'],
                      centre: ['code', 'centre'],
                      right: ['code', 'right'],
                      bottom: ['code', 'bottom'],
                    }"
                  />
                  <span v-if="customLayoutEngine.layouts.value.length">
                    <br/>{{ t('settings.theme.customLayoutsLoaded', { count: customLayoutEngine.layouts.value.length }) }}
                  </span>
                </p>
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.display.language') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.language"
                  :items="languageItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                  data-testid="settings-language"
                  @update:model-value="persistCurrentSettings"
                />
              </div>

              <!-- Globe rendering style. Two genuinely different panels,
                   not a cosmetic toggle: the classic globe is the stylised
                   dot grid, the geo one projects real country outlines. -->
              <div class="settings-field">
                <label class="settings-label">{{ t('settings.theme.globeStyle') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.globeStyle"
                  :items="globeStyleItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                  @update:model-value="persistCurrentSettings"
                />
                <p class="settings-hint">
                  <strong>{{ t('settings.theme.globeClassicName') }}</strong> {{ t('settings.theme.globeClassicHint') }}<br/>
                  <strong>{{ t('settings.theme.globeGeoName') }}</strong> {{ t('settings.theme.globeGeoHint') }}
                </p>
                <p class="settings-hint">
                  {{ t('settings.theme.globePerfHint') }}
                </p>
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.theme.globeConnections') }}</label>
                <USwitch
                  v-model="localSettings.display.globeConnections"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.theme.globeConnections')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.theme.globeConnectionsHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.theme.globeSatellites') }}</label>
                <USwitch
                  v-model="localSettings.display.globeSatellites"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.theme.globeSatellites')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.theme.globeSatellitesHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.theme.globeRealSatellites') }}</label>
                <USwitch
                  v-model="localSettings.display.globeRealSatellites"
                  size="md"
                  color="primary"
                  :disabled="!localSettings.display.globeSatellites"
                  :aria-label="t('settings.theme.globeRealSatellites')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.theme.globeRealSatellitesHint') }}
              </p>

              <!-- Terminal palette. Merged in from what used to be its own
                   COLOR SCHEME panel: two controls did not justify a separate
                   section, and the palette is part of theming. -->
              <div class="settings-section-title" style="margin-top: 1.2rem;">
                {{ t('settings.theme.paletteTitle') }}
              </div>


              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.theme.useThemeColors') }}</label>
                <USwitch
                  v-model="useThemeColors"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.theme.useThemeColors')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.theme.useThemeColorsHint') }}
              </p>

              <div v-if="!useThemeColors" class="settings-field">
                <label class="settings-label">{{ t('settings.theme.scheme') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="selectedColorScheme"
                  :items="colorSchemeItems"
                  value-key="id"
                  label-key="label"
                  :search-input="{ placeholder: t('settings.theme.searchSchemes') }"
                  class="settings-select"
                  @update:model-value="onColorSchemeApply"
                />
              </div>
            </div>

            <!-- KEYBOARD -->
            <div v-if="activeCategory === 'keyboard'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.keyboard.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.keyboard.layoutCount', { count: kbIndex.length }) }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.keyboardLayout"
                  :items="kbMenuItems"
                  value-key="id"
                  label-key="displayName"
                  :search-input="{ placeholder: t('settings.keyboard.searchLayouts') }"
                  class="settings-select"
                  @update:model-value="onKeyboardLayoutApply"
                />
                <p class="settings-hint">
                  {{ t('settings.keyboard.hint') }}
                </p>
              </div>
            </div>

            <!-- FONT -->
            <div v-if="activeCategory === 'font'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.font.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.font.terminalFontSize', { size: localSettings.display.terminalFontSize }) }}</label>
                <input
                  v-model.number="localSettings.display.terminalFontSize"
                  type="range"
                  class="settings-slider"
                  min="8"
                  max="24"
                  step="1"
                />
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.font.terminalFontFamily') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.fontFamily"
                  :items="fontFamilyItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                />
                <p class="settings-hint">
                  {{ t('settings.font.terminalFontHint') }}
                </p>
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.font.uiFontFamily') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.display.uiFontFamily"
                  :items="uiFontFamilyItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                  @update:model-value="onUiFontApply"
                />
                <p class="settings-hint">
                  <RichText
                    :msg="t('settings.font.uiFontHint')"
                    :values="{ themeDefault: ['strong', t('settings.font.themeDefault')] }"
                  />
                </p>
              </div>
            </div>

            <!-- NETWORK -->
            <div v-if="activeCategory === 'network'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.network.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">
                  {{ t('settings.network.adapter') }}
                  <span v-if="adapterItems.length <= 1" class="settings-hint" style="opacity:0.5">
                    {{ t('settings.network.noAdapters') }}
                  </span>
                </label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.network.adapter"
                  :items="adapterItems"
                  value-key="id"
                  label-key="label"
                  class="settings-select"
                />
                <p class="settings-hint">
                  {{ t('settings.network.adapterHint') }}
                </p>
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.network.pingTarget') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="pingTargetPreset"
                  :items="pingTargetPresetItems"
                  value-key="id"
                  label-key="label"
                  class="settings-select"
                />
                <p class="settings-hint">
                  {{ t('settings.network.pingHint') }}
                </p>
              </div>

              <div v-if="pingTargetPreset === 'custom'" class="settings-field">
                <label class="settings-label">{{ t('settings.network.customPing') }}</label>
                <input
                  v-model="localSettings.network.pingTarget"
                  type="text"
                  class="settings-input"
                  placeholder="example.com:443"
                />
              </div>

              <div class="settings-field">
                <label class="settings-label">
                  {{ t('settings.network.pingCadence', { seconds: formatSeconds(localSettings.network.pingIntervalMs, 2000) }) }}
                </label>
                <input
                  v-model.number="localSettings.network.pingIntervalMs"
                  type="range"
                  class="settings-slider"
                  min="1000"
                  max="30000"
                  step="500"
                />
                <p class="settings-hint">
                  {{ t('settings.network.pingCadenceHint') }}
                </p>
              </div>

              <div class="settings-field">
                <label class="settings-label">
                  {{ t('settings.network.trafficCadence', { seconds: formatSeconds(localSettings.network.trafficIntervalMs, 1000) }) }}
                </label>
                <input
                  v-model.number="localSettings.network.trafficIntervalMs"
                  type="range"
                  class="settings-slider"
                  min="250"
                  max="5000"
                  step="250"
                />
                <p class="settings-hint">
                  {{ t('settings.network.trafficCadenceHint') }}
                </p>
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.network.geoip') }}</label>
                <USwitch
                  v-model="localSettings.network.geoipEnabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.network.geoip')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.network.geoipHint') }}
              </p>

              <div v-if="localSettings.network.geoipEnabled" class="settings-field">
                <label class="settings-label">{{ t('settings.network.geoipEndpoint') }}</label>
                <input
                  v-model="localSettings.network.geoipEndpoint"
                  type="text"
                  class="settings-input"
                  placeholder="https://geo.kamero.ai/api/geo"
                />
                <p class="settings-hint">
                  {{ t('settings.network.geoipEndpointHint') }}
                </p>
              </div>
            </div>

            <!-- SECURITY -->
            <div v-if="activeCategory === 'security'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.security.title') }}</div>
              <p class="settings-hint">
                {{ t('settings.security.intro') }}
              </p>
              <p class="settings-hint" style="opacity: 0.75;">
                {{ t('settings.security.validation') }}
              </p>
              <div class="settings-field">
                <label class="settings-label">
                  {{ lockConfigured ? t('settings.security.sessionLockEnabled') : t('settings.security.sessionLockNotSet') }}
                </label>
                <input
                  v-model="lockCurrent"
                  type="password"
                  class="settings-input"
                  :placeholder="lockConfigured ? t('settings.security.currentPassphrase') : t('settings.security.notRequired')"
                  autocomplete="off"
                />
                <input
                  v-model="lockNext"
                  type="password"
                  class="settings-input"
                  style="margin-top: 0.4rem;"
                  :placeholder="t('settings.security.newPassphrase')"
                  autocomplete="off"
                />
                <p v-if="lockMessage" class="settings-hint" :style="{ color: lockError ? '#ff6b6b' : undefined }">
                  {{ lockMessage }}
                </p>
                <div style="display: flex; gap: 0.5rem; margin-top: 0.5rem;">
                  <button type="button" class="settings-btn" @click="applyLockPassphrase">
                    {{ lockConfigured ? t('settings.security.changePassphrase') : t('settings.security.setPassphrase') }}
                  </button>
                  <button
                    v-if="lockConfigured"
                    type="button"
                    class="settings-btn"
                    @click="removeLock"
                  >{{ t('settings.security.removeLock') }}</button>
                </div>
                <p class="settings-hint">
                  <RichText
                    :msg="t('settings.security.lockHint')"
                    :values="{ keys: ['kbd', 'Ctrl + Shift + L'] }"
                  />
                </p>
              </div>

              <div v-if="lockConfigured" class="settings-field">
                <label class="settings-label">{{ t('settings.security.autoLock') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="lockIdleTimeout"
                  :items="lockIdleItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                  @update:model-value="applyIdleTimeout"
                />
              </div>
            </div>

            <!-- AUDIO -->
            <div v-if="activeCategory === 'audio'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.audio.title') }}</div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.enable') }}</label>
                <USwitch
                  v-model="localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.enableAria')"
                  @update:model-value="onAudioEnabledChange"
                />
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.audio.masterVolume', { volume: localSettings.audio.volume }) }}</label>
                <input
                  v-model.number="localSettings.audio.volume"
                  type="range"
                  class="settings-slider"
                  min="0"
                  max="100"
                  step="1"
                  :disabled="!localSettings.audio.enabled"
                  @input="onMasterVolumeInput"
                />
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.audio.soundpack') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.audio.soundpack"
                  :items="audioPackItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                  :disabled="!localSettings.audio.enabled"
                  @update:model-value="onSoundpackChange"
                />
                <p class="settings-hint">
                  <RichText
                    :msg="t('settings.audio.soundpackHint')"
                    :values="{ edex: ['strong', 'edex'], synth: ['strong', 'synth'] }"
                  />
                </p>
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.muteBackground') }}</label>
                <USwitch
                  v-model="localSettings.audio.muteInBackground"
                  :disabled="!localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.muteBackgroundAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.boot') }}</label>
                <USwitch
                  v-model="localSettings.audio.boot"
                  :disabled="!localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.bootAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.audio.bootHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.shutdown') }}</label>
                <USwitch
                  v-model="localSettings.audio.shutdown"
                  :disabled="!localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.shutdownAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.audio.shutdownHint') }}
              </p>

              <!-- Per-category audio toggles. Each maps to a CueCategory
                   in useAdexAudio (keyboard, destructive, interface) so
                   the user can silence one class of cue without losing
                   the others. System-category cues (boot/shutdown
                   splash, alarms) are governed by the boot/shutdown
                   toggles above. -->
              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.keyboard') }}</label>
                <USwitch
                  v-model="localSettings.audio.categoryKeyboard"
                  :disabled="!localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.keyboardAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.audio.keyboardHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.destructive') }}</label>
                <USwitch
                  v-model="localSettings.audio.categoryDestructive"
                  :disabled="!localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.destructiveAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.audio.destructiveHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.audio.interface') }}</label>
                <USwitch
                  v-model="localSettings.audio.categoryInterface"
                  :disabled="!localSettings.audio.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.audio.interfaceAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.audio.interfaceHint') }}
              </p>
            </div>

            <!-- SYSTEM -->
            <!-- KEYBINDS -->
            <div v-if="activeCategory === 'keybinds'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.keybinds.title') }}</div>
              <p class="settings-hint">
                {{ t('settings.keybinds.hint') }}
              </p>

              <div class="keybind-list">
                <div v-for="bind in KEYBINDS" :key="bind.action" class="keybind-row">
                  <span class="keybind-action">{{ t(`settings.keybinds.actions.${bind.action}`) }}</span>
                  <kbd class="keybind-keys">{{ bind.keys }}</kbd>
                </div>
              </div>

              <p class="settings-hint" style="opacity: 0.55;">
                {{ t('settings.keybinds.fixedHint') }}
              </p>
            </div>

            <!-- MODULES -->
            <div v-if="activeCategory === 'modules'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.modules.title') }}</div>
              <p class="settings-hint">
                {{ t('settings.modules.hint') }}
              </p>

              <div v-for="region in (['left','right','bottom'] as const)" :key="region" class="settings-field">
                <label class="settings-label">{{ t(`settings.modules.regions.${region}`) }}</label>
                <div class="module-list">
                  <div
                    v-for="(mod, idx) in modulesEngine.allIn(region)"
                    :key="mod.id"
                    class="module-row"
                    :class="{ 'module-hidden': modulesEngine.isHidden(mod.id) }"
                  >
                    <USwitch
                      :model-value="!modulesEngine.isHidden(mod.id)"
                      size="sm"
                      color="primary"
                      :aria-label="t('settings.modules.show', { name: mod.label })"
                      @update:model-value="(v: boolean) => modulesEngine.setHidden(mod.id, !v)"
                    />
                    <span class="module-name">{{ mod.label }}</span>
                    <button
                      type="button"
                      class="module-move"
                      :disabled="idx === 0"
                      :title="t('settings.modules.moveUp')"
                      @click="modulesEngine.move(mod.id, -1)"
                    >▲</button>
                    <button
                      type="button"
                      class="module-move"
                      :disabled="idx === modulesEngine.allIn(region).length - 1"
                      :title="t('settings.modules.moveDown')"
                      @click="modulesEngine.move(mod.id, 1)"
                    >▼</button>
                  </div>
                </div>
              </div>

              <button type="button" class="settings-btn" @click="modulesEngine.reset()">
                {{ t('settings.modules.reset') }}
              </button>
            </div>

            <div v-if="activeCategory === 'system'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.system.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.system.openIn') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.system.initialCwd"
                  :items="initialCwdItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                />
                <p class="settings-hint">
                  <RichText
                    :msg="t('settings.system.cwdHint')"
                    :values="{
                      home: ['strong', t('settings.system.homeName')],
                      homePath: startupPaths.home || '~',
                      launch: ['strong', t('settings.system.cwdLaunch')],
                      cwdPath: startupPaths.cwd || '/',
                    }"
                  />
                </p>
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.system.clockFormat') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="localSettings.system.clockFormat"
                  :items="clockFormatItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  class="settings-select"
                />
              </div>

              <!-- Ping Address moved to Settings → Network → Ping Target
                   (where the live netstat panel reads from). The
                   System-tab row was a stub bound to a field that
                   wasn't in SettingsData defaults — typing into it
                   created an orphan localSettings.system.pingAddress
                   property that nothing read. Removed entirely. -->


              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.system.bootAnimation') }}</label>
                <USwitch
                  v-model="localSettings.system.bootAnimation"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.system.bootAnimationAria')"
                />
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.system.grid') }}</label>
                <USwitch
                  v-model="localSettings.system.gridBackground"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.system.gridAria')"
                />
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.system.performance') }}</label>
                <USwitch
                  v-model="localSettings.system.performanceMode"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.system.performanceAria')"
                />
              </div>
            </div>

            <!-- ADVANCED -->
            <div v-if="activeCategory === 'advanced'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.advanced.title') }}</div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.nointro') }}</label>
                <USwitch
                  v-model="localSettings.advanced.nointro"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.nointro')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                <RichText
                  :msg="t('settings.advanced.nointroHint')"
                  :values="{ flag: ['code', '--nointro'] }"
                />
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.windowed') }}</label>
                <USwitch
                  v-model="localSettings.advanced.allowWindowedMode"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.windowedAria')"
                />
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.fullscreen') }}</label>
                <USwitch
                  v-model="localSettings.advanced.forceFullscreen"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.fullscreenAria')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.fullscreenHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.notifications') }}</label>
                <USwitch
                  v-model="localSettings.advanced.notifications"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.notificationsAria')"
                  @update:model-value="onNotificationsToggle"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.notificationsHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.disableGpu') }}</label>
                <USwitch
                  v-model="localSettings.advanced.disableGpu"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.disableGpuAria')"
                />
              </div>
              <p class="settings-hint">
                <strong>{{ t('settings.advanced.disableGpuWarning') }}</strong> {{ t('settings.advanced.disableGpuHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.frameless') }}</label>
                <USwitch
                  v-model="localSettings.advanced.frameless"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.framelessAria')"
                  @update:model-value="onFramelessApply"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.framelessHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.translucent') }}</label>
                <USwitch
                  v-model="localSettings.advanced.translucent"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.translucent')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.translucentHint') }}
              </p>

              <template v-if="localSettings.advanced.translucent">
                <div class="settings-field">
                  <label class="settings-label" for="window-opacity">{{ t('settings.advanced.windowOpacity', { percent: localSettings.advanced.windowOpacity }) }}</label>
                  <input
                    id="window-opacity"
                    v-model.number="localSettings.advanced.windowOpacity"
                    type="range"
                    class="settings-slider"
                    :min="MIN_WINDOW_OPACITY"
                    :max="MAX_WINDOW_OPACITY"
                    step="1"
                    @input="onWindowOpacityInput"
                  />
                </div>

                <div class="settings-field settings-field-toggle">
                  <label class="settings-label">{{ t('settings.advanced.windowBlur') }}</label>
                  <USwitch
                    v-model="localSettings.advanced.windowBlur"
                    size="md"
                    color="primary"
                    :aria-label="t('settings.advanced.windowBlur')"
                    @update:model-value="onWindowBlurApply"
                  />
                </div>
                <p class="settings-hint">
                  {{ blurIsLive ? t('settings.advanced.windowBlurLiveHint') : t('settings.advanced.windowBlurHint') }}
                </p>
              </template>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.hideDotfiles') }}</label>
                <USwitch
                  v-model="localSettings.advanced.hideDotfiles"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.hideDotfilesAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.listView') }}</label>
                <USwitch
                  v-model="localSettings.advanced.fsListView"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.listViewAria')"
                  @update:model-value="persistCurrentSettings"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.listViewHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.webgl') }}</label>
                <USwitch
                  v-model="localSettings.advanced.terminalWebgl"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.webglAria')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.webglHint') }}
              </p>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.advanced.debugMode') }}</label>
                <USwitch
                  v-model="localSettings.advanced.debugMode"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.advanced.debugMode')"
                />
              </div>
              <p class="settings-hint">
                {{ t('settings.advanced.debugModeHint', { path: debugLogPath }) }}
              </p>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.advanced.scrollback', { lines: localSettings.advanced.scrollback }) }}</label>
                <input
                  v-model.number="localSettings.advanced.scrollback"
                  type="range"
                  class="settings-slider"
                  min="500"
                  max="50000"
                  step="500"
                />
              </div>
            </div>

            <!-- UPDATES -->
            <div v-if="activeCategory === 'updates'" class="settings-section">
              <div class="settings-section-title">{{ t('settings.updates.title') }}</div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.updates.currentVersion') }}</label>
                <div class="settings-readonly">{{ updates.currentVersion.value }}</div>
              </div>

              <div v-if="updates.release.value" class="settings-field">
                <label class="settings-label">{{ t('settings.updates.latestRelease') }}</label>
                <div class="settings-readonly">
                  {{ updates.release.value.version }}
                  <span v-if="updates.hasUpdate.value" class="settings-readonly-tag settings-readonly-tag-new">
                    {{ t('settings.updates.updateAvailable') }}
                  </span>
                  <span v-else class="settings-readonly-tag">{{ t('settings.updates.skipped') }}</span>
                </div>
              </div>
              <div v-else-if="updates.phase.value === 'up-to-date'" class="settings-field">
                <label class="settings-label">{{ t('settings.updates.latestRelease') }}</label>
                <div class="settings-readonly">
                  {{ updates.currentVersion.value }}
                  <span class="settings-readonly-tag">{{ t('settings.updates.upToDate') }}</span>
                </div>
              </div>

              <div v-if="updates.info.value && !updates.info.value.available" class="settings-field">
                <label class="settings-label">{{ t('settings.updates.unavailable') }}</label>
                <div class="settings-readonly settings-readonly-err">{{ updates.info.value.reason }}</div>
              </div>
              <div v-else-if="updates.info.value && !updates.info.value.canSelfUpdate" class="settings-field">
                <label class="settings-label">{{ t('settings.updates.selfUpdateUnavailable') }}</label>
                <div class="settings-readonly">{{ updates.info.value.selfUpdateReason }}</div>
                <p class="settings-hint">
                  {{ t('settings.updates.selfUpdateHint') }}
                </p>
              </div>

              <div v-if="updates.state.value.lastChecked" class="settings-field">
                <label class="settings-label">{{ t('settings.updates.lastChecked') }}</label>
                <div class="settings-readonly">{{ formatLastChecked(updates.state.value.lastChecked) }}</div>
              </div>

              <div v-if="updates.state.value.lastError" class="settings-field">
                <label class="settings-label">{{ t('settings.updates.lastError') }}</label>
                <div class="settings-readonly settings-readonly-err">
                  {{ updates.state.value.lastError }}
                </div>
              </div>

              <div class="settings-field settings-field-toggle">
                <label class="settings-label">{{ t('settings.updates.autoCheck') }}</label>
                <USwitch
                  v-model="updates.settings.value.enabled"
                  size="md"
                  color="primary"
                  :aria-label="t('settings.updates.autoCheckAria')"
                />
              </div>

              <div class="settings-field">
                <label class="settings-label">{{ t('settings.updates.frequency') }}</label>
                <USelectMenu
                  variant="none"
                  color="neutral"
                  v-model="updates.settings.value.interval"
                  :items="updateIntervalItems"
                  value-key="id"
                  label-key="label"
                  :search-input="false"
                  :disabled="!updates.settings.value.enabled"
                  class="settings-select"
                />

                <p class="settings-hint">
                  {{ t('settings.updates.frequencyHint', { manual: t('settings.updates.intervals.manual'), checkNow: t('settings.updates.checkNow') }) }}
                </p>
              </div>

              <div class="settings-field">
                <button
                  type="button"
                  class="settings-btn settings-btn-secondary"
                  :disabled="updates.checking.value"
                  @click="checkForUpdatesNow"
                >
                  {{ updates.checking.value ? t('settings.updates.checking') : t('settings.updates.checkNow') }}
                </button>
                <button
                  v-if="updates.hasUpdate.value"
                  type="button"
                  class="settings-btn settings-btn-primary"
                  style="margin-left: 0.5vw"
                  @click="showUpdateModalFromSettings"
                >
                  {{ t('settings.updates.viewUpdate') }}
                </button>
              </div>

              <div v-if="updates.settings.value.skippedVersions.length > 0" class="settings-field">
                <label class="settings-label">
                  {{ t('settings.updates.skippedVersions', { count: updates.settings.value.skippedVersions.length }) }}
                </label>
                <div class="settings-readonly">
                  {{ updates.settings.value.skippedVersions.join(', ') }}
                </div>
                <button
                  type="button"
                  class="settings-btn settings-btn-secondary"
                  style="margin-top: 0.4vh"
                  @click="updates.unskipAll()"
                >
                  {{ t('settings.updates.clearSkip') }}
                </button>
                <p class="settings-hint">
                  {{ t('settings.updates.clearSkipHint') }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer: action buttons -->
        <!-- Resize grip: bottom-right corner. -->
        <div
          class="settings-resize-grip"
          :title="t('settings.resizeGrip')"
          @pointerdown="startResize"
        />

        <div class="settings-footer">
          <button class="settings-btn settings-btn-secondary" @click="resetToDefaults">
            {{ t('settings.resetDefaults') }}
          </button>
          <div class="settings-footer-spacer" />
          <button class="settings-btn settings-btn-secondary" @click="cancel">
            {{ t('settings.cancel') }}
          </button>
          <button class="settings-btn settings-btn-primary" @click="save">
            {{ t('settings.save') }}
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup lang="ts">
import { ref, reactive, watch, computed, onMounted, h, type FunctionalComponent } from 'vue'
import { useStorage, useDebounceFn, useEventListener } from '@vueuse/core'
import { useI18n } from '~/composables/useI18n'
import { useAdexTheme } from '~/composables/useAdexTheme'
import { useCustomLayouts } from '~/composables/useCustomLayouts'
import { useModules } from '~/composables/useModules'
import { WindowRuntime } from '~/lib/wailsjs/runtime'
import * as WindowStyle from '../../../bindings/aDex/internal/services/windowstyle/service.js'
import {
  applyWindowOpacity,
  DEFAULT_WINDOW_OPACITY,
  MAX_WINDOW_OPACITY,
  MIN_WINDOW_OPACITY,
} from '~/composables/useWindowStyle'
import { useAdexKeyboard } from '~/composables/useAdexKeyboard'
import { useAdexAudio } from '~/composables/useAdexAudio'
import { useUpdateChecker } from '~/composables/useUpdateChecker'
import { useNetworkStore } from '~/stores/network'
import { format as formatDateFn, isValid as isValidDate } from 'date-fns'
import type { AdexThemeIndexEntry } from '~/types/adex-theme'
import type { KbLayoutIndexEntry } from '~/types/kb-layout'

// ---- Types ----

interface SettingsData {
  shell: {
    path: string
    args: string
    workingDirectory: string
  }
  display: {
    theme: string
    keyboardLayout: string
    terminalFontSize: number
    fontFamily: string
    /** Interface font. Empty means follow the active theme. */
    uiFontFamily: string
    /** Layout preset override. Empty string = follow the active theme's
     *  layout. Otherwise one of the layout CSS files in
     *  assets/css/layouts/: 'default', 'disrupted', 'typeleft',
     *  'fulltype', 'notype', 'colorfilter'. Read by pages/index.vue. */
    layout: string
    /** Globe panel implementation: 'classic' dot grid or 'geo' country
     *  outlines. */
    globeStyle: string
    /** Lines to the countries of open connections. */
    globeConnections: boolean
    globeSatellites: boolean
    /** Place them by real orbits, downloaded from CelesTrak. */
    globeRealSatellites: boolean
    /** Interface language code; '' follows the system. */
    language: string
  }
  audio: {
    enabled: boolean
    volume: number
    soundpack: string
    muteInBackground: boolean
    /** Boot splash beep-per-step. Subordinate to `enabled`. */
    boot: boolean
    /** Shutdown splash cue-per-step. Subordinate to `enabled`. */
    shutdown: boolean
    /** Per-category opt-outs. All default to true (audible).
     *  Read by pages/index.vue and forwarded into useAdexAudio's
     *  category gate so a single click toggles ALL cues of that
     *  category app-wide. */
    categoryKeyboard: boolean
    categoryDestructive: boolean
    categoryInterface: boolean
  }
  system: {
    /** Where the terminal + file manager open on launch. `home` is the
     *  user's $HOME; `cwd` is the directory aDex-UI was launched from. */
    initialCwd: 'home' | 'cwd'
    clockFormat: '12h' | '24h'
    bootAnimation: boolean
    gridBackground: boolean
    performanceMode: boolean
  }
  network: {
    /** host:port for the latency probe. Empty → backend default
     *  (8.8.8.8:53). Read by AdexNetstat via useStorage('adex-settings'). */
    pingTarget: string
    /** Active interface name override (e.g. 'wlan0'). Empty → auto-pick
     *  first up, non-loopback. */
    adapter: string
    /** Ping cadence in milliseconds (1000..30000). Read by the netstat
     *  panel's useIntervalFn. Default 2000ms (2s). */
    pingIntervalMs: number
    /** Traffic chart sample cadence in milliseconds (250..5000).
     *  Default 1000ms (1Hz). */
    trafficIntervalMs: number
    /** GeoIP enrichment for the globe / netstat endpoint info. When
     *  false, AdexGlobe shows lat/lon as Unknown and skips the HTTP
     *  fetch entirely — useful on air-gapped systems or to avoid the
     *  outbound request to the geo provider. */
    geoipEnabled: boolean
    /** Override URL for the geoIP provider. Empty → backend default
     *  (kamero + iplocate fallback). Power users with their own
     *  MaxMind-fronted service can point here. */
    geoipEndpoint: string
  }
  advanced: {
    allowWindowedMode: boolean
    /** Draw the terminal with WebGL. Off by default: some GPU drivers crash. */
    terminalWebgl: boolean
    /** Write detailed messages to debug.log. */
    debugMode: boolean
    scrollback: number
    /** Skip the boot splash entirely. Read by pages/index.vue on
     *  startup; equivalent to passing `--nointro` to the original
     *  eDex CLI. */
    nointro: boolean
    /** Force the window into fullscreen on launch even if the OS WM
     *  would normally honor the saved Windowed state. */
    forceFullscreen: boolean
    /** Fall back to CPU rendering. Costs responsiveness; avoids driver crashes. */
    disableGpu: boolean
    /** Post desktop notifications for long-running operations. */
    notifications: boolean
    /** Remove the OS titlebar/border. Applied live via the runtime. */
    frameless: boolean
    /** See-through window. Fixed at creation, so applies at the next start. */
    translucent: boolean
    /** Background opacity in percent, for a translucent window. */
    windowOpacity: number
    /** Ask the desktop to blur what shows through. */
    windowBlur: boolean
    /** Hide dotfiles (.git, .config, etc.) in the file manager. */
    hideDotfiles: boolean
    /** Render the file manager as a list instead of the grid. */
    fsListView: boolean
  }
}

interface Category {
  id: string
}

// ---- Props / Emits ----

const props = withDefaults(
  defineProps<{
    modelValue: boolean
  }>(),
  {
    modelValue: false,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
  (e: 'close'): void
  (e: 'settings-changed', settings: SettingsData): void
  // Settings → Updates tab can request the host page to mount the
  // UpdateAvailableModal — keeping the modal at the page level
  // (vs nested under settings) so it survives the settings modal
  // closing and can teleport without z-index fights.
  (e: 'show-update-modal'): void
}>()

// ---- Constants ----

const STORAGE_KEY = 'adex-settings'

// Labels come from settings.categories.<id>.
const categories: Category[] = [
  { id: 'terminal' },
  { id: 'theme' },
  { id: 'keyboard' },
  { id: 'font' },
  { id: 'audio' },
  { id: 'network' },
  { id: 'security' },
  { id: 'keybinds' },
  { id: 'modules' },
  { id: 'system' },
  { id: 'advanced' },
  { id: 'updates' },
]

// ---- State ----

const activeCategory = ref('terminal')

// V2 engines — loaded lazily so the Settings modal can re-use the same
// running theme and keyboard runtimes the shell already booted.
const themeEngine = useAdexTheme()
const kbEngine = useAdexKeyboard()
// Update checker — exposes settings, state, currentVersion, hasUpdate,
// and the checkNow / unskipAll actions consumed by the Updates tab.
// Module-scope refs inside the composable mean every consumer
// (Settings, page-level autocheck, UpdateAvailableModal) sees the same
// data without us having to pass it down.
const { t, locales } = useI18n()

/** Renders a translated message whose {name} placeholders become inline
 *  elements: a value of ['code', 'id'] renders <code>id</code>, a plain
 *  string is inserted as text. Keeps markup out of the translations. */
type RichValue = string | [tag: string, text: string]
const RichText: FunctionalComponent<{ msg: string; values: Record<string, RichValue> }> = ({ msg, values }) =>
  msg.split(/(\{\w+\})/).filter(Boolean).map((part) => {
    const value = /^\{\w+\}$/.test(part) ? values[part.slice(1, -1)] : undefined
    if (value === undefined) return part
    return Array.isArray(value) ? h(value[0], value[1]) : value
  }) as any
RichText.props = ['msg', 'values']

const updates = useUpdateChecker()

function formatLastChecked(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (!isValidDate(d)) return iso
  return formatDateFn(d, 'yyyy-MM-dd HH:mm')
}

async function checkForUpdatesNow() {
  // The composable handles the in-flight guard via its `checking` ref,
  // so a double-click here is a no-op. We just kick the request.
  await updates.check()
  // If the result is a new version, surface it. Emitting up the chain
  // so the parent (pages/index.vue) can mount UpdateAvailableModal —
  // we can't open the modal from inside the settings modal because
  // it would teleport over us and steal focus from the settings UI.
  if (updates.hasUpdate.value) {
    emit('show-update-modal')
  }
}

function showUpdateModalFromSettings() {
  // The "View Update" button — same emit path as the auto-surface
  // route, but skips the network call since we already have a cached
  // release in state.
  emit('show-update-modal')
}

// Reactive indices for the USelectMenu items.
const themeIndex = computed<AdexThemeIndexEntry[]>(() => themeEngine.index.value)
const kbIndex = computed<KbLayoutIndexEntry[]>(() => kbEngine.index.value)

// USelectMenu wants `{ id, label }`-shaped items by default; we pass the
// raw index entries and tell it which key to read for value/label.
const themeMenuItems = computed(() =>
  themeIndex.value.map((th) => ({
    id: th.id,
    displayName: `${th.displayName} — ${th.layout}`,
  })),
)
const kbMenuItems = computed(() =>
  kbIndex.value.map((k) => ({
    id: k.id,
    displayName: k.displayName ?? k.id,
  })),
)

/* Movable + resizable modal ------------------------------------------------
 *
 * Position and size are persisted, so the panel reopens where the user left
 * it. Both are clamped to the viewport on every change, so a window that
 * shrinks (or a saved position from a larger display) can never strand the
 * modal off-screen with no way to reach its header. */

const modalRef = ref<HTMLElement | null>(null)

const modalBox = useStorage('adex.settings.modalBox', {
  x: null as number | null,
  y: null as number | null,
  w: null as number | null,
  h: null as number | null,
})

const modalStyle = computed(() => {
  const { x, y, w, h } = modalBox.value
  const style: Record<string, string> = {}
  if (w != null) style.width = `${w}px`
  if (h != null) style.height = `${h}px`
  if (x != null && y != null) {
    // Opt out of the overlay's centring once the user has moved it.
    style.position = 'fixed'
    style.left = `${x}px`
    style.top = `${y}px`
    style.margin = '0'
  }
  return style
})

const MIN_W = 480
const MIN_H = 320

function clampToViewport() {
  const el = modalRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const maxX = Math.max(0, window.innerWidth - r.width)
  const maxY = Math.max(0, window.innerHeight - r.height)
  const b = modalBox.value
  if (b.x != null) b.x = Math.min(Math.max(0, b.x), maxX)
  if (b.y != null) b.y = Math.min(Math.max(0, b.y), maxY)
  if (b.w != null) b.w = Math.min(Math.max(MIN_W, b.w), window.innerWidth)
  if (b.h != null) b.h = Math.min(Math.max(MIN_H, b.h), window.innerHeight)
}

function startDrag(e: PointerEvent) {
  // Ignore drags that begin on the close button or any control.
  const target = e.target as HTMLElement
  if (target.closest('button, input, select, textarea')) return

  const el = modalRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const offX = e.clientX - r.left
  const offY = e.clientY - r.top
  // Freeze the current geometry so the first move does not jump from the
  // centred position.
  modalBox.value = { ...modalBox.value, x: r.left, y: r.top, w: r.width, h: r.height }

  const move = (ev: PointerEvent) => {
    modalBox.value.x = ev.clientX - offX
    modalBox.value.y = ev.clientY - offY
    clampToViewport()
  }
  const up = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  e.preventDefault()
}

function startResize(e: PointerEvent) {
  const el = modalRef.value
  if (!el) return
  const r = el.getBoundingClientRect()
  const startX = e.clientX
  const startY = e.clientY
  const startW = r.width
  const startH = r.height
  modalBox.value = { ...modalBox.value, x: r.left, y: r.top, w: startW, h: startH }

  const move = (ev: PointerEvent) => {
    modalBox.value.w = Math.max(MIN_W, startW + (ev.clientX - startX))
    modalBox.value.h = Math.max(MIN_H, startH + (ev.clientY - startY))
    clampToViewport()
  }
  const up = () => {
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', up)
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('pointerup', up)
  e.preventDefault()
  e.stopPropagation()
}

/** Reset to the default centred geometry. */
function resetModalGeometry() {
  modalBox.value = { x: null, y: null, w: null, h: null }
}

// A window resize can leave a saved position off-screen.
useEventListener(window, 'resize', clampToViewport)

// Language items — the codes must match validLanguages in the Go validator.
const languageItems = computed(() => [
  { id: '', label: t('settings.display.languageSystem') },
  ...Object.entries(locales).map(([id, l]) => ({ id, label: l.name })),
])

// Globe style items — must match validGlobeStyles in the Go validator.
const globeStyleItems = computed(() => [
  { id: 'classic', label: t('settings.theme.globeStyles.classic') },
  { id: 'geo', label: t('settings.theme.globeStyles.geo') },
])

// Layout preset items — matches the CSS files in assets/css/layouts/.
// Empty id ('') means "follow the theme's bundled layout" — that's the
// sentinel pages/index.vue's computed treats as "no override".
/** Frameless applies immediately — Wails v3 can toggle decorations at
 *  runtime, so there is no reason to make the user restart. */
function onFramelessApply(value: unknown) {
  try {
    WindowRuntime.SetFrameless(value === true)
  } catch (err) {
    console.error('[Settings] failed to apply frameless:', err)
  }
}

/** Preview at once; the save is debounced. */
function onWindowOpacityInput() {
  applyWindowOpacity(localSettings.advanced.windowOpacity)
  persistCurrentSettings()
}

/** Whether blur can change on this running window. If not, the saved choice
 *  applies at the next start, or the desktop decides. */
const blurIsLive = ref(false)

async function refreshBlurSupport() {
  try {
    blurIsLive.value = await WindowStyle.BlurIsLive()
  } catch {
    blurIsLive.value = false
  }
}

async function onWindowBlurApply(value: unknown) {
  persistCurrentSettings()
  try {
    await WindowStyle.SetBlur(value === true)
  } catch (err) {
    console.error('[Settings] failed to apply window blur:', err)
  }
}

/** The application's keyboard shortcuts, for the Keybinds panel.
 *  Kept in sync by hand with the onKeyStroke handlers in pages/index.vue. */
/* Session lock controls ---------------------------------------------------- */
const lockConfigured = ref(false)
const lockCurrent = ref('')
const lockNext = ref('')
const lockMessage = ref('')
const lockError = ref(false)
const lockIdleTimeout = ref(0)

const lockIdleItems = computed(() => [
  { id: 0,    label: t('settings.security.idleNever') },
  { id: 300,  label: t('settings.security.idleMinutes', { count: 5 }) },
  { id: 900,  label: t('settings.security.idleMinutes', { count: 15 }) },
  { id: 1800, label: t('settings.security.idleMinutes', { count: 30 }) },
  { id: 3600, label: t('settings.security.idleHours', { count: 1 }) },
])

async function refreshLockState() {
  try {
    const { IsLockConfigured, GetLockIdleTimeout } = await import('~/lib/wailsjs/coordinator')
    lockConfigured.value = await IsLockConfigured()
    lockIdleTimeout.value = await GetLockIdleTimeout()
  } catch {
    lockConfigured.value = false
  }
}

async function applyLockPassphrase() {
  lockMessage.value = ''
  lockError.value = false
  try {
    const { SetLockPassphrase } = await import('~/lib/wailsjs/coordinator')
    await SetLockPassphrase(lockCurrent.value, lockNext.value)
    lockCurrent.value = ''
    lockNext.value = ''
    lockMessage.value = t('settings.security.passphraseSaved')
    await refreshLockState()
  } catch (err) {
    lockError.value = true
    lockMessage.value = err instanceof Error ? err.message : t('settings.security.setFailed')
  }
}

async function removeLock() {
  lockMessage.value = ''
  lockError.value = false
  try {
    const { DisableLock } = await import('~/lib/wailsjs/coordinator')
    await DisableLock(lockCurrent.value)
    lockCurrent.value = ''
    lockMessage.value = t('settings.security.lockRemoved')
    await refreshLockState()
  } catch (err) {
    lockError.value = true
    lockMessage.value = err instanceof Error ? err.message : t('settings.security.removeFailed')
  }
}

/** Ask the platform for permission the first time notifications are enabled;
 *  without it the toggle would appear on while nothing is ever delivered. */
async function onNotificationsToggle(value: unknown) {
  if (value !== true) return
  try {
    const { RequestNotificationPermission } = await import('~/lib/wailsjs/coordinator')
    const granted = await RequestNotificationPermission()
    if (!granted) {
      localSettings.advanced.notifications = false
      console.warn('[Settings] notification permission was refused')
    }
  } catch (err) {
    console.error('[Settings] could not request notification permission:', err)
  }
}

async function applyIdleTimeout(value: unknown) {
  try {
    const { SetLockIdleTimeout } = await import('~/lib/wailsjs/coordinator')
    await SetLockIdleTimeout(Number(value) || 0)
  } catch (err) {
    console.error('[Settings] failed to set idle timeout:', err)
  }
}

// `action` is a key under settings.keybinds.actions.
const KEYBINDS = [
  { action: 'openSettings',   keys: 'Ctrl + ,' },
  { action: 'lockSession',    keys: 'Ctrl + Shift + L' },
  { action: 'newTab',         keys: 'Ctrl + Shift + T' },
  { action: 'closeTab',       keys: 'Ctrl + Shift + W' },
  { action: 'switchTab',      keys: 'Ctrl + Shift + 1…5' },
  { action: 'quit',           keys: 'Ctrl + Shift + Q' },
  { action: 'toggleTerminal', keys: 'Ctrl + `' },
  { action: 'toggleFiles',    keys: 'Ctrl + Shift + F' },
  { action: 'toggleMonitor',  keys: 'Ctrl + Shift + S' },
]

/** Interface font choices. The empty id means "follow the theme". */
const uiFontFamilyItems = computed(() => [
  { id: '', label: t('settings.font.themeDefault') },
  ...fontFamilyItems.value.map(f => ({ id: f.id, label: f.label })),
])

/** Applied live so the effect is visible before saving, matching theme and
 *  keyboard. An empty value restores the theme's own display font. */
function onUiFontApply(value: unknown) {
  const root = document.documentElement
  const font = typeof value === 'string' ? value.trim() : ''
  if (font) {
    root.style.setProperty('--font_main', font)
    root.style.setProperty('--font_main_light', font)
  } else {
    // Clearing the override lets the theme's value apply again.
    root.style.removeProperty('--font_main')
    root.style.removeProperty('--font_main_light')
    void themeEngine.setTheme(themeEngine.activeId.value)
  }
}

const clockFormatItems = computed(() => [
  { id: '24h', label: t('settings.system.clock24') },
  { id: '12h', label: t('settings.system.clock12') },
])

const updateIntervalItems = computed(() => [
  { id: 'manual', label: t('settings.updates.intervals.manual') },
  { id: 'launch', label: t('settings.updates.intervals.launch') },
  { id: 'daily',  label: t('settings.updates.intervals.daily') },
  { id: 'weekly', label: t('settings.updates.intervals.weekly') },
])

const builtinLayouts = computed(() => [
  { id: '',            label: t('settings.theme.layouts.themeDefault') },
  { id: 'default',     label: t('settings.theme.layouts.default') },
  { id: 'disrupted',   label: t('settings.theme.layouts.disrupted') },
  { id: 'typeleft',    label: t('settings.theme.layouts.typeleft') },
  { id: 'fulltype',    label: t('settings.theme.layouts.fulltype') },
  { id: 'notype',      label: t('settings.theme.layouts.notype') },
  { id: 'colorfilter', label: t('settings.theme.layouts.colorfilter') },
  { id: 'terminal-focus', label: t('settings.theme.layouts.terminalFocus') },
])

// Built-ins plus anything the user defined in layouts.json. Custom entries
// are suffixed so they are distinguishable in the list.
const customLayoutEngine = useCustomLayouts()
const modulesEngine = useModules()

const layoutItems = computed(() => [
  ...builtinLayouts.value,
  ...customLayoutEngine.layouts.value.map(l => ({
    id: l.id,
    label: t('settings.theme.layouts.custom', { name: l.displayName || l.id }),
  })),
])

/** Where users create or edit custom layouts — surfaced in the Theme panel. */
const customLayoutsPath = computed(() => customLayoutEngine.path.value)

// Apply theme/keyboard immediately on selection so the user sees the
// effect without having to hit Save. We still write to localSettings so
// the Save/Cancel/Reset buttons keep their existing semantics.
let themeApplyInFlight = false
async function onThemeApply(id: string | null | undefined) {
  if (!id || themeApplyInFlight) return
  themeApplyInFlight = true
  try {
    await themeEngine.setTheme(id)
    // 'theme' cue — the long sweep that signals a palette shift.
    try { audioEngine.playCue('theme') } catch { /* non-fatal */ }
  } catch (err) {
    console.error('[Settings] failed to apply theme:', err)
  } finally {
    themeApplyInFlight = false
  }
}

async function onKeyboardLayoutApply(id: string | null | undefined) {
  if (!id) return
  try {
    await kbEngine.setLayout(id)
  } catch (err) {
    console.error('[Settings] failed to apply keyboard layout:', err)
  }
}

const shellPlaceholder = computed(() => {
  if (typeof navigator === 'undefined') return '/bin/zsh'
  const ua = navigator.userAgent || ''
  if (/Windows/i.test(ua)) return 'pwsh.exe'
  if (/Mac/i.test(ua)) return '/bin/zsh'
  return '/bin/zsh'
})

// Persists the override in the backend so subsequent CreateTerminalIn calls
// pick up the new shell. Empty string clears the override and falls back to
// $SHELL / $ComSpec / platform default.
async function onShellPathChange() {
  try {
    const { SetShellCommand } = await import('~/lib/wailsjs/coordinator')
    await SetShellCommand((localSettings.shell.path || '').trim())
  } catch (err) {
    console.warn('[Settings] failed to set shell command:', err)
  }
}

// Network adapter list — pulled live from the network store so the
// dropdown reflects what the OS reports. The "Auto" entry stores the
// empty string, which AdexNetstat / AdexTraffic interpret as "first up,
// non-loopback".
const networkStore = useNetworkStore()
const adapterItems = computed(() => {
  const interfaces = (networkStore.metrics?.interfaces ?? []) as any[]
  const seen = new Set<string>()
  const items: Array<{ id: string; label: string }> = [
    { id: '', label: t('settings.network.adapterAuto') },
  ]
  for (const iface of interfaces) {
    if (!iface?.name || iface.name === 'lo' || seen.has(iface.name)) continue
    seen.add(iface.name)
    const label = iface.isUp ? iface.name : t('settings.network.adapterDown', { name: iface.name })
    items.push({ id: iface.name, label })
  }
  return items
})

// Ping-target presets: Google DNS, Cloudflare DNS, or a custom
// host:port. The preset choice is derived from the actual stored value
// (so opening Settings later reflects what's saved), and writing to it
// flips localSettings.network.pingTarget.
const PING_PRESETS = {
  google:     '8.8.8.8:53',
  cloudflare: '1.1.1.1:53',
} as const

const pingTargetPresetItems = computed(() => [
  { id: 'google',     label: 'Google DNS (8.8.8.8:53)' },
  { id: 'cloudflare', label: 'Cloudflare DNS (1.1.1.1:53)' },
  { id: 'custom',     label: t('settings.network.pingCustomPreset') },
])

const pingTargetPreset = computed<'google' | 'cloudflare' | 'custom'>({
  get() {
    const target = (localSettings.network.pingTarget || '').trim()
    if (target === PING_PRESETS.google) return 'google'
    if (target === PING_PRESETS.cloudflare) return 'cloudflare'
    return 'custom'
  },
  set(id) {
    if (id === 'google' || id === 'cloudflare') {
      localSettings.network.pingTarget = PING_PRESETS[id]
    } else if (
      localSettings.network.pingTarget === PING_PRESETS.google ||
      localSettings.network.pingTarget === PING_PRESETS.cloudflare ||
      !localSettings.network.pingTarget
    ) {
      // Switching to "Custom" while a preset is selected: blank the
      // field so the user types their own value rather than editing
      // the preset string in place.
      localSettings.network.pingTarget = ''
    }
  },
})

// V2 audio engine — soundpack switcher (edex / synth) + global mute.
const audioEngine = useAdexAudio()
// Pack selector — controls the playback ENGINE, not an asset folder.
//   'adex'  → prefer Howler-loaded WAV samples (all cues live under
//             `assets/audio/adex/`; the URL map routes each cue ID to
//             its own file).
//   'synth' → bypass all WAVs and use the Web-Audio oscillator
//             fallbacks defined in SYNTH_RECIPES.
// User-facing labels are descriptive — the internal id is what gets
// persisted and matched against `setPack(...)`.
const audioPackItems = computed(() => [
  { id: 'adex',  label: t('settings.audio.packs.adex') },
  { id: 'synth', label: t('settings.audio.packs.synth') },
])

function onSoundpackChange(id: string | null | undefined) {
  if (id === 'adex' || id === 'synth') {
    audioEngine.setPack(id)
  }
}

function onAudioEnabledChange(value: boolean) {
  // USwitch's v-model has already flipped localSettings.audio.enabled
  // by the time this fires — we only run the side effects here so the
  // store and the UI stay in sync without a double-write.
  //
  // Wrap engine calls in try/catch because they touch a module-scope
  // composable: if useAdexAudio's settings ref is in a broken state
  // (e.g. localStorage has a malformed `adex.audio.settings` JSON from
  // an older schema), throwing here aborts Vue's @update:model-value
  // handler chain — and the OBSERVABLE symptom is "clicking the toggle
  // does nothing" because v-model's own update fires AFTER this
  // handler. Swallow + log so the form-state update always lands.
  try {
    audioEngine.setMuted(!value)
    if (value) {
      // Confirmation cue when turning audio back on so the user gets
      // immediate feedback that the engine is alive. The cue itself
      // would silently no-op if value is false.
      audioEngine.playCue('click')
    }
  } catch (err) {
    console.error('[settings] audio engine update failed:', err)
  }
  // Auto-persist toggle changes. Without this the user has to click
  // Save before flipping a switch sticks — and a casual "open settings,
  // toggle, close with X" cycle reverts to the stored value, which
  // confuses anyone expecting one-click stickiness for boolean toggles.
  persistCurrentSettings()
}

// Persist the current form state immediately. Used by every audio /
// category toggle so individual switches auto-save without needing
// the user to find the Save button. Text inputs (shell path, ping
// target, etc.) still wait for explicit Save because debouncing every
// keystroke would write to localStorage on every character.
// Raw persist function. Used directly by toggle-style handlers where
// the user click is the trigger and a single localStorage write is
// expected per click.
function persistCurrentSettingsNow() {
  try {
    saveToStorage(JSON.parse(JSON.stringify(localSettings)))
  } catch (err) {
    console.error('[settings] auto-persist failed:', err)
  }
}

// Debounced wrapper for high-frequency callers — sliders, text inputs
// in `@input` mode, anything where the user could fire dozens of
// updates per second. 250ms balances "feels instant" against "doesn't
// hammer localStorage". VueUse's useDebounceFn auto-cleans on
// component unmount and exposes `.flush()` if we ever need to force-
// commit before close.
const persistCurrentSettings = useDebounceFn(persistCurrentSettingsNow, 250)

// Render a millisecond value as a decimal-seconds string for slider
// labels. Defensive against undefined / NaN from older saved settings
// that didn't include the new ping/traffic-interval fields — the
// previous direct `(undefined / 1000).toFixed(1)` produced the literal
// "NaN" string that appeared in label headers (the "(NANS)" bug).
function formatSeconds(ms: number | undefined | null, fallbackMs: number): string {
  const v = Number(ms ?? fallbackMs)
  if (!Number.isFinite(v)) return (fallbackMs / 1000).toFixed(1)
  return (v / 1000).toFixed(1)
}

function onMasterVolumeInput() {
  // Clamp to 0..1 for the engine; localSettings stores 0..100 for UX.
  audioEngine.setGlobalVolume(localSettings.audio.volume / 100)
}

// ---- Font tab ----

// The font family <USelectMenu> needs `{ id, label }` records; we keep
// the underlying value identical to the previous CSS family string so
// `localSettings.display.fontFamily` continues to round-trip into the
// stylesheet without a migration.
const fontFamilyItems = computed(() => [
  { id: "'Fira Code', monospace",        label: 'Fira Code' },
  { id: "'JetBrains Mono', monospace",    label: 'JetBrains Mono' },
  { id: "'Cascadia Code', monospace",     label: 'Cascadia Code' },
  { id: "'Source Code Pro', monospace",   label: 'Source Code Pro' },
  { id: "'Consolas', monospace",          label: 'Consolas' },
  { id: "'Monaco', monospace",            label: 'Monaco' },
  { id: 'monospace',                      label: t('settings.font.systemMonospace') },
])

// ---- Color Scheme tab ----
//
// The full ColorScheme manager (CRUD + import dialog) lives in
// components/colorscheme/* and writes to its own pinia store. From the
// Settings modal we expose just the picker + the "Use theme colors"
// toggle; opening the create/edit/import flows happens from the
// dedicated ColorScheme manager opened via a button in M7 follow-up.
const useThemeColors = ref(true)
const selectedColorScheme = ref<string>('default')
// Lazy-loaded list of color schemes from the coordinator. Starts empty
// so the USelectMenu doesn't fail to render before we initialize.
const colorSchemeItems = ref<{ id: string; label: string }[]>([])

async function loadColorSchemes() {
  try {
    const { GetColorSchemes } = await import('~/lib/wailsjs/coordinator')
    const schemes = (await GetColorSchemes()) as Record<string, { name?: string; displayName?: string }>
    colorSchemeItems.value = Object.entries(schemes).map(([id, s]) => ({
      id,
      label: s.displayName || s.name || id,
    }))
  } catch (err) {
    console.warn('[Settings] failed to load color schemes:', err)
    colorSchemeItems.value = []
  }
}

// ---- System tab — startup-paths picker ----
//
// We display the actual home + cwd paths next to the radio so the user
// knows what they're picking. Loaded lazily from coordinator.GetStartupPaths.
const initialCwdItems = computed(() => [
  { id: 'home', label: t('settings.system.cwdHome') },
  { id: 'cwd',  label: t('settings.system.cwdLaunch') },
])

const startupPaths = ref<{ home: string; cwd: string }>({ home: '', cwd: '' })

async function loadStartupPaths() {
  try {
    const { GetStartupPaths } = await import('~/lib/wailsjs/coordinator')
    startupPaths.value = await GetStartupPaths()
  } catch (err) {
    console.warn('[Settings] failed to load startup paths:', err)
  }
}

async function onColorSchemeApply(id: string | null | undefined) {
  if (!id) return
  try {
    const { SetDefaultColorScheme } = await import('~/lib/wailsjs/coordinator')
    await SetDefaultColorScheme(id)
  } catch (err) {
    console.warn('[Settings] failed to set default color scheme:', err)
  }
}

function getDefaultSettings(): SettingsData {
  return {
    shell: {
      path: '/bin/bash',
      args: '--login',
      workingDirectory: '/',
    },
    display: {
      theme: 'tron',
      keyboardLayout: 'en-US',
      terminalFontSize: 14,
      fontFamily: "'Fira Code', monospace",
      uiFontFamily: '',
      // Empty string = follow the theme's bundled layout. User-picked
      // values override that and persist via Settings → Theme → Layout.
      layout: '',
      // Matches the Go default in models.DefaultUISettings.
      globeStyle: 'classic',
      globeConnections: true,
      globeSatellites: true,
      globeRealSatellites: false,
      language: '',
    },
    audio: {
      // Audio defaults to ON so first-launch users get the boot fanfare
      // and key-press feedback. Previously this was `false` to be
      // conservative, but the side effect was that anyone who opened
      // Settings even once had silent boot/shutdown splashes forever
      // (since the modal's saved snapshot wrote enabled:false to the
      // same storage key the splashes read). Flip to true and let
      // users opt out via the Audio tab.
      enabled: true,
      volume: 50,
      // Default to the bundled WAV pack. We renamed the id from 'edex'
      // to 'adex' when we consolidated the asset folders — see
      // useAdexAudio's loadSettings() migration for the old-value
      // patch. New users get 'adex' here directly.
      soundpack: 'adex',
      muteInBackground: false,
      boot: true,
      shutdown: true,
      categoryKeyboard: true,
      categoryDestructive: true,
      categoryInterface: true,
    },
    system: {
      initialCwd: 'home',
      clockFormat: '24h',
      bootAnimation: true,
      gridBackground: true,
      performanceMode: false,
    },
    network: {
      pingTarget: '8.8.8.8:53',
      adapter: '',
      pingIntervalMs: 2000,
      trafficIntervalMs: 1000,
      geoipEnabled: true,
      geoipEndpoint: '',
    },
    advanced: {
      allowWindowedMode: false,
      terminalWebgl: false,
      debugMode: false,
      scrollback: 5000,
      nointro: false,
      forceFullscreen: false,
      disableGpu: false,
      notifications: true,
      frameless: false,
      translucent: false,
      windowOpacity: DEFAULT_WINDOW_OPACITY,
      windowBlur: true,
      hideDotfiles: true,
      fsListView: false,
    },
  }
}

// Working form state — `reactive` so the USwitch/USelectMenu v-models
// fire synchronously without piping through the persisted ref on every
// keystroke (that would write to localStorage 30+ times during a single
// volume slider drag).
const localSettings = reactive<SettingsData>(getDefaultSettings())

// ---- Persistence ----
//
// Single source of truth on disk. VueUse's useStorage gives us:
//   - Automatic JSON (de)serialization
//   - mergeDefaults: missing keys from older saved versions get filled
//     in from getDefaultSettings(), so adding a new field doesn't break
//     existing users
//   - Cross-tab/cross-component reactivity: any other component that
//     reads `useStorage('adex-settings', …)` sees the same data
//   - SSR-safe (it short-circuits when window is undefined)
//
// We treat this ref as a transactional store: `save()` writes the
// current form snapshot to it, `cancel()` reads back from it. The form
// itself binds to `localSettings`, not this ref — so an unsaved edit
// doesn't leak into other panels until the user clicks Save.
const persistedSettings = useStorage<SettingsData>(
  STORAGE_KEY,
  getDefaultSettings(),
  undefined,
  { mergeDefaults: true },
)

// Migrate legacy soundpack ids in place — older builds wrote 'edex' or
// the leftover 'default' string into adex-settings.audio.soundpack.
// Neither matches an item in audioPackItems any more, so USelectMenu
// would render bare-text instead of the styled trigger. Patch on load.
if (persistedSettings.value?.audio?.soundpack &&
    persistedSettings.value.audio.soundpack !== 'adex' &&
    persistedSettings.value.audio.soundpack !== 'synth') {
  persistedSettings.value = {
    ...persistedSettings.value,
    audio: { ...persistedSettings.value.audio, soundpack: 'adex' },
  }
}

function loadFromStorage(): SettingsData {
  // Deep clone so callers can Object.assign without aliasing the
  // persisted ref's nested objects.
  return JSON.parse(JSON.stringify(persistedSettings.value))
}

function saveToStorage(settings: SettingsData) {
  persistedSettings.value = settings
}

// ---- Actions ----

function save() {
  const snapshot: SettingsData = JSON.parse(JSON.stringify(localSettings))
  saveToStorage(snapshot)
  // Push shell override even if the input never blurred — Save shouldn't
  // silently keep using the previous backend value.
  void onShellPathChange()
  emit('settings-changed', snapshot)
  closeModal()
}

function cancel() {
  // Revert to stored settings
  const stored = loadFromStorage()
  Object.assign(localSettings, stored)
  closeModal()
}

function resetToDefaults() {
  const defaults = getDefaultSettings()
  Object.assign(localSettings, defaults)
}

function closeModal() {
  emit('update:modelValue', false)
  emit('close')
}

function handleOverlayClick() {
  cancel()
}

// ---- Load on open ----

watch(
  () => props.modelValue,
  (open) => {
    if (open) {
      const stored = loadFromStorage()
      Object.assign(localSettings, stored)
      // Default to the Terminal tab on open. Previously this was 'shell'
      // (a stale ID from before the rename) — no v-show matched, so the
      // right pane stayed blank until the user clicked any sidebar item.
      activeCategory.value = 'terminal'
      // 'panels' cue — the modal-open whoosh.
      try { audioEngine.playCue('panels') } catch { /* non-fatal */ }
    }
  }
)

// ---- Init ----

/** Where debug mode writes, shown beside its switch. */
const debugLogPath = ref('debug.log')

onMounted(async () => {
  void import('~/lib/wailsjs/coordinator')
    .then(c => c.GetDebugLogPath())
    .then((path) => { if (path) debugLogPath.value = path })
    .catch(() => undefined)

  const stored = loadFromStorage()
  Object.assign(localSettings, stored)

  // Make sure the V2 engines have their indices loaded so the
  // USelectMenu lists aren't empty on first open. Both `initialize()`
  // calls early-return when an active theme/layout already exists.
  await Promise.allSettled([
    customLayoutEngine.load(),
    refreshLockState(),
    refreshBlurSupport(),
    themeEngine.initialize(),
    kbEngine.initialize(),
    loadColorSchemes(),
    loadStartupPaths(),
  ])

  // Reflect the live runtime selections into the local form state so the
  // selectors don't show stale defaults from a prior session.
  if (themeEngine.activeId.value) {
    localSettings.display.theme = themeEngine.activeId.value
  }
  if (kbEngine.activeId.value) {
    localSettings.display.keyboardLayout = kbEngine.activeId.value
  }
})
</script>

<style scoped>
/* Overlay */
.settings-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100dvw;
  height: 100dvh;
  background: rgba(0, 0, 0, 0.75);
  z-index: 10000;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Modal container */
.settings-modal {
  width: 58vw;
  max-height: 78vh;
  background: var(--color_light_black, #05080d);
  border: var(--border_width, 0.092vh) solid var(--border_color, rgba(170, 207, 209, 0.5));
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
  /* Sci-fi corner cuts */
  clip-path: polygon(
    0% 1.5vh,
    1.5vh 0%,
    calc(100% - 3vh) 0%,
    100% 3vh,
    100% calc(100% - 1.5vh),
    calc(100% - 1.5vh) 100%,
    3vh 100%,
    0% calc(100% - 3vh)
  );
}

/* Outer glow border effect */
.settings-modal::before {
  content: '';
  position: absolute;
  top: -0.15vh;
  left: -0.15vh;
  right: -0.15vh;
  bottom: -0.15vh;
  border: var(--border_width, 0.092vh) solid rgba(var(--accent-rgb), 0.2);
  clip-path: polygon(
    0% 1.5vh,
    1.5vh 0%,
    calc(100% - 3vh) 0%,
    100% 3vh,
    100% calc(100% - 1.5vh),
    calc(100% - 1.5vh) 100%,
    3vh 100%,
    0% calc(100% - 3vh)
  );
  pointer-events: none;
  z-index: -1;
}

/* Header */
.settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 4vh;
  padding: 0 2vw;
  border-bottom: var(--border_width, 0.092vh) solid var(--border_color, rgba(170, 207, 209, 0.5));
  background: rgba(var(--accent-rgb), 0.05);
  flex-shrink: 0;
}

.settings-header-title {
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.3vh;
  color: var(--color_accent, rgb(170, 207, 209));
  text-transform: uppercase;
  letter-spacing: 0.3em;
}

.settings-header-bracket {
  color: rgba(var(--accent-rgb), 0.4);
}

.settings-close-btn {
  background: none;
  border: var(--border_width, 0.092vh) solid var(--border_color, rgba(170, 207, 209, 0.5));
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.1vh;
  width: 2.5vh;
  height: 2.5vh;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}

.settings-close-btn:hover {
  background: rgba(var(--accent-rgb), 0.2);
  color: var(--color_accent, rgb(170, 207, 209));
}

/* Body */
.settings-body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* Sidebar */
.settings-sidebar {
  width: 12vw;
  border-right: var(--border_width, 0.092vh) solid var(--border_color, rgba(170, 207, 209, 0.5));
  padding: 1vh 0;
  flex-shrink: 0;
  overflow-y: auto;
}

.settings-sidebar-item {
  display: flex;
  align-items: center;
  gap: 0.5vw;
  padding: 0.8vh 1.2vw;
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.1vh;
  color: rgba(var(--accent-rgb), 0.5);
  text-transform: uppercase;
  letter-spacing: 0.15em;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
  user-select: none;
}

.settings-sidebar-item:hover {
  background: rgba(var(--accent-rgb), 0.08);
  color: var(--color_accent, rgb(170, 207, 209));
}

.settings-sidebar-item.active {
  background: rgba(var(--accent-rgb), 0.15);
  color: var(--color_accent, rgb(170, 207, 209));
}

.sidebar-marker {
  font-size: 1.2vh;
  width: 1vw;
  flex-shrink: 0;
  color: var(--color_accent, rgb(170, 207, 209));
}

/* Content */
.settings-content {
  flex: 1;
  padding: 1.5vh 2vw;
  overflow-y: auto;
  min-height: 0;
}

.settings-section-title {
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.2vh;
  color: var(--color_accent, rgb(170, 207, 209));
  text-transform: uppercase;
  letter-spacing: 0.2em;
  padding-bottom: 0.8vh;
  margin-bottom: 1.5vh;
  border-bottom: var(--border_width, 0.092vh) solid var(--border_color, rgba(170, 207, 209, 0.5));
}

/* Inline help text below a settings field. Uses the canonical `--accent`
 * with reduced opacity so it doesn't fight the active theme. */
.settings-hint {
  margin: 0.5vh 0 0;
  font-size: 1.05vh;
  line-height: 1.5;
  color: var(--accent, rgb(170, 207, 209));
  opacity: 0.55;
  letter-spacing: 0.04em;
}

/* :deep so RichText-rendered elements match too. */
.settings-hint :deep(strong) {
  opacity: 1;
  font-weight: normal;
  color: var(--accent, rgb(170, 207, 209));
}

/* Fields */
.settings-field {
  margin-bottom: 1.5vh;
}

.settings-field-toggle {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.settings-label {
  display: block;
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.05vh;
  color: rgba(var(--accent-rgb), 0.7);
  text-transform: uppercase;
  letter-spacing: 0.1em;
  margin-bottom: 0.5vh;
}

.settings-field-toggle .settings-label {
  margin-bottom: 0;
}

/* Input */
.settings-input {
  width: 100%;
  height: 3vh;
  background: rgba(var(--accent-rgb), 0.05);
  border: var(--border_width, 0.092vh) solid rgba(var(--accent-rgb), 0.3);
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.1vh;
  padding: 0 0.8vw;
  outline: none;
  transition: border-color 0.15s, background 0.15s;
}

.settings-input:focus {
  border-color: var(--color_accent, rgb(170, 207, 209));
  background: rgba(var(--accent-rgb), 0.08);
}

.settings-input::placeholder {
  color: rgba(var(--accent-rgb), 0.25);
}

/* Read-only value rows — used by the Updates tab to display current
 * version, latest release tag, last-checked timestamp, etc. without
 * looking like an editable field. */
.settings-readonly {
  width: 100%;
  padding: 0.4vh 0.6vw;
  background: rgba(var(--accent-rgb), 0.04);
  border: var(--border_width, 0.092vh) solid rgba(var(--accent-rgb), 0.15);
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.05vh;
  display: flex;
  align-items: center;
  gap: 0.6vw;
}

.settings-readonly-err {
  color: var(--err, #ef4444);
  border-color: rgba(239, 68, 68, 0.35);
}

.settings-readonly-tag {
  font-size: 0.85em;
  letter-spacing: 0.15em;
  padding: 0.05vh 0.4vw;
  border: 1px solid currentColor;
  opacity: 0.7;
}

.settings-readonly-tag-new {
  color: var(--ok, #10b981);
  opacity: 1;
}

/* Keybind list (Settings -> Keybinds) */
.keybind-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 0.8rem;
}

.keybind-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.35rem 0.6rem;
  border: var(--border_width, 1px) solid var(--color_accent_dimmed, rgba(170, 207, 209, 0.2));
  background: var(--color_light_black, #05080d);
}

.keybind-action {
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, monospace);
  font-size: 0.78rem;
}

.keybind-keys {
  padding: 0.15rem 0.55rem;
  border: var(--border_width, 1px) solid var(--color_accent_dimmed, rgba(170, 207, 209, 0.35));
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, monospace);
  font-size: 0.72rem;
  white-space: nowrap;
}

/* Module list (Settings -> Modules) */
.module-list {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.module-row {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.3rem 0.5rem;
  border: var(--border_width, 1px) solid var(--color_accent_dimmed, rgba(170, 207, 209, 0.25));
  background: var(--color_light_black, #05080d);
}

.module-row.module-hidden .module-name { opacity: 0.4; }

.module-name {
  flex: 1 1 auto;
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, monospace);
  font-size: 0.78rem;
}

.module-move {
  flex: 0 0 auto;
  padding: 0.1rem 0.45rem;
  background: transparent;
  border: var(--border_width, 1px) solid var(--color_accent_dimmed, rgba(170, 207, 209, 0.3));
  color: var(--color_accent, rgb(170, 207, 209));
  font-size: 0.7rem;
  cursor: pointer;
}
.module-move:hover:not(:disabled) { background: var(--color_accent_glow, rgba(170, 207, 209, 0.15)); }
.module-move:disabled { opacity: 0.25; cursor: not-allowed; }

/* Drag + resize affordances */
.settings-header {
  cursor: move;
  user-select: none;
  touch-action: none;
}

.settings-resize-grip {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 18px;
  height: 18px;
  cursor: nwse-resize;
  touch-action: none;
  z-index: 3;
  /* Two short strokes, the conventional resize-corner hint. */
  background:
    linear-gradient(135deg, transparent 0 45%,
      var(--color_accent, rgb(170, 207, 209)) 45% 55%, transparent 55% 100%),
    linear-gradient(135deg, transparent 0 70%,
      var(--color_accent, rgb(170, 207, 209)) 70% 80%, transparent 80% 100%);
  opacity: 0.45;
}
.settings-resize-grip:hover { opacity: 0.9; }

/* Select */
.settings-select {
  width: 100%;
  height: 3vh;
  background: rgba(var(--accent-rgb), 0.05);
  border: var(--border_width, 0.092vh) solid rgba(var(--accent-rgb), 0.3);
  color: var(--color_accent, rgb(170, 207, 209));
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.1vh;
  padding: 0 0.8vw;
  outline: none;
  cursor: pointer;
  appearance: none;
  -webkit-appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23aacfd1' d='M6 8L1 3h10z'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.6vw center;
  background-size: 1vh;
  transition: border-color 0.15s;
}

.settings-select:focus {
  border-color: var(--color_accent, rgb(170, 207, 209));
}

.settings-select:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.settings-select option {
  background: var(--color_light_black, #05080d);
  color: var(--color_accent, rgb(170, 207, 209));
}

/* Slider */
.settings-slider {
  width: 100%;
  height: 0.5vh;
  -webkit-appearance: none;
  appearance: none;
  background: rgba(var(--accent-rgb), 0.15);
  outline: none;
  border-radius: 0;
  margin-top: 0.5vh;
}

.settings-slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 1.2vh;
  height: 2vh;
  background: var(--color_accent, rgb(170, 207, 209));
  cursor: pointer;
  border: none;
}

.settings-slider::-moz-range-thumb {
  width: 1.2vh;
  height: 2vh;
  background: var(--color_accent, rgb(170, 207, 209));
  cursor: pointer;
  border: none;
  border-radius: 0;
}

.settings-slider:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.settings-slider:disabled::-webkit-slider-thumb {
  cursor: not-allowed;
}

/* Footer */
.settings-footer {
  display: flex;
  align-items: center;
  gap: 1vw;
  padding: 1vh 2vw;
  border-top: var(--border_width, 0.092vh) solid var(--border_color, rgba(170, 207, 209, 0.5));
  background: rgba(var(--accent-rgb), 0.03);
  flex-shrink: 0;
}

.settings-footer-spacer {
  flex: 1;
}

.settings-btn {
  height: 3vh;
  padding: 0 1.5vw;
  font-family: var(--font_main, 'Fira Code', monospace);
  font-size: 1.05vh;
  text-transform: uppercase;
  letter-spacing: 0.15em;
  cursor: pointer;
  transition: all 0.15s;
  border: var(--border_width, 0.092vh) solid rgba(var(--accent-rgb), 0.3);
  background: transparent;
  color: rgba(var(--accent-rgb), 0.7);
}

.settings-btn:hover {
  background: rgba(var(--accent-rgb), 0.1);
  color: var(--color_accent, rgb(170, 207, 209));
}

.settings-btn-primary {
  background: rgba(var(--accent-rgb), 0.15);
  border-color: var(--color_accent, rgb(170, 207, 209));
  color: var(--color_accent, rgb(170, 207, 209));
}

.settings-btn-primary:hover {
  background: rgba(var(--accent-rgb), 0.3);
}

.settings-btn-secondary {
  border-color: rgba(var(--accent-rgb), 0.2);
  color: rgba(var(--accent-rgb), 0.5);
}

.settings-btn-secondary:hover {
  border-color: rgba(var(--accent-rgb), 0.4);
  color: rgba(var(--accent-rgb), 0.8);
}

/* Modal transition */
.settings-modal-enter-active {
  transition: all 0.3s cubic-bezier(0.19, 1, 0.22, 1);
}

.settings-modal-leave-active {
  transition: all 0.2s ease-in;
}

.settings-modal-enter-from {
  opacity: 0;
}

.settings-modal-enter-from .settings-modal {
  transform: scale(0.95) translateY(1vh);
  opacity: 0;
}

.settings-modal-leave-to {
  opacity: 0;
}

.settings-modal-leave-to .settings-modal {
  transform: scale(0.95) translateY(1vh);
  opacity: 0;
}

/* Scrollbar in settings */
.settings-content::-webkit-scrollbar,
.settings-sidebar::-webkit-scrollbar {
  width: 0.3vw;
}

.settings-content::-webkit-scrollbar-track,
.settings-sidebar::-webkit-scrollbar-track {
  background: transparent;
}

.settings-content::-webkit-scrollbar-thumb,
.settings-sidebar::-webkit-scrollbar-thumb {
  background: rgba(var(--accent-rgb), 0.2);
}

.settings-content::-webkit-scrollbar-thumb:hover,
.settings-sidebar::-webkit-scrollbar-thumb:hover {
  background: rgba(var(--accent-rgb), 0.4);
}
</style>
