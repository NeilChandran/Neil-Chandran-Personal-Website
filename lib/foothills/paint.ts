import { css, makeRandom, mix, noise, type Palette, type RGB, type World } from "./world"

type Ctx = CanvasRenderingContext2D

function dab(ctx: Ctx, x: number, y: number, len: number, width: number, angle: number, color: string) {
  const dx = (Math.cos(angle) * len) / 2
  const dy = (Math.sin(angle) * len) / 2
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.beginPath()
  ctx.moveTo(x - dx, y - dy)
  ctx.quadraticCurveTo(x, y - len * 0.06, x + dx, y + dy)
  ctx.stroke()
}

function fillBelow(ctx: Ctx, w: number, bottom: number, top: (x: number) => number, fill: string | CanvasGradient) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.moveTo(-10, bottom)
  for (let x = -10; x <= w + 10; x += 6) ctx.lineTo(x, top(x))
  ctx.lineTo(w + 10, bottom)
  ctx.fill()
}

function sky(ctx: Ctx, world: World, p: Palette) {
  const { w, h, horizon, s, sun } = world
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 10)
  g.addColorStop(0, css(p.skyTop))
  g.addColorStop(0.55, css(p.skyMid))
  g.addColorStop(1, css(p.skyLow))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, w, h)

  const glowR = 330 * s
  const glow = ctx.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, glowR)
  glow.addColorStop(0, css(p.night ? p.glow : p.poppyLight, p.night ? 0.3 : 0.5))
  glow.addColorStop(0.35, css(p.night ? p.glow : p.poppyLight, p.night ? 0.09 : 0.15))
  glow.addColorStop(1, css(p.night ? p.glow : p.poppyLight, 0))
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, w, horizon + 20)

  // Broad dry-brush strokes. They thin out over the text column so words
  // always sit on quiet sky.
  const r = makeRandom(21)
  for (let i = 0; i < 520; i++) {
    const x = r() * w
    const y = Math.pow(r(), 0.8) * horizon
    const edge = Math.min(1, Math.abs(x / w - 0.5) / 0.4)
    const base = y / horizon < 0.55 ? mix(p.skyTop, p.skyMid, y / horizon / 0.55) : mix(p.skyMid, p.skyLow, (y / horizon - 0.55) / 0.45)
    const color = mix(base, r() > 0.45 ? p.cloud : p.skyTop, 0.2 + r() * 0.25)
    dab(ctx, x, y, (70 + r() * 190) * s, (5 + r() * 17) * s, -0.09 + r() * 0.13, css(color, 0.05 + 0.13 * edge))
  }

  // Three long cloud banks, kept to the sides and the horizon.
  const banks = [
    [0.05, 0.62, 0.2],
    [0.86, 0.34, 0.26],
    [0.72, 0.86, 0.3],
    [0.14, 0.2, 0.17],
  ]
  for (const [bx, by, bw] of banks) {
    for (let i = 0; i < 90; i++) {
      const t = r() * 2 - 1
      const thick = (1 - t * t) * 24 * s
      const y = by * horizon + (r() - 0.62) * thick
      const lit = r()
      const color = mix(p.cloud, lit > 0.55 ? p.skyLow : p.skyTop, r() * 0.45)
      dab(ctx, (bx + t * bw) * w, y, (26 + r() * 70) * s, (3 + r() * 8) * s, -0.05 + r() * 0.08, css(color, p.night ? 0.13 : 0.26))
    }
  }

  if (p.night) {
    for (let i = 0; i < 230; i++) {
      const x = r() * w
      const y = Math.pow(r(), 1.5) * horizon * 0.86
      const inText = Math.abs(x / w - 0.5) < Math.min(0.4, 330 / w)
      ctx.fillStyle = css(p.glow, (0.25 + r() * 0.6) * (inText ? 0.35 : 1))
      ctx.beginPath()
      ctx.arc(x, y, 0.4 + r() * 0.85, 0, 7)
      ctx.fill()
    }
  }

  ctx.fillStyle = css(p.glow, p.night ? 0.96 : 0.95)
  ctx.beginPath()
  ctx.arc(sun.x, sun.y, sun.r, 0, 7)
  ctx.fill()
  if (p.night) {
    // The Moon: a few soft maria.
    ctx.fillStyle = css(mix(p.glow, p.skyMid, 0.35), 0.45)
    for (const [mx, my, mr] of [[-0.3, -0.2, 0.26], [0.2, -0.35, 0.17], [0.1, 0.2, 0.3]]) {
      ctx.beginPath()
      ctx.arc(sun.x + mx * sun.r, sun.y + my * sun.r, mr * sun.r, 0, 7)
      ctx.fill()
    }
  }
}

