import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import { useStorage } from '@vueuse/core'
import { applyWindowOpacity, initWindowStyle, isWindowTranslucent } from '~/composables/useWindowStyle'

const root = document.documentElement
const opacity = () => root.style.getPropertyValue('--window-opacity')

function reset() {
  delete root.dataset.window
  root.style.removeProperty('--window-opacity')
  root.style.removeProperty('--faint-floor')
  localStorage.clear()
}

describe('useWindowStyle', () => {
  beforeEach(reset)
  afterEach(reset)

  it('leaves a solid window alone even when the saved setting is on', () => {
    localStorage.setItem('adex-settings', JSON.stringify({ advanced: { translucent: true, windowOpacity: 70 } }))
    initWindowStyle('')
    expect(isWindowTranslucent()).toBe(false)
    expect(opacity()).toBe('')
  })

  it('applies the saved opacity and follows later changes', async () => {
    localStorage.setItem('adex-settings', JSON.stringify({ advanced: { windowOpacity: 70 } }))
    initWindowStyle('?window=translucent')
    expect(isWindowTranslucent()).toBe(true)
    expect(opacity()).toBe('70%')

    const settings = useStorage<{ advanced: { windowOpacity: number } }>('adex-settings', { advanced: { windowOpacity: 0 } })
    settings.value = { advanced: { windowOpacity: 90 } }
    await nextTick()
    await nextTick()
    expect(opacity()).toBe('90%')
  })

  it('draws faint labels at full strength only in a see-through window', () => {
    const floor = () => root.style.getPropertyValue('--faint-floor')
    applyWindowOpacity(70)
    expect(floor()).toBe('0')

    root.dataset.window = 'translucent'
    applyWindowOpacity(94)
    expect(floor()).toBe('1')
    applyWindowOpacity(95)
    expect(floor()).toBe('0')
  })

  it.each([[10, '60%'], [400, '100%'], [undefined, '85%'], [Number.NaN, '85%'], ['70', '85%']])(
    'turns %s into %s',
    (input, want) => {
      applyWindowOpacity(input)
      expect(opacity()).toBe(want)
    },
  )
})
