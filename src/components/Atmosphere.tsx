import { useEffect, useRef } from 'react'
import type { LayerId } from '../audio/layers'

type Props = {
  active: Partial<Record<LayerId, number>>
  playing: boolean
}

export function Atmosphere({ active, playing }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const activeRef = useRef(active)
  const playingRef = useRef(playing)
  activeRef.current = active
  playingRef.current = playing

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let w = 0
    let h = 0

    type Drop = { x: number; y: number; len: number; speed: number }
    type Ember = { x: number; y: number; vx: number; vy: number; life: number; max: number }
    const drops: Drop[] = []
    const embers: Ember[] = []

    const resize = () => {
      w = canvas.width = window.innerWidth * devicePixelRatio
      h = canvas.height = window.innerHeight * devicePixelRatio
      canvas.style.width = `${window.innerWidth}px`
      canvas.style.height = `${window.innerHeight}px`
    }
    resize()
    window.addEventListener('resize', resize)

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h)

      const levels = activeRef.current
      const isPlaying = playingRef.current
      const rain = isPlaying ? Math.max(levels.rain ?? 0, levels.roof ?? 0) : 0
      const fire = isPlaying ? (levels.fire ?? 0) : 0
      const ocean = isPlaying ? (levels.ocean ?? 0) : 0
      const wind = isPlaying ? (levels.wind ?? 0) : 0
      const night = isPlaying ? (levels.night ?? 0) : 0

      const g = ctx.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.5, w * 0.7)
      const ember = fire * 0.18
      const teal = Math.max(rain, ocean) * 0.14
      g.addColorStop(0, `rgba(${40 + ember * 80}, ${48 + teal * 40}, ${58 + teal * 50}, 0.35)`)
      g.addColorStop(1, 'rgba(8, 10, 14, 0)')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, w, h)

      const targetDrops = Math.floor(rain * 120)
      while (drops.length < targetDrops) {
        drops.push({
          x: Math.random() * w,
          y: Math.random() * h,
          len: (8 + Math.random() * 14) * devicePixelRatio,
          speed: (4 + Math.random() * 8) * devicePixelRatio,
        })
      }
      while (drops.length > targetDrops) drops.pop()

      ctx.strokeStyle = `rgba(180, 210, 230, ${0.15 + rain * 0.35})`
      ctx.lineWidth = devicePixelRatio
      ctx.beginPath()
      for (const d of drops) {
        d.y += d.speed * (1 + wind)
        d.x += wind * 1.5 * devicePixelRatio
        if (d.y > h) {
          d.y = -d.len
          d.x = Math.random() * w
        }
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + wind * 2, d.y + d.len)
      }
      ctx.stroke()

      if (fire > 0.02 && Math.random() < fire * 0.35) {
        embers.push({
          x: w * (0.35 + Math.random() * 0.3),
          y: h * (0.72 + Math.random() * 0.1),
          vx: (Math.random() - 0.5) * 0.6 * devicePixelRatio,
          vy: -(1 + Math.random() * 2) * devicePixelRatio,
          life: 0,
          max: 60 + Math.random() * 80,
        })
      }
      for (let i = embers.length - 1; i >= 0; i--) {
        const e = embers[i]
        e.life++
        e.x += e.vx + Math.sin(t / 400 + e.y) * 0.3
        e.y += e.vy
        const a = (1 - e.life / e.max) * fire
        ctx.fillStyle = `rgba(255, ${140 + Math.random() * 60}, 60, ${a})`
        ctx.beginPath()
        ctx.arc(e.x, e.y, 1.5 * devicePixelRatio, 0, Math.PI * 2)
        ctx.fill()
        if (e.life >= e.max) embers.splice(i, 1)
      }

      if (night > 0.05) {
        ctx.fillStyle = `rgba(230, 220, 180, ${night * 0.4})`
        for (let i = 0; i < 24; i++) {
          const sx = ((Math.sin(i * 12.1) + 1) / 2) * w
          const sy = ((Math.cos(i * 7.7) + 1) / 2) * h * 0.45
          const twinkle = 0.4 + 0.6 * Math.abs(Math.sin(t / 700 + i))
          ctx.globalAlpha = twinkle * night
          ctx.fillRect(sx, sy, devicePixelRatio, devicePixelRatio)
        }
        ctx.globalAlpha = 1
      }

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas className="atmosphere" ref={canvasRef} aria-hidden />
}