function distance(ctx: Ctx, world: World, p: Palette) {
  const { w, h, horizon, s } = world
  const r = makeRandom(44)
  const ridge = (rise: number, freq: number, seed: number) => (x: number) => {
    const t = x / Math.max(w, 900)
    return horizon - s * (rise + noise(t * freq, seed) * rise * 0.5 + noise(t * freq * 4, seed + 1) * rise * 0.13)
  }
  const layers: [(x: number) => number, RGB, number][] = [
    [ridge(40, 4.2, 5), mix(p.farRidge, p.skyLow, 0.28), 170],
    [ridge(20, 5.6, 9), p.nearRidge, 200],
  ]
  for (const [top, color, strokes] of layers) {
    const g = ctx.createLinearGradient(0, horizon - 60 * s, 0, horizon + 4)
    g.addColorStop(0, css(color))
    g.addColorStop(1, css(mix(color, p.skyLow, 0.45)))
    fillBelow(ctx, w, h, top, g)
    for (let i = 0; i < strokes; i++) {
      const x = r() * w
      const t = top(x)
      const y = t + r() * (horizon - t)
      const slope = Math.atan2(top(x + 8) - top(x - 8), 16)
      dab(ctx, x, y + 2, (12 + r() * 30) * s, (1.5 + r() * 4) * s, slope * 0.7 + (r() - 0.4) * 0.5, css(mix(color, r() > 0.5 ? p.skyLow : p.valleyNear, r() * 0.3), 0.3))
    }
  }

  // The Bay.
  const bayH = 17 * s
  const g = ctx.createLinearGradient(0, horizon, 0, horizon + bayH)
  g.addColorStop(0, css(mix(p.bay, p.skyLow, 0.35)))
  g.addColorStop(1, css(p.bay))
  ctx.fillStyle = g
  ctx.fillRect(0, horizon, w, bayH + 10)
  for (let i = 0; i < 190; i++) {
    const near = r() < 0.45
    const x = near ? world.sun.x + (r() - 0.5) * 230 * s : r() * w
    dab(ctx, x, horizon + 2 + r() * bayH, (6 + r() * 34) * s, (0.7 + r() * 1.3) * s, 0, css(near ? p.bayLight : p.skyTop, near ? 0.75 : 0.4))
  }
}

/** A distant tree-filled valley floor, hazier the further away it is. */
function valley(ctx: Ctx, world: World, p: Palette) {
  const { w, horizon, s } = world
  const top = horizon + 14 * s
  const bottom = horizon + 165 * s
  const g = ctx.createLinearGradient(0, top, 0, bottom)
  g.addColorStop(0, css(p.valleyFar))
  g.addColorStop(1, css(p.valleyNear))
  ctx.fillStyle = g
  ctx.fillRect(0, top, w, bottom - top)

  const r = makeRandom(77)
  const count = Math.round(Math.min(5200, w * 3.6))
  for (let i = 0; i < count; i++) {
    const depth = i / count
    const y = top + Math.pow(depth, 1.15) * (bottom - top)
    const x = r() * w
    const size = (3 + depth * 11) * s
    const base = mix(p.valleyFar, p.valleyNear, depth * 1.1)
    const lit = r()
    const color = lit > 0.62 ? mix(base, p.oakLight, 0.55) : lit < 0.25 ? mix(base, p.oakDark, 0.5) : base
    dab(ctx, x, y - r() * size * 0.7, size * (0.7 + r() * 0.8), size * 0.75, -0.6 + r() * 1.2, css(color, 0.88))
  }
}

