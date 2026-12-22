import { css, makeRandom, mix, noise, type Palette, type World } from "./world"

type Ctx = CanvasRenderingContext2D

interface Blade { x: number; y: number; len: number; lean: number; depth: number }
interface Flower { x: number; y: number; stem: number; size: number; depth: number; kind: "poppy" | "lupine"; phase: number; born: number }

export interface Pointer { x: number; y: number; vx: number; active: boolean }

/** Everything that moves: grass and flowers in the wind, hawks, kite, water. */
export class Life {
  private blades: Blade[][] = []
  private flowers: Flower[] = []
  private stars: { x: number; y: number; r: number; phase: number }[] = []
  readonly pointer: Pointer = { x: -999, y: -999, vx: 0, active: false }
  private mark: Path2D

  constructor(private world: World, markPath: string) {
    this.mark = new Path2D(markPath)
    const { w, h, s, meadowY, horizon } = world
    const r = makeRandom(900)
    const total = Math.round(Math.min(1900, w * 1.35))
    this.blades = [[], [], [], [], []]
    for (let i = 0; i < total; i++) {
      const x = r() * (w + 40) - 20
      const depth = Math.pow(r(), 0.75)
      const top = meadowY(x) + 34 * s
      const shade = Math.min(4, Math.max(0, Math.floor((1 - depth) * 3.2 + r() * 2.2)))
      this.blades[shade].push({ x, y: top + depth * (h + 14 - top), len: (9 + depth * 34 + r() * 14) * s, lean: (r() - 0.5) * 0.5, depth })
    }
    // Poppies grow in drifts: dense at the heart, thinning outward.
    const drifts = Math.round(Math.max(6, w / 105))
    for (let i = 0; i < drifts; i++) {
      const cx = ((i + 0.15 + r() * 0.7) / drifts) * w
      const cy = Math.pow(r(), 0.85)
      const kind = i % 4 === 1 ? "lupine" : "poppy"
      const n = kind === "lupine" ? 5 + r() * 5 : 7 + r() * 14
      for (let j = 0; j < n; j++) {
        const spread = (r() + r() + r() - 1.5) * 2
        const x = cx + spread * (55 + cy * 60) * s
        const top = meadowY(x) + 40 * s
        const depth = Math.max(0.02, Math.min(1, cy + (r() + r() - 1) * 0.16))
        const y = top + depth * (h - 6 - top)
        // Leave plain grass behind the footer text.
        if (y > h - (w > 1100 ? 58 : 96) && x < (w > 1100 ? w / 2 : 270)) continue
        this.addFlower(x, y, r(), -9999, kind)
      }
    }
    for (let i = 0; i < 26; i++) {
      this.stars.push({ x: (r() < 0.5 ? r() * 0.24 : 0.76 + r() * 0.24) * w, y: r() * horizon * 0.72, r: 0.8 + r() * 0.8, phase: r() * 6.28 })
    }
  }

  private addFlower(x: number, y: number, seed: number, born: number, kind: Flower["kind"] = "poppy") {
    const { h, s, meadowY } = this.world
    const top = meadowY(x) + 40 * s
    const depth = Math.max(0, Math.min(1, (y - top) / Math.max(1, h - top)))
    const r = makeRandom(Math.round(seed * 1e6) + Math.round(x))
    this.flowers.push({
      x,
      y,
      stem: (12 + depth * 27 + r() * 9) * s,
      size: (3 + depth * 6.4 + r() * 1.6) * s,
      depth,
      kind,
      phase: r() * 6.28,
      born,
    })
    this.flowers.sort((a, b) => a.y - b.y)
  }

  /** Grow a small cluster of poppies; returns false outside the meadow. */
  plant(x: number, y: number, now: number): boolean {
    if (y < this.world.meadowY(x) + 26 * this.world.s) return false
    for (let i = 0; i < 4; i++) {
      this.addFlower(x + (i ? (Math.random() - 0.5) * 54 : 0) * this.world.s, y + (i ? Math.random() * 18 : 8) * this.world.s, Math.random(), now + i * 110)
    }
    if (this.flowers.length > 320) this.flowers = this.flowers.filter((f) => f.born < 0 || now - f.born < 60000)
    return true
  }

