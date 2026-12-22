"use client"

import { useEffect, useRef } from "react"
import { Life } from "@/lib/foothills/life"
import { layers, paintLandscape } from "@/lib/foothills/paint"
import { Reveal } from "@/lib/foothills/reveal"
import { DAY, NIGHT, makeWorld, type World } from "@/lib/foothills/world"

const MAX_FPS = 40
/** On load the picture paints itself in, then the meadow grows. */
const PAINT_MS = 5400
const GROW_START_MS = 4500
const GROW_MS = 2000
/** Finished stills kept for pages already seen, so returning is instant. */
const KEEP_STILLS = 6

/**
 * The site's landscape: a painted still for day and one for night
 * (same strokes, different light) under a canvas for grass, flowers and sky
 * life. On load it forms stroke by stroke. The page's text decides where the horizon sits, so words always land
 * on open sky. Clicking the meadow plants poppies.
 */
export function FoothillsScene({ contentId }: { contentId: string }) {
  const rootRef = useRef<HTMLDivElement>(null)
  const dayRef = useRef<HTMLCanvasElement>(null)
  const nightRef = useRef<HTMLCanvasElement>(null)
  const lifeRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const lifeCanvas = lifeRef.current
    const content = document.getElementById(contentId)
    const lifeCtx = lifeCanvas?.getContext("2d")
    if (!root || !lifeCanvas || !lifeCtx || !content) return

    const html = document.documentElement
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const isNight = () => html.classList.contains("dark")
    let disposed = false
    let world: World | null = null
    let life: Life | null = null
    let markPath = ""
    let painted = { day: false, night: false }
    let raf = 0
    let last = 0
    let reveal: Reveal | null = null
    /** Time spent forming; counts only frames that were actually shown. */
    let formed = still || html.classList.contains("scene-formed") ? Infinity : 0
    const stills: { night: boolean; w: number; h: number; horizon: number; canvas: HTMLCanvasElement }[] = []
    let visible = true
    let resizeTimer: ReturnType<typeof setTimeout> | undefined
    let warmTimer: ReturnType<typeof setTimeout> | undefined

    const fit = (canvas: HTMLCanvasElement, w: number, h: number, maxScale: number) => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxScale)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    const markFormed = () => {
      root.dataset.formed = "true"
      try {
        sessionStorage.setItem("scene-formed", "1")
      } catch {
        // Storage blocked: it simply forms again next time.
      }
    }

    /** The finished picture for a world, from the cache when it's there. */
    const stillFor = (at: World, night: boolean) => {
      // Measured heights can be a pixel off; that's still the same picture.
      const close = (a: number, b: number) => Math.abs(a - b) <= 2
      const found = stills.findIndex((k) => k.night === night && k.w === at.w && close(k.h, at.h) && close(k.horizon, at.horizon))
      const [kept] = found < 0 ? [] : stills.splice(found, 1)
      const canvas = kept?.canvas ?? document.createElement("canvas")
      if (!kept) {
        fit(canvas, at.w, at.h, 2)
        const ctx = canvas.getContext("2d")
        if (ctx) paintLandscape(ctx, at, night ? NIGHT : DAY)
      }
      // Most recently used last, so the stalest is dropped first.
      stills.push(kept ?? { night, w: at.w, h: at.h, horizon: at.horizon, canvas })
      if (stills.length > KEEP_STILLS) stills.shift()
      return canvas
    }

    /** Paint the other tabs' views while nothing else is going on. */
    const warm = () => {
      clearTimeout(warmTimer)
      if (!world || formed < PAINT_MS + GROW_MS) {
        warmTimer = setTimeout(warm, 600)
        return
      }
      const night = isNight()
      const { w, h } = world
      const top = content.getBoundingClientRect().top - root.getBoundingClientRect().top
      const around = (content.parentElement?.offsetHeight ?? h) - content.offsetHeight
      const queue = [...document.querySelectorAll<HTMLElement>("[data-measure]")].map((el) => {
        const tall = el.getBoundingClientRect().height
        return makeWorld(w, Math.max(window.innerHeight, Math.round(tall + around)), window.innerHeight, top + tall)
      })
      const next = () => {
        const at = queue.shift()
        if (disposed || !at || world?.w !== w || isNight() !== night) return
        stillFor(at, night)
        warmTimer = setTimeout(next, 60)
      }
      next()
    }

    const paintCurrent = () => {
      if (!world) return
      reveal = null
      const key = isNight() ? "night" : "day"
      const canvas = key === "night" ? nightRef.current : dayRef.current
      const ctx = canvas?.getContext("2d")
      if (!canvas || !ctx || painted[key]) return
      fit(canvas, world.w, world.h, 2)
      const palette = key === "night" ? NIGHT : DAY
      if (formed === 0) {
        reveal = new Reveal(ctx, world, layers(world, palette), canvas.width / world.w)
      } else {
        ctx.drawImage(stillFor(world, key === "night"), 0, 0, world.w, world.h)
        markFormed()
      }
      painted[key] = true
    }

    const drawLife = (now: number) => life?.draw(lifeCtx, isNight() ? NIGHT : DAY, still ? 4 : now / 1000, now, Math.min(1, Math.max(0, (formed - GROW_START_MS) / GROW_MS)))

    const frame = (now: number) => {
      raf = 0
      if (now - last >= 1000 / MAX_FPS - 2) {
        formed += Math.min(60, now - last)
        last = now
        if (reveal) {
          reveal.advance(formed / PAINT_MS)
          if (formed >= GROW_START_MS) {
            if (!root.dataset.formed) markFormed()
          }
          if (formed >= PAINT_MS) {
            reveal = null
            const ctx = (isNight() ? nightRef : dayRef).current?.getContext("2d")
            if (world && ctx) ctx.drawImage(stillFor(world, isNight()), 0, 0, world.w, world.h)
          }
        }
        drawLife(now)
      }
      run()
    }
    const run = () => {
      if (!raf && !still && visible && !document.hidden && life) raf = requestAnimationFrame(frame)
    }

    const build = () => {
      const w = root.clientWidth
      const h = root.clientHeight
      const contentBottom = content.getBoundingClientRect().bottom - root.getBoundingClientRect().top
      const next = makeWorld(w, h, window.innerHeight, contentBottom)
      if (world && world.w === w && world.h === h && Math.abs(world.horizon - next.horizon) < 4) return
      const resized = world?.w !== w
      // A layout or theme change mid-way skips to the finished picture.
      if (world) formed = Infinity
      world = next
      painted = { day: false, night: false }
      paintCurrent()
      fit(lifeCanvas, w, h, 1.5)
      life = new Life(world, markPath)
      drawLife(performance.now())
      root.dataset.ready = "true"
      if (resized) warm()
      run()
    }

    const onMove = (e: PointerEvent) => {
      if (!life || e.pointerType === "touch") return
      const r = root.getBoundingClientRect()
      const x = e.clientX - r.left
      life.pointer.vx = life.pointer.active ? x - life.pointer.x : 0
      life.pointer.x = x
      life.pointer.y = e.clientY - r.top
      life.pointer.active = true
    }
    const onLeave = () => {
      if (life) life.pointer.active = false
    }
    const onClick = (e: MouseEvent) => {
      if (!life || (e.target as Element).closest("a, button, p")) return
      const r = root.getBoundingClientRect()
      if (life.plant(e.clientX - r.left, e.clientY - r.top, still ? -9999 : performance.now()) && still) drawLife(0)
    }
    const onResize = () => {
      clearTimeout(resizeTimer)
      // A new page only changes the height. Resize observers run before the
      // browser paints, so redrawing here means the swap is never seen.
      if (world && world.w === root.clientWidth) build()
      else resizeTimer = setTimeout(build, 140)
    }

    const theme = new MutationObserver(() => {
      if (formed < PAINT_MS + GROW_MS) {
        formed = Infinity
        painted = { day: false, night: false }
      }
      paintCurrent()
      drawLife(performance.now())
      warm()
    })
    const sizes = new ResizeObserver(onResize)
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      run()
    })

    Promise.all([
      fetch("/hedwig-h.svg").then((res) => res.text()).catch(() => ""),
      document.fonts.ready,
    ]).then(([svg]) => {
      if (disposed) return
      markPath = svg.match(/ d="([^"]+)"/)?.[1] ?? ""
      build()
      theme.observe(html, { attributes: true, attributeFilter: ["class"] })
      sizes.observe(root)
      sizes.observe(content)
      seen.observe(root)
    })
    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    document.addEventListener("click", onClick)
    document.addEventListener("visibilitychange", run)

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      clearTimeout(resizeTimer)
      clearTimeout(warmTimer)
      theme.disconnect()
      sizes.disconnect()
      seen.disconnect()
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("pointerleave", onLeave)
      document.removeEventListener("click", onClick)
      document.removeEventListener("visibilitychange", run)
    }
  }, [contentId])

  return (
    <div ref={rootRef} className="foothills" aria-hidden="true">
      <canvas ref={dayRef} className="foothills__still foothills__still--day" />
      <canvas ref={nightRef} className="foothills__still foothills__still--night" />
      <canvas ref={lifeRef} className="foothills__life" />
    </div>
  )
}