function palm(ctx: Ctx, x: number, y: number, height: number, p: Palette) {
  ctx.strokeStyle = css(mix(p.trunk, p.stoneShade, 0.35))
  ctx.lineWidth = Math.max(0.9, height * 0.05)
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.lineTo(x + height * 0.03, y - height)
  ctx.stroke()
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * (0.02 + (i / 10) * 0.96)
    ctx.strokeStyle = css(i % 2 ? p.oakMid : p.oakDark)
    ctx.lineWidth = Math.max(0.8, height * 0.045)
    ctx.beginPath()
    ctx.moveTo(x, y - height)
    const reach = height * 0.36
    ctx.quadraticCurveTo(x + Math.cos(a) * reach * 0.7, y - height + Math.sin(a) * reach, x + Math.cos(a) * reach, y - height + Math.sin(a) * reach * 0.45 + reach * 0.22)
    ctx.stroke()
  }
}

function campus(ctx: Ctx, world: World, p: Palette) {
  const { s, tower } = world
  const r = makeRandom(91)
  const { x, y } = tower
  const windowColor = p.night ? "rgba(255, 206, 120, 0.95)" : css(mix(p.stoneShade, p.trunk, 0.45), 0.7)

  // Red-tile roofs over sandstone, clustered around the tower.
  const halls: [number, number, number, number][] = [
    [-152, 3, 46, 11], [-98, -4, 54, 13], [-38, 5, 34, 12], [28, -2, 52, 14], [88, 5, 62, 12], [156, -3, 40, 11], [-70, 20, 72, 14], [16, 22, 84, 15], [112, 25, 52, 13],
  ]
  for (const [ox, oy, hw, hh] of halls) {
    const hx = x + ox * s
    const hy = y + oy * s
    ctx.fillStyle = css(p.stone)
    ctx.fillRect(hx, hy - hh * s, hw * s, hh * s)
    ctx.fillStyle = css(p.stoneShade)
    ctx.fillRect(hx + hw * s * 0.72, hy - hh * s, hw * s * 0.28, hh * s)
    ctx.fillStyle = css(p.roof)
    ctx.beginPath()
    ctx.moveTo(hx - 3 * s, hy - hh * s)
    ctx.lineTo(hx + 5 * s, hy - (hh + 7) * s)
    ctx.lineTo(hx + (hw - 5) * s, hy - (hh + 7) * s)
    ctx.lineTo(hx + (hw + 3) * s, hy - hh * s)
    ctx.fill()
    ctx.fillStyle = windowColor
    for (let i = 5; i < hw - 4; i += 6) {
      if (!p.night || r() > 0.35) ctx.fillRect(hx + i * s, hy - hh * s * 0.68, 2 * s, hh * s * 0.42)
    }
  }

  // Hoover Tower.
  const tw = 21 * s
  const th = 96 * s
  const left = x - tw / 2
  const top = y - th
  ctx.fillStyle = css(p.stone)
  ctx.fillRect(left, top, tw, th)
  ctx.fillStyle = css(p.stoneShade)
  ctx.fillRect(left + tw * 0.66, top, tw * 0.34, th)
  ctx.fillStyle = css(mix(p.stone, p.stoneShade, 0.55))
  for (let i = 0; i < 3; i++) ctx.fillRect(left + tw * (0.17 + i * 0.27), top + 9 * s, tw * 0.09, th * 0.74)
  ctx.fillStyle = css(p.stone)
  ctx.fillRect(left - 2 * s, top - 2 * s, tw + 4 * s, 3.4 * s)
  // Belfry, arcade, and the red dome.
  ctx.fillRect(left + 2 * s, top - 17 * s, tw - 4 * s, 16 * s)
  ctx.fillStyle = windowColor
  for (let i = 0; i < 3; i++) {
    const ax = left + (4.4 + i * 4.8) * s
    ctx.beginPath()
    ctx.arc(ax + 1.3 * s, top - 11 * s, 1.35 * s, Math.PI, 0)
    ctx.fill()
    ctx.fillRect(ax, top - 11 * s, 2.7 * s, 7.5 * s)
  }
  ctx.fillStyle = css(p.roof)
  ctx.beginPath()
  ctx.moveTo(left, top - 17 * s)
  ctx.quadraticCurveTo(left + 2.5 * s, top - 29 * s, x, top - 31 * s)
  ctx.quadraticCurveTo(left + tw - 2.5 * s, top - 29 * s, left + tw, top - 17 * s)
  ctx.fill()
  ctx.fillStyle = css(p.stoneShade)
  ctx.fillRect(x - 0.9 * s, top - 39 * s, 1.8 * s, 9 * s)

  for (const [ox, oy, ph] of [[-182, 9, 32], [-166, 15, 38], [-118, 13, 30], [-22, 17, 34], [80, 14, 36], [98, 20, 40], [206, 11, 34], [222, 17, 38]]) {
    palm(ctx, x + ox * s, y + (oy + 10) * s, ph * s, p)
  }

  // Trees tuck the buildings into the valley.
  for (let i = 0; i < 260; i++) {
    const tx = x + (r() - 0.5) * 520 * s
    const ty = y + (24 + r() * 30) * s
    const size = (6 + r() * 10) * s
    dab(ctx, tx, ty, size, size * 0.85, -0.7 + r() * 1.4, css(mix(p.valleyNear, r() > 0.55 ? p.oakLight : p.oakDark, 0.3 + r() * 0.35)))
  }

  if (p.night) {
    for (let i = 0; i < 150; i++) {
      const far = r() < 0.45
      const lx = far ? r() * world.w : x + (r() - 0.5) * 760 * s
      const ly = far ? world.horizon - r() * 5 * s : y + (r() * 70 - 32) * s
      ctx.fillStyle = `rgba(255, ${195 + r() * 40}, ${120 + r() * 70}, ${far ? 0.75 : 0.6})`
      ctx.beginPath()
      ctx.arc(lx, ly, (0.6 + r() * 0.7) * s, 0, 7)
      ctx.fill()
    }
  }
}

