import type { Layer } from "./paint"
import { makeRandom, type World } from "./world"

interface Stroke { at: number; x: number; y: number; len: number; width: number; angle: number; skew: number }

interface Forming {
  layer: Layer
  /** The layer finished, and as much of it as the brush has reached. */
  done: HTMLCanvasElement
  shown: HTMLCanvasElement
  shownCtx: CanvasRenderingContext2D
  strokes: Stroke[]
  first: number
}

/** How long one stroke takes to travel, as a fraction of its layer. */
const TRAVEL = 0.2

const smooth = (t: number) => t * t * (3 - 2 * t)

/**
 * Builds the picture the way a painter would: back to front, each thing in its
 * own layer with its own brush, order and direction. Strokes are loaded with
 * the finished layer's colours and travel across the canvas as they land.
 */
export class Reveal {
  private forming: Forming[]

  constructor(private ctx: CanvasRenderingContext2D, private world: World, layers: Layer[], private scale: number) {
    this.forming = layers.map((layer, i) => this.prepare(layer, 600 + i))
  }

  private surface(layer: Layer) {
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(layer.box.w * this.scale))
    canvas.height = Math.max(1, Math.round(layer.box.h * this.scale))
    const ctx = canvas.getContext("2d")!
    ctx.setTransform(this.scale, 0, 0, this.scale, -layer.box.x * this.scale, -layer.box.y * this.scale)
    ctx.lineCap = "round"
    ctx.lineJoin = "round"
    return { canvas, ctx }
  }

  private prepare(layer: Layer, seed: number): Forming {
    const { box, brush, angle, order } = layer
    const done = this.surface(layer)
    layer.paint(done.ctx)
    const shown = this.surface(layer)
    const pattern = shown.ctx.createPattern(done.canvas, "no-repeat")
    pattern?.setTransform(new DOMMatrix().translate(box.x, box.y).scale(1 / this.scale))
    if (pattern) shown.ctx.strokeStyle = pattern

    const r = makeRandom(seed)
    const len = brush * 5.5
    const count = Math.round(Math.min(1100, Math.max(40, (box.w * box.h * 4.2) / (len * brush))))
    const strokes = Array.from({ length: count }, () => {
      const x = box.x + r() * box.w
      const y = box.y + r() * box.h
      const place = Math.max(0, Math.min(1, order(x, y)))
      return {
        at: Math.max(0, Math.min(1, place * 0.86 + r() * 0.14)) * (1 - TRAVEL),
        x,
        y,
        len: len * (0.55 + r() * 0.9),
        width: brush * (0.65 + r() * 0.8),
        angle: angle + (r() - 0.5) * 0.38,
        skew: r() * 9,
      }
    }).sort((a, b) => a.at - b.at)
    return { layer, done: done.canvas, shown: shown.canvas, shownCtx: shown.ctx, strokes, first: 0 }
  }

  private brush(ctx: CanvasRenderingContext2D, b: Stroke, travelled: number) {
    const cos = Math.cos(b.angle)
    const sin = Math.sin(b.angle)
    ctx.lineWidth = b.width / 4.4
    ctx.beginPath()
    // Separate bristles, starting and lifting unevenly.
    for (let i = -2; i <= 2; i++) {
      const start = -0.5 + Math.sin(b.skew + i * 4.1) * 0.11
      const end = start + (1 + Math.sin(b.skew * 2 + i * 2.7) * 0.12) * travelled
      const off = (i * b.width) / 4.6
      const ox = b.x - sin * off
      const oy = b.y + cos * off
      ctx.moveTo(ox + cos * b.len * start, oy + sin * b.len * start)
      ctx.lineTo(ox + cos * b.len * end, oy + sin * b.len * end)
    }
    ctx.stroke()
  }

  /** Bring the picture to `progress` (0..1). */
  advance(progress: number) {
    const { ctx, world } = this
    ctx.clearRect(0, 0, world.w, world.h)
    for (const f of this.forming) {
      const { box, from, to } = f.layer
      const t = Math.min(1, (progress - from) / (to - from))
      if (t <= 0) continue
      if (t < 1) {
        for (let i = f.first; i < f.strokes.length && f.strokes[i].at <= t; i++) {
          const travelled = Math.min(1, (t - f.strokes[i].at) / TRAVEL)
          this.brush(f.shownCtx, f.strokes[i], smooth(travelled))
          if (travelled >= 1 && i === f.first) f.first++
        }
        ctx.drawImage(f.shown, box.x, box.y, box.w, box.h)
      }
      // The last gaps between strokes close softly.
      ctx.globalAlpha = t >= 1 ? 1 : smooth(Math.max(0, (t - 0.6) / 0.4))
      if (ctx.globalAlpha > 0) ctx.drawImage(f.done, box.x, box.y, box.w, box.h)
      ctx.globalAlpha = 1
    }
  }
}
