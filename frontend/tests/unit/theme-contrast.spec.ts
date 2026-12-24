// tests/unit/theme-contrast.spec.ts
//
// Main text must be readable in every theme: WCAG AA, 4.5:1. The interface
// draws its text in the accent colour on both dark shades; the terminal has its
// own pair. Dimmed labels are fainter by design and are not checked here.

import { describe, expect, it } from 'vitest'

const AA = 4.5

/** Themes that already fell short, with the ratio they must not drop below.
 *  Raise or remove an entry when its colours improve; do not add new ones. */
const KNOWN_LOW: Record<string, number> = {
  interstellar: 1.9,
  navy: 3.0,
  'navy-disrupted': 3.0,
  'navy-notype': 3.0,
  red: 3.3,
}

interface ThemeFile {
  id: string
  colors: { r: number; g: number; b: number; black: string; light_black: string }
  terminal: { foreground: string; background: string }
}

type Rgb = [number, number, number]

const fromHex = (hex: string): Rgb =>
  [1, 3, 5].map(i => Number.parseInt(hex.slice(i, i + 2), 16)) as Rgb

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }) as Rgb
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: Rgb, b: Rgb): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}

function lowestContrast({ colors, terminal }: ThemeFile): number {
  const accent: Rgb = [colors.r, colors.g, colors.b]
  return Math.min(
    contrast(accent, fromHex(colors.black)),
    contrast(accent, fromHex(colors.light_black)),
    contrast(fromHex(terminal.foreground), fromHex(terminal.background)),
  )
}

const themes = Object.values(
  import.meta.glob<ThemeFile>('../../app/assets/data/themes/*.json', { eager: true, import: 'default' }),
)

describe('theme contrast', () => {
  it('finds the themes', () => {
    expect(themes.length).toBeGreaterThan(20)
    expect(contrast([255, 255, 255], [0, 0, 0])).toBeCloseTo(21)
  })

  it.each(themes.map(theme => [theme.id, theme] as const))('%s', (id, theme) => {
    expect(lowestContrast(theme)).toBeGreaterThanOrEqual(KNOWN_LOW[id] ?? AA)
  })

  it('lists only themes that still need it', () => {
    const fixed = themes.filter(t => t.id in KNOWN_LOW && lowestContrast(t) >= AA)
    expect(fixed.map(t => t.id)).toEqual([])
  })
})