function hill(ctx: Ctx, world: World, p: Palette, top: (x: number) => number, from: number, to: number, sunSide: 1 | -1, seed: number) {
  const { h, s } = world
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(from, h)
  for (let x = from; x <= to; x += 5) ctx.lineTo(x, top(x))
  ctx.lineTo(to, h)
  ctx.closePath()
  ctx.clip()
  const crest = Math.min(top(from + 1), top(to - 1))
  const g = ctx.createLinearGradient(0, crest, 0, world.horizon + 190 * s)
  g.addColorStop(0, css(p.hillLight))
  g.addColorStop(0.55, css(p.hillMid))
  g.addColorStop(1, css(mix(p.hillMid, p.meadow, 0.65)))
  ctx.fillStyle = g
  ctx.fillRect(from, crest - 20, to - from, h - crest + 20)

  const r = makeRandom(seed)
  const count = Math.round((to - from) * 3.4)
  for (let i = 0; i < count; i++) {
    const x = from + r() * (to - from)
    const t = top(x)
    const depth = Math.pow(r(), 1.2)
    const y = t + depth * 230 * s
    const slope = Math.atan2(top(x + 10) - top(x - 10), 20)
    // Folds in the hillside: bands of light and shade running downslope.
    const fold = noise(x / (62 * s) + depth * 1.4 * sunSide, seed) + slope * sunSide * 0.9
    const tone = fold > 0 ? mix(p.hillMid, p.hillLight, fold * 1.5) : mix(p.hillMid, p.hillShade, -fold * 1.3)
    const color = mix(tone, p.meadow, depth * 0.55 + (r() - 0.5) * 0.18)
    dab(ctx, x, y, (9 + r() * 25) * s * (0.6 + depth), (1.3 + r() * 4) * s, slope * (1 - depth * 0.6) + (r() - 0.5) * 0.35, css(color, 0.55))
  }
  ctx.restore()

  // Sunlit grass along the crest.
  ctx.lineCap = "round"
  for (let x = from; x < to; x += 2.2) {
    const y = top(x)
    dab(ctx, x, y + 1, (2.5 + r() * 3.5) * s, 1.1 * s, -1.57 + (r() - 0.5) * 1.1, css(mix(p.hillLight, p.glow, r() * 0.35), 0.5))
  }
}

