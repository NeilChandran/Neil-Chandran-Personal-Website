/**
 * The view from the Dish trail above Stanford: golden foothills framing the
 * campus, the Bay, and the East Bay hills. This file holds the shared geometry
 * and palettes; paint.ts draws the still landscape, life.ts what moves in it.
 */

export type RGB = readonly [number, number, number]

const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
]

export const mix = (a: RGB, b: RGB, t: number): RGB => {
  const k = Math.max(0, Math.min(1, t))
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
}

export const css = (c: RGB, alpha = 1) =>
  `rgba(${Math.round(c[0])}, ${Math.round(c[1])}, ${Math.round(c[2])}, ${alpha})`

/** Deterministic random stream, so day and night share every stroke. */
export function makeRandom(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth 1D noise in -1..1. */
export function noise(x: number, seed = 0) {
  const at = (i: number) => {
    const v = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453
    return (v - Math.floor(v)) * 2 - 1
  }
  const i = Math.floor(x)
  const f = x - i
  const u = f * f * (3 - 2 * f)
  return at(i) * (1 - u) + at(i + 1) * u
}

export interface Palette {
  night: boolean
  skyTop: RGB
  skyMid: RGB
  skyLow: RGB
  cloud: RGB
  glow: RGB
  farRidge: RGB
  nearRidge: RGB
  bay: RGB
  bayLight: RGB
  valleyFar: RGB
  valleyNear: RGB
  hillLight: RGB
  hillMid: RGB
  hillShade: RGB
  meadow: RGB
  meadowDeep: RGB
  path: RGB
  oakLight: RGB
  oakMid: RGB
  oakDark: RGB
  trunk: RGB
  stone: RGB
  stoneShade: RGB
  roof: RGB
  steel: RGB
  steelShade: RGB
  poppy: RGB
  poppyLight: RGB
  lupine: RGB
  grass: readonly RGB[]
}

export const DAY: Palette = {
  night: false,
  skyTop: hex("#a9cfe6"),
  skyMid: hex("#dcebec"),
  skyLow: hex("#ffdba6"),
  cloud: hex("#fffaf0"),
  glow: hex("#fff3cf"),
  farRidge: hex("#a9b6d3"),
  nearRidge: hex("#8ba3bd"),
  bay: hex("#9fcbe0"),
  bayLight: hex("#fff3d6"),
  valleyFar: hex("#a9b184"),
  valleyNear: hex("#6d8a4c"),
  hillLight: hex("#f2c869"),
  hillMid: hex("#dba84a"),
  hillShade: hex("#a9853f"),
  meadow: hex("#a3a047"),
  meadowDeep: hex("#4f7038"),
  path: hex("#f3ddb0"),
  oakLight: hex("#8fa04c"),
  oakMid: hex("#52703a"),
  oakDark: hex("#2b4630"),
  trunk: hex("#4a382c"),
  stone: hex("#f3dfb9"),
  stoneShade: hex("#c9a87c"),
  roof: hex("#c4553a"),
  steel: hex("#f8f6ee"),
  steelShade: hex("#97a6b1"),
  poppy: hex("#f57a1c"),
  poppyLight: hex("#ffb13d"),
  lupine: hex("#7a6bc4"),
  grass: ["#3f6632", "#56803a", "#759a43", "#9bab4b", "#c3b155"].map(hex),
}

export const NIGHT: Palette = {
  night: true,
  skyTop: hex("#0c1434"),
  skyMid: hex("#1e2c5c"),
  skyLow: hex("#54508a"),
  cloud: hex("#46528c"),
  glow: hex("#f4ecd2"),
  farRidge: hex("#39427a"),
  nearRidge: hex("#2b3767"),
  bay: hex("#42508c"),
  bayLight: hex("#d9d5e8"),
  valleyFar: hex("#26375c"),
  valleyNear: hex("#17294a"),
  hillLight: hex("#5d628e"),
  hillMid: hex("#424b78"),
  hillShade: hex("#283460"),
  meadow: hex("#2f4a62"),
  meadowDeep: hex("#132a3c"),
  path: hex("#7f80a6"),
  oakLight: hex("#34506a"),
  oakMid: hex("#1b3350"),
  oakDark: hex("#0e1d38"),
  trunk: hex("#101a30"),
  stone: hex("#a294a6"),
  stoneShade: hex("#5a5580"),
  roof: hex("#6d3f5c"),
  steel: hex("#cfd3ea"),
  steelShade: hex("#5c6796"),
  poppy: hex("#9c5150"),
  poppyLight: hex("#c67f5c"),
  lupine: hex("#5a55a0"),
  grass: ["#10283a", "#183647", "#224656", "#2e5563", "#3d6370"].map(hex),
}

/** Everything about where things sit, derived from the page size. */
export interface World {
  w: number
  h: number
  /** Overall size multiplier for scenery. */
  s: number
  /** Water line of the Bay. */
  horizon: number
  /** Top edge of the foreground meadow at x. */
  meadowY: (x: number) => number
  leftHillY: (x: number) => number
  rightHillY: (x: number) => number
  sun: { x: number; y: number; r: number }
  tower: { x: number; y: number }
  dish: { x: number; y: number; size: number }
  /** Hidden when the margins are too narrow to hold it beside the text. */
  kite: { x: number; y: number; size: number; handX: number; handY: number } | null
}

export function makeWorld(w: number, h: number, viewportH: number, contentBottom: number): World {
  const wide = w >= 900
  const s = Math.max(0.62, Math.min(1.35, Math.min(viewportH / 900, w / 1150)))
  const horizon = Math.min(h - 210 * s, Math.max(h - viewportH * 0.385, contentBottom + 104 * s))
  const lift = wide ? 1 : 0.55

  const leftHillY = (x: number) => {
    const t = x / w
    return horizon + 118 * s - 190 * lift * s * Math.exp(-Math.pow(t / 0.27, 2)) + noise(t * 9, 3) * 5 * s
  }
  const rightHillY = (x: number) => {
    const t = (w - x) / w
    return horizon + 112 * s - 226 * lift * s * Math.exp(-Math.pow(t / 0.25, 2)) + noise(t * 8, 7) * 5 * s
  }
  const meadowY = (x: number) => {
    const t = x / w
    return horizon + 150 * s + Math.sin(t * 5.2 + 0.7) * 16 * s + noise(t * 6, 11) * 7 * s
  }

  const dishX = w * (wide ? 0.885 : 0.83)
  const kiteX = w * 0.105
  const hand = w * 0.153
  return {
    w,
    h,
    s,
    horizon,
    meadowY,
    leftHillY,
    rightHillY,
    sun: { x: w * (wide ? 0.765 : 0.68), y: horizon - (wide ? 88 : 62) * s, r: 24 * s },
    tower: { x: w * (wide ? 0.455 : 0.42), y: horizon + 62 * s },
    dish: { x: dishX, y: rightHillY(dishX) + 5 * s, size: 78 * s },
    kite: w >= 1080 ? { x: kiteX, y: Math.max(150, horizon * 0.36), size: 48 * s, handX: hand, handY: leftHillY(hand) - 15 * s } : null,
  }
}