  /** Sideways push at a point: rolling gusts, plus the cursor brushing past. */
  private wind(x: number, y: number, t: number) {
    const gust = noise(x / 330 - t * 0.55, 31)
    let push = 0.13 + gust * 0.2 + Math.sin(t * 2.1 + x * 0.021) * 0.045
    if (this.pointer.active) {
      const dx = x - this.pointer.x
      const dy = y - 20 - this.pointer.y
      const near = Math.exp(-(dx * dx + dy * dy) / (78 * 78))
      push += near * (Math.sign(dx || 1) * 0.35 + Math.max(-0.9, Math.min(0.9, this.pointer.vx * 0.045)))
    }
    return push
  }

  /** `grown` runs 0..1 as the meadow comes up on load. */
  draw(ctx: Ctx, p: Palette, t: number, now: number, grown = 1) {
    const { w, h } = this.world
    ctx.clearRect(0, 0, w, h)
    if (grown === 0) return
    ctx.globalAlpha = Math.min(1, grown * 2.5)
    ctx.lineCap = "round"
    this.pointer.vx *= 0.92
    // Bright stars and hawks need open margins, so they never cross the text.
    if (p.night && w >= 1000) this.twinkle(ctx, p, t)
    this.water(ctx, p, t)
    if (!p.night && w >= 1000) this.hawks(ctx, p, t)
    this.kite(ctx, p, t)
    if (p.night) this.beacon(ctx, t)
    ctx.globalAlpha = 1
    this.meadow(ctx, p, t, now, grown)
  }