export function oak(ctx: Ctx, x: number, y: number, size: number, p: Palette, seed: number, light: 1 | -1) {
  const r = makeRandom(seed)
  // Cast shadow, leaning away from the light.
  for (let i = 0; i < 24; i++) {
    dab(ctx, x - light * r() * size * 0.75, y + (r() - 0.2) * size * 0.12, size * (0.25 + r() * 0.35), size * 0.05, 0.03, css(p.hillShade, 0.24))
  }
  // Trunk that forks low and wide, the way valley oaks do.
  ctx.strokeStyle = css(p.trunk)
  const limbs: [number, number, number][] = [[-0.42, -0.55, 0.055], [0.38, -0.6, 0.06], [-0.1, -0.78, 0.05], [0.6, -0.4, 0.035], [-0.62, -0.38, 0.035]]
  for (const [lx, ly, lw] of limbs) {
    ctx.lineWidth = Math.max(1, size * lw)
    ctx.beginPath()
    ctx.moveTo(x + lx * size * 0.05, y + size * 0.03)
    ctx.bezierCurveTo(x, y - size * 0.2, x + lx * size * 0.35, y - size * 0.25, x + lx * size, y + ly * size)
    ctx.stroke()
  }
  // Canopy: overlapping clumps, dark underneath and lit on the sun side.
  const clumps: [number, number, number][] = [
    [-0.6, -0.5, 0.27], [-0.32, -0.72, 0.31], [0.04, -0.86, 0.33], [0.38, -0.74, 0.31], [0.66, -0.5, 0.27], [0.12, -0.58, 0.28], [-0.2, -0.52, 0.24],
  ]
  const leaves = Math.round(Math.min(130, 34 + size * 0.75))
  for (const pass of [0, 1, 2]) {
    for (const [cx, cy, cr] of clumps) {
      for (let i = 0; i < leaves / (pass === 0 ? 1 : 1.7); i++) {
        const a = r() * 6.283
        const d = Math.sqrt(r()) * cr
        const ox = Math.cos(a) * d
        const oy = Math.sin(a) * d * 0.74
        const lit = (ox * light - oy * 1.1) / cr
        if (pass === 1 && lit < -0.1) continue
        if (pass === 2 && lit < 0.42) continue
        const base = pass === 0 ? p.oakDark : pass === 1 ? p.oakMid : p.oakLight
        const leaf = size * (0.045 + r() * 0.05)
        dab(ctx, x + (cx + ox) * size, y + (cy + oy) * size, leaf * 1.5, leaf, r() * 3.14, css(mix(base, pass === 2 ? p.hillLight : p.oakMid, r() * 0.3), 0.92))
      }
    }
  }
}

/** The Dish: Stanford's 150-foot radio telescope, tilted at the sky. */
function dish(ctx: Ctx, world: World, p: Palette) {
  const { x, y, size } = world.dish
  ctx.save()
  ctx.translate(x, y)
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  const line = (points: number[][], width: number, color: string) => {
    ctx.strokeStyle = color
    ctx.lineWidth = Math.max(0.8, width * size)
    ctx.beginPath()
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px * size, py * size) : ctx.moveTo(px * size, py * size)))
    ctx.stroke()
  }
  const steel = css(p.steel)
  const shade = css(p.steelShade)
  // Alidade: a braced frame on a circular track.
  line([[-0.42, 0], [0.42, 0]], 0.035, shade)
  line([[-0.36, 0], [0, -0.68]], 0.032, shade)
  line([[0.36, 0], [0, -0.68]], 0.032, steel)
  line([[-0.2, 0], [0.18, -0.34], [-0.18, -0.34], [0.2, 0]], 0.017, shade)
  line([[-0.27, -0.17], [0.27, -0.17]], 0.017, steel)

  ctx.translate(0, -0.7 * size)
  ctx.rotate(-0.62)
  // Backing truss.
  for (let i = -4; i <= 4; i++) line([[i * 0.05, 0.08], [i * 0.2, -0.17 - (i * i) / 95]], 0.013, shade)
  // Bowl, seen from slightly below its rim.
  const bowl = ctx.createLinearGradient(-size, 0, size, 0)
  bowl.addColorStop(0, css(p.steel))
  bowl.addColorStop(1, css(p.steelShade))
  ctx.fillStyle = bowl
  ctx.beginPath()
  ctx.moveTo(-size * 0.98, -size * 0.44)
  ctx.quadraticCurveTo(0, size * 0.28, size * 0.98, -size * 0.44)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.ellipse(0, -size * 0.44, size * 0.98, size * 0.2, 0, 0, 7)
  ctx.fillStyle = css(mix(p.steel, p.steelShade, 0.3))
  ctx.fill()
  ctx.save()
  ctx.clip()
  for (let i = -5; i <= 5; i++) line([[0, -0.32], [i * 0.24, -0.68]], 0.008, css(p.steelShade, 0.55))
  for (let i = -3; i <= 3; i++) line([[0, -0.32], [i * 0.4, -0.2]], 0.008, css(p.steelShade, 0.55))
  ctx.restore()
  ctx.beginPath()
  ctx.ellipse(0, -size * 0.44, size * 0.98, size * 0.2, 0, 0, 7)
  ctx.lineWidth = Math.max(1, size * 0.022)
  ctx.strokeStyle = steel
  ctx.stroke()
  // Feed held over the bowl by its tripod.
  line([[-0.62, -0.5], [0, -1.05]], 0.015, shade)
  line([[0.62, -0.5], [0, -1.05]], 0.015, shade)
  line([[0.05, -0.28], [0, -1.05]], 0.015, steel)
  ctx.fillStyle = steel
  ctx.fillRect(-0.055 * size, -1.12 * size, 0.11 * size, 0.12 * size)
  ctx.restore()
}

