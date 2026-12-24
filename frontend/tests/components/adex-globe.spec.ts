// tests/components/adex-globe.spec.ts

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('~/lib/wailsjs/coordinator', () => ({
  GetSelfGeoIP: () => Promise.resolve({ latitude: -6.8, longitude: 39.3, city: 'Dar es Salaam', country: 'TZ' }),
  GetConnectionTraces: () => Promise.resolve([{ country: 'US', latitude: 39.5, longitude: -97.5, count: 3 }]),
}))

describe('classic globe', () => {
  const strokes: unknown[] = []
  let frames: FrameRequestCallback[] = []
  beforeEach(() => {
    strokes.length = 0
    frames = []
    setActivePinia(createPinia())
    localStorage.clear()
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb))
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(
      { width: 300, height: 180, left: 0, top: 0, right: 300, bottom: 180, x: 0, y: 0 } as DOMRect)
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (target, key: string) => key in target ? target[key] : () => { if (key === 'stroke') strokes.push(target.strokeStyle) },
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(ctx as never)
  })
  afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals() })

  it('sizes itself, draws, and keeps going', async () => {
    const { default: AdexGlobe } = await import('~/components/adex/AdexGlobe.vue')
    const wrapper = mount(AdexGlobe)
    await flushPromises()
    expect((wrapper.find('canvas').element as HTMLCanvasElement).width).toBe(300)
    expect(strokes.length).toBeGreaterThan(5)
    expect(frames.length).toBeGreaterThan(0)
    wrapper.unmount()
  })
})
