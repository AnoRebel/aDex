// composables/useGlobePointer.ts
//
// Mouse, touch and keys on an enlarged globe: drag or arrow keys turn it, the
// wheel or + and - zoom, a click picks what is under it.

import type { Ref } from 'vue'
import { useEventListener } from '@vueuse/core'

export interface GlobeControl {
  drag: (dx: number, dy: number) => void
  zoom: (factor: number) => void
  pick: (x: number, y: number) => void
}

/** Movement below this many pixels is a click, not a drag. */
const CLICK_SLOP = 4
const KEY_STEP = 20

export function useGlobePointer(target: Ref<HTMLElement | null>, enabled: Ref<boolean>, control: GlobeControl) {
  let last: { x: number; y: number; moved: number } | null = null

  useEventListener(target, 'pointerdown', (e: PointerEvent) => {
    if (!enabled.value || e.button !== 0) return
    last = { x: e.clientX, y: e.clientY, moved: 0 }
    target.value?.setPointerCapture(e.pointerId)
  })
  useEventListener(target, 'pointermove', (e: PointerEvent) => {
    if (!last) return
    const dx = e.clientX - last.x
    const dy = e.clientY - last.y
    last = { x: e.clientX, y: e.clientY, moved: last.moved + Math.abs(dx) + Math.abs(dy) }
    if (last.moved > CLICK_SLOP) control.drag(dx, dy)
  })
  useEventListener(target, 'pointerup', (e: PointerEvent) => {
    const clicked = last && last.moved <= CLICK_SLOP
    last = null
    const box = target.value?.getBoundingClientRect()
    if (clicked && box) control.pick(e.clientX - box.left, e.clientY - box.top)
  })
  useEventListener(target, 'pointercancel', () => { last = null })
  useEventListener(target, 'wheel', (e: WheelEvent) => {
    if (!enabled.value) return
    e.preventDefault()
    control.zoom(Math.exp(-Math.sign(e.deltaY) * 0.12))
  }, { passive: false })
  useEventListener(target, 'keydown', (e: KeyboardEvent) => {
    if (!enabled.value) return
    const actions: Record<string, () => void> = {
      ArrowLeft: () => control.drag(KEY_STEP, 0),
      ArrowRight: () => control.drag(-KEY_STEP, 0),
      ArrowUp: () => control.drag(0, KEY_STEP),
      ArrowDown: () => control.drag(0, -KEY_STEP),
      '+': () => control.zoom(1.2),
      '=': () => control.zoom(1.2),
      '-': () => control.zoom(1 / 1.2),
    }
    const action = actions[e.key]
    if (!action || e.ctrlKey || e.metaKey || e.altKey) return
    e.preventDefault()
    e.stopPropagation()
    action()
  })
}