function trail(ctx: Ctx, world: World, p: Palette) {
  const { w, s, rightHillY, meadowY } = world
  const r = makeRandom(130)
  const x0 = w * 0.8
  const start = [x0, rightHillY(x0) + 8 * s]
  const end = [w * 0.62, meadowY(w * 0.62) + 24 * s]
  for (let i = 0; i < 260; i++) {
    const t = i / 260
    const x = start[0] + (end[0] - start[0]) * t + Math.sin(t * 6.4) * 62 * s * (0.35 + t)
    const y = start[1] + (end[1] - start[1]) * t
    const width = (2.2 + t * t * 15) * s
    dab(ctx, x + (r() - 0.5) * width, y, width * 2.2, width * 0.55, 0.05, css(mix(p.path, p.hillMid, r() * 0.35), 0.72))
  }
}

function meadow(ctx: Ctx, world: World, p: Palette) {
  const { w, h, s, meadowY } = world
  const top = meadowY(w / 2)
  const g = ctx.createLinearGradient(0, top - 20 * s, 0, h)
  g.addColorStop(0, css(mix(p.hillMid, p.meadow, 0.6)))
  g.addColorStop(0.3, css(p.meadow))
  g.addColorStop(1, css(p.meadowDeep))
  fillBelow(ctx, w, h, meadowY, g)
  const r = makeRandom(151)
  const count = Math.round(w * 2.1)
  for (let i = 0; i < count; i++) {
    const x = r() * w
    const t = meadowY(x)
    const depth = Math.pow(r(), 1.1)
    const y = t + depth * (h - t)
    const color = mix(mix(p.hillLight, p.meadow, 0.35 + depth), p.meadowDeep, depth * 0.75)
    dab(ctx, x, y, (6 + depth * 26) * s, (1.2 + r() * 2.8) * s, -1.57 + (r() - 0.5) * 0.9, css(mix(color, p.hillLight, r() * 0.25), 0.5))
  }
}

/** One thing in the picture, and how it should come into being. */
export interface Layer {
  box: { x: number; y: number; w: number; h: number }
  paint: (ctx: Ctx) => void
  /** When it forms, as fractions of the whole. */
  from: number
  to: number
  /** Typical stroke width, and the angle strokes are laid at. */
  brush: number
  angle: number
  /** Where a point falls in the layer's own order, 0 (first) to 1 (last). */
  order: (x: number, y: number) => number
}