  private twinkle(ctx: Ctx, p: Palette, t: number) {
    for (const s of this.stars) {
      const a = 0.35 + 0.6 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.3 + s.phase), 2)
      ctx.strokeStyle = css(p.glow, a)
      ctx.lineWidth = 0.8
      const l = s.r * 3.4 * a
      ctx.beginPath()
      ctx.moveTo(s.x - l, s.y)
      ctx.lineTo(s.x + l, s.y)
      ctx.moveTo(s.x, s.y - l)
      ctx.lineTo(s.x, s.y + l)
      ctx.stroke()
    }
  }

  private water(ctx: Ctx, p: Palette, t: number) {
    const { sun, horizon, s, w, leftHillY, rightHillY } = this.world
    for (let i = 0; i < 26; i++) {
      const x = sun.x + noise(i * 3.7, 2) * 105 * s
      const y = horizon + (2 + (i % 8) * 1.8) * s
      if (x < 0 || x > w || leftHillY(x) < y + 2 || (x > w * 0.46 && rightHillY(x) < y + 2)) continue
      const a = Math.max(0, Math.sin(t * 1.7 + i * 2.4))
      ctx.strokeStyle = css(p.bayLight, a * 0.9)
      ctx.lineWidth = 1.1 * s
      ctx.beginPath()
      ctx.moveTo(x - 6 * s * a, y)
      ctx.lineTo(x + 6 * s * a, y)
      ctx.stroke()
    }
  }

  private hawks(ctx: Ctx, p: Palette, t: number) {
    const { w, horizon, s } = this.world
    const birds = [[0.83, 0.34, 0.11, 1], [0.79, 0.48, 0.085, 0.72], [0.07, 0.7, 0.1, 0.62]]
    birds.forEach(([bx, by, speed, k], i) => {
      const a = t * speed * 2 + i * 2.2
      const x = bx * w + Math.cos(a) * 62 * s
      const y = by * horizon + Math.sin(a) * 17 * s
      const span = 12 * s * k * (0.72 + 0.28 * Math.abs(Math.sin(a)))
      const flap = Math.sin(t * 5 + i) * Math.max(0, noise(t * 0.4, i + 60)) * 4
      const tilt = Math.cos(a) * 0.2
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(tilt)
      ctx.strokeStyle = css(mix(p.trunk, p.skyMid, 0.28))
      ctx.lineWidth = 1.7 * s * k
      ctx.beginPath()
      ctx.moveTo(-span, -3 * k + flap)
      ctx.quadraticCurveTo(-span * 0.45, -5 * k, 0, 0)
      ctx.quadraticCurveTo(span * 0.45, -5 * k, span, -3 * k + flap)
      ctx.stroke()
      ctx.restore()
    })
  }

  private beacon(ctx: Ctx, t: number) {
    const { dish, tower, s } = this.world
    const lights = [
      [dish.x - Math.sin(0.62) * 1.12 * dish.size, dish.y - (0.7 + Math.cos(0.62) * 1.12) * dish.size, 0],
      [tower.x, tower.y - 136 * s, 1.6],
    ]
    for (const [x, y, phase] of lights) {
      const a = Math.pow(0.5 + 0.5 * Math.sin(t * 1.7 + phase), 4)
      const g = ctx.createRadialGradient(x, y, 0, x, y, 13 * s)
      g.addColorStop(0, `rgba(255, 92, 76, ${0.2 + a * 0.8})`)
      g.addColorStop(1, "rgba(255, 92, 76, 0)")
      ctx.fillStyle = g
      ctx.fillRect(x - 14 * s, y - 14 * s, 28 * s, 28 * s)
    }
  }

  /** Someone on the hill flying a kite with the Hedwig mark on it. */
  private kite(ctx: Ctx, p: Palette, t: number) {
    const k = this.world.kite
    if (!k) return
    const s = this.world.s
    const gust = noise(t * 0.35, 71)
    const x = k.x + Math.sin(t * 0.43) * 17 * s + gust * 12 * s
    const y = k.y + Math.sin(t * 0.61 + 1) * 11 * s - gust * 9 * s
    const tilt = -0.2 + Math.sin(t * 0.8) * 0.07 + gust * 0.13
    const down = (dist: number, off = 0) => [x - Math.sin(tilt) * dist + Math.cos(tilt) * off, y + Math.cos(tilt) * dist + Math.sin(tilt) * off]

    ctx.strokeStyle = css(mix(p.trunk, p.skyMid, p.night ? 0.6 : 0.42), 0.6)
    ctx.lineWidth = 0.8
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + (k.handX - x) * 0.35, y + (k.handY - y) * 0.75, k.handX, k.handY)
    ctx.stroke()

    // Tail, trailing behind each move of the kite.
    let [px, py] = down(k.size * 1.18)
    ctx.strokeStyle = css(p.roof)
    ctx.lineWidth = 1.7 * s
    ctx.beginPath()
    ctx.moveTo(px, py)
    const knots: number[][] = []
    for (let i = 1; i <= 26; i++) {
      px += (-1.3 + Math.sin(t * 2.6 - i * 0.42) * i * 0.13) * s
      py += 3.5 * s
      ctx.lineTo(px, py)
      if (i % 6 === 0) knots.push([px, py, Math.sin(t * 3 - i)])
    }
    ctx.stroke()
    knots.forEach(([kx, ky, a], i) => {
      ctx.save()
      ctx.translate(kx, ky)
      ctx.rotate(a * 0.4)
      ctx.fillStyle = css(i % 2 ? p.poppyLight : p.roof)
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-6 * s, -3.4 * s)
      ctx.lineTo(-6 * s, 3.4 * s)
      ctx.lineTo(6 * s, -3.4 * s)
      ctx.lineTo(6 * s, 3.4 * s)
      ctx.fill()
      ctx.restore()
    })

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(tilt)
    const half = k.size * 0.86
    const top = -k.size
    const bottom = k.size * 1.18
    const sail = (points: number[][], color: string) => {
      ctx.fillStyle = color
      ctx.beginPath()
      points.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)))
      ctx.closePath()
      ctx.fill()
    }
    const cloth = mix(p.steel, p.poppyLight, p.night ? 0.05 : 0.06)
    sail([[0, top], [half, -k.size * 0.1], [0, bottom], [-half, -k.size * 0.1]], css(cloth))
    sail([[0, top], [half, -k.size * 0.1], [0, bottom]], css(mix(cloth, p.steelShade, 0.18)))
    ctx.strokeStyle = css(p.roof)
    ctx.lineWidth = 2.3 * s
    ctx.lineJoin = "round"
    ctx.beginPath()
    ctx.moveTo(0, top)
    ctx.lineTo(half, -k.size * 0.1)
    ctx.lineTo(0, bottom)
    ctx.lineTo(-half, -k.size * 0.1)
    ctx.closePath()
    ctx.stroke()
    // The mark is drawn on a 798 x 997 grid.
    const m = (k.size * 0.86) / 997
    ctx.scale(m, m)
    ctx.translate(-399, -498 - 60)
    ctx.fillStyle = p.night ? "#141a38" : "#1d1f22"
    ctx.fill(this.mark)
    ctx.restore()

    // The person holding the line.
    ctx.strokeStyle = css(p.trunk)
    ctx.lineWidth = 2.6 * s
    ctx.beginPath()
    ctx.moveTo(k.handX + 5 * s, k.handY + 3 * s)
    ctx.lineTo(k.handX + 5 * s, k.handY + 10 * s)
    ctx.stroke()
    ctx.lineWidth = 1.4 * s
    ctx.beginPath()
    ctx.moveTo(k.handX, k.handY)
    ctx.lineTo(k.handX + 5 * s, k.handY + 4 * s)
    ctx.moveTo(k.handX + 5 * s, k.handY + 10 * s)
    ctx.lineTo(k.handX + 3 * s, k.handY + 17 * s)
    ctx.moveTo(k.handX + 5 * s, k.handY + 10 * s)
    ctx.lineTo(k.handX + 7.5 * s, k.handY + 17 * s)
    ctx.stroke()
    ctx.fillStyle = css(p.trunk)
    ctx.beginPath()
    ctx.arc(k.handX + 5 * s, k.handY - 0.8 * s, 2.3 * s, 0, 7)
    ctx.fill()
  }

  private meadow(ctx: Ctx, p: Palette, t: number, now: number, grown: number) {
    const s = this.world.s
    const up = (delay: number, span: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, (grown - delay) / span)), 3)
    this.blades.forEach((group, shade) => {
      ctx.strokeStyle = css(p.grass[shade], 0.92)
      ctx.lineWidth = (1.25 + (4 - shade) * 0.2) * s
      ctx.beginPath()
      for (const b of group) {
        const len = b.len * up(b.depth * 0.25, 0.5)
        const bend = (b.lean + this.wind(b.x, b.y, t)) * len
        ctx.moveTo(b.x, b.y)
        ctx.quadraticCurveTo(b.x + bend * 0.25, b.y - len * 0.6, b.x + bend, b.y - len * (1 - Math.min(0.35, Math.abs(bend / (len || 1)) * 0.2)))
      }
      ctx.stroke()
    })

    for (const f of this.flowers) {
      const age = f.born < 0 ? up(0.3 + (f.phase / 6.28) * 0.35, 0.35) : Math.max(0, Math.min(1, (now - f.born) / 900))
      if (age === 0) continue
      const grow = 1 - Math.pow(1 - age, 3)
      const stem = f.stem * grow
      const bend = this.wind(f.x, f.y, t) * stem * 0.8
      const x = f.x + bend
      const y = f.y - stem
      ctx.strokeStyle = css(p.grass[1])
      ctx.lineWidth = 1.2 * s
      ctx.beginPath()
      ctx.moveTo(f.x, f.y)
      ctx.quadraticCurveTo(f.x + bend * 0.2, f.y - stem * 0.6, x, y)
      ctx.stroke()
      const size = f.size * grow
      if (f.kind === "lupine") {
        for (let i = 0; i < 6; i++) {
          const k = i / 6
          ctx.fillStyle = css(mix(p.lupine, p.cloud, k * 0.35))
          ctx.beginPath()
          ctx.ellipse(f.x + bend * (1 - k * 0.3), y + (i - 3) * size * 0.5, size * (0.3 + k * 0.38), size * 0.32, 0, 0, 7)
          ctx.fill()
        }
        continue
      }
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(bend * 0.022 + Math.sin(f.phase) * 0.3)
      // A California poppy: back petals, then two cupped front petals.
      ctx.fillStyle = css(mix(p.poppyLight, p.poppy, 0.25))
      ctx.beginPath()
      ctx.ellipse(0, -size * 0.35, size * 0.86, size * 0.62, 0, 0, 7)
      ctx.fill()
      ctx.fillStyle = css(p.poppy)
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(0, size * 0.5)
        ctx.bezierCurveTo(side * size * 1.25, size * 0.35, side * size * 1.25, -size * 0.75, side * size * 0.62, -size * 0.66)
        ctx.bezierCurveTo(side * size * 0.3, -size * 0.55, side * size * 0.05, -size * 0.2, 0, size * 0.5)
        ctx.fill()
      }
      ctx.fillStyle = css(p.poppyLight, 0.8)
      ctx.beginPath()
      ctx.ellipse(0, -size * 0.28, size * 0.27, size * 0.18, 0, 0, 7)
      ctx.fill()
      ctx.restore()
    }
  }
}