/** The landscape from back to front. */
export function layers(world: World, p: Palette): Layer[] {
  const { w, h, s, horizon, sun, tower, dish: d, leftHillY, rightHillY, meadowY } = world
  const span = (x: number, y: number, x2: number, y2: number) => {
    const left = Math.max(0, Math.floor(x))
    const top = Math.max(0, Math.floor(y))
    return { x: left, y: top, w: Math.min(w, Math.ceil(x2)) - left, h: Math.min(h, Math.ceil(y2)) - top }
  }
  const reach = Math.max(sun.x, w - sun.x)
  const list: Layer[] = [
    // Light spreads out from the sun.
    { box: span(0, 0, w, horizon + 24), paint: (c) => sky(c, world, p), from: 0, to: 0.36, brush: 46 * s, angle: -0.04, order: (x, y) => Math.hypot(x - sun.x, (y - sun.y) * 1.25) / Math.hypot(reach, sun.y * 1.25) },
    { box: span(0, horizon - 90 * s, w, horizon + 30 * s), paint: (c) => distance(c, world, p), from: 0.2, to: 0.4, brush: 13 * s, angle: 0, order: (x) => 1 - x / w },
    { box: span(0, horizon + 13 * s, w, horizon + 168 * s), paint: (c) => valley(c, world, p), from: 0.3, to: 0.5, brush: 17 * s, angle: 0.06, order: (_, y) => (y - horizon) / (165 * s) },
    // Buildings rise from the ground up.
    { box: span(tower.x - 385 * s, tower.y - 142 * s, tower.x + 385 * s, tower.y + 70 * s), paint: (c) => campus(c, world, p), from: 0.4, to: 0.6, brush: 9 * s, angle: 0, order: (_, y) => (tower.y + 60 * s - y) / (200 * s) },
    // Hills sweep in from the edges.
    { box: span(w * 0.46 - 8, horizon - 250 * s, w, h), paint: (c) => hill(c, world, p, rightHillY, w * 0.46, w + 6, -1, 201), from: 0.38, to: 0.62, brush: 24 * s, angle: -0.42, order: (x) => (w - x) / (w * 0.54) },
    { box: span(d.x - d.size * 1.7, d.y - d.size * 2.1, d.x + d.size * 1.3, d.y + d.size * 0.1), paint: (c) => dish(c, world, p), from: 0.58, to: 0.72, brush: 9 * s, angle: -0.62, order: (_, y) => (d.y - y) / (d.size * 2) },
    { box: span(0, horizon - 210 * s, w * 0.6 + 8, h), paint: (c) => hill(c, world, p, leftHillY, -6, w * 0.6, 1, 303), from: 0.42, to: 0.66, brush: 24 * s, angle: 0.42, order: (x) => x / (w * 0.6) },
    { box: span(w * 0.55, horizon - 140 * s, w * 0.9, h), paint: (c) => trail(c, world, p), from: 0.62, to: 0.76, brush: 12 * s, angle: -0.3, order: (x) => (w * 0.86 - x) / (w * 0.28) },
  ]

  // Trees grow outward from the foot of the trunk.
  const tree = (x: number, y: number, size: number, seed: number, from: number, to: number): Layer => ({
    box: span(x - size * 1.45, y - size * 1.4, x + size * 1.45, y + size * 0.2),
    paint: (c) => oak(c, x, y, size, p, seed, x > sun.x ? -1 : 1),
    from,
    to,
    brush: Math.max(5, size * 0.13),
    angle: -0.9,
    order: (px, py) => Math.hypot(px - x, py - y) / (size * 1.35),
  })
  const trees: [number, "l" | "r", number, number][] = [
    [0.945, "r", 0, 46], [0.79, "r", 16, 40], [0.735, "r", 34, 48], [0.985, "r", 40, 74],
    [0.055, "l", 4, 64], [0.115, "l", 26, 52], [0.255, "l", 14, 42], [0.32, "l", 32, 36], [0.02, "l", 66, 92], [0.19, "l", 58, 58],
  ]
  trees
    .map(([tx, side, drop, size], i) => ({ x: tx * w, y: (side === "l" ? leftHillY : rightHillY)(tx * w) + drop * s, size: size * s, i }))
    .sort((a, b) => a.y - b.y)
    .forEach((t, n) => list.push(tree(t.x, t.y, t.size, 400 + t.i, 0.58 + n * 0.018, 0.74 + n * 0.018)))

  list.push({ box: span(0, horizon + 115 * s, w, h), paint: (c) => meadow(c, world, p), from: 0.66, to: 0.92, brush: 26 * s, angle: -0.12, order: (x, y) => (y - meadowY(x)) / Math.max(1, h - meadowY(x)) })
  // One big oak on the near right anchors the frame.
  if (w >= 700) list.push(tree(w * 0.93, meadowY(w * 0.93) + 46 * s, 150 * s, 480, 0.76, 1))
  return list
}

/** Paint the complete still landscape. */
export function paintLandscape(ctx: Ctx, world: World, p: Palette) {
  for (const layer of layers(world, p)) {
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    layer.paint(ctx)
  }
}
