import { createNoiseBuffer, loopNoise } from './noise'

export type LayerId =
  | 'rain'
  | 'thunder'
  | 'fire'
  | 'wind'
  | 'ocean'
  | 'stream'
  | 'night'
  | 'birds'

export type LayerMeta = {
  id: LayerId
  name: string
  hint: string
  accent: string
}

export const LAYER_META: LayerMeta[] = [
  { id: 'rain', name: 'Rain', hint: 'soft window rain', accent: '#7eb8c9' },
  { id: 'thunder', name: 'Thunder', hint: 'distant rumbles', accent: '#9aa7c2' },
  { id: 'fire', name: 'Fire', hint: 'crackle & embers', accent: '#e08a4a' },
  { id: 'wind', name: 'Wind', hint: 'open air draft', accent: '#a8c5b5' },
  { id: 'ocean', name: 'Ocean', hint: 'shore waves', accent: '#5b9bb0' },
  { id: 'stream', name: 'Stream', hint: 'brook over stones', accent: '#6db3a0' },
  { id: 'night', name: 'Night', hint: 'crickets & hush', accent: '#c4b27a' },
  { id: 'birds', name: 'Birds', hint: 'sparse morning calls', accent: '#d4a574' },
]

export type LayerHandle = {
  gain: GainNode
  stop: () => void
}

type Builder = (ctx: AudioContext, out: GainNode) => () => void

const builders: Record<LayerId, Builder> = {
  rain(ctx, out) {
    const noise = createNoiseBuffer(ctx, 3, 'white')
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1400
    filter.Q.value = 0.7

    const drip = ctx.createBiquadFilter()
    drip.type = 'highpass'
    drip.frequency.value = 600

    const wet = ctx.createGain()
    wet.gain.value = 0.55

    filter.connect(drip)
    drip.connect(wet)
    wet.connect(out)

    const src = loopNoise(ctx, noise, filter)

    // Slow shimmer on filter
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.07
    lfoGain.gain.value = 280
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    return () => {
      src.stop()
      lfo.stop()
    }
  },

  thunder(ctx, out) {
    const rumbleGain = ctx.createGain()
    rumbleGain.gain.value = 0
    rumbleGain.connect(out)

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 120
    filter.connect(rumbleGain)

    const noise = createNoiseBuffer(ctx, 4, 'brown')
    const src = loopNoise(ctx, noise, filter)

    let cancelled = false
    let timer = 0

    const boom = () => {
      if (cancelled) return
      const now = ctx.currentTime
      rumbleGain.gain.cancelScheduledValues(now)
      rumbleGain.gain.setValueAtTime(0, now)
      rumbleGain.gain.linearRampToValueAtTime(0.9, now + 0.08)
      rumbleGain.gain.exponentialRampToValueAtTime(0.001, now + 2.8 + Math.random() * 2)
      filter.frequency.setValueAtTime(80 + Math.random() * 60, now)
      filter.frequency.exponentialRampToValueAtTime(40, now + 2)

      const wait = 8 + Math.random() * 18
      timer = window.setTimeout(boom, wait * 1000)
    }

    timer = window.setTimeout(boom, 3000 + Math.random() * 5000)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      src.stop()
    }
  },

  fire(ctx, out) {
    const noise = createNoiseBuffer(ctx, 2, 'pink')
    const low = ctx.createBiquadFilter()
    low.type = 'lowpass'
    low.frequency.value = 400

    const crackle = ctx.createBiquadFilter()
    crackle.type = 'bandpass'
    crackle.frequency.value = 2200
    crackle.Q.value = 4

    const lowGain = ctx.createGain()
    lowGain.gain.value = 0.45
    const crackGain = ctx.createGain()
    crackGain.gain.value = 0.22

    low.connect(lowGain)
    crackle.connect(crackGain)
    lowGain.connect(out)
    crackGain.connect(out)

    const srcA = loopNoise(ctx, noise, low)
    const srcB = loopNoise(ctx, noise, crackle)

    // Crackling envelope
    let cancelled = false
    let timer = 0
    const pop = () => {
      if (cancelled) return
      const now = ctx.currentTime
      crackGain.gain.cancelScheduledValues(now)
      crackGain.gain.setValueAtTime(0.05, now)
      crackGain.gain.linearRampToValueAtTime(0.35 + Math.random() * 0.3, now + 0.01)
      crackGain.gain.exponentialRampToValueAtTime(0.05, now + 0.08 + Math.random() * 0.12)
      crackle.frequency.setValueAtTime(1600 + Math.random() * 2400, now)
      timer = window.setTimeout(pop, 40 + Math.random() * 220)
    }
    pop()

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.value = 0.15
    lfoGain.gain.value = 80
    lfo.connect(lfoGain)
    lfoGain.connect(low.frequency)
    lfo.start()

    return () => {
      cancelled = true
      window.clearTimeout(timer)
      srcA.stop()
      srcB.stop()
      lfo.stop()
    }
  },

  wind(ctx, out) {
    const noise = createNoiseBuffer(ctx, 4, 'pink')
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 500
    filter.Q.value = 0.6

    const amp = ctx.createGain()
    amp.gain.value = 0.35

    filter.connect(amp)
    amp.connect(out)

    const src = loopNoise(ctx, noise, filter)

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.05
    lfoGain.gain.value = 350
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    const ampLfo = ctx.createOscillator()
    const ampDepth = ctx.createGain()
    ampLfo.frequency.value = 0.08
    ampDepth.gain.value = 0.12
    ampLfo.connect(ampDepth)
    ampDepth.connect(amp.gain)
    ampLfo.start()

    return () => {
      src.stop()
      lfo.stop()
      ampLfo.stop()
    }
  },

  ocean(ctx, out) {
    const noise = createNoiseBuffer(ctx, 4, 'brown')
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 600

    const amp = ctx.createGain()
    amp.gain.value = 0.3

    filter.connect(amp)
    amp.connect(out)

    const src = loopNoise(ctx, noise, filter)

    // Wave swell
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.type = 'sine'
    lfo.frequency.value = 0.07
    depth.gain.value = 0.22
    lfo.connect(depth)
    depth.connect(amp.gain)
    lfo.start()

    const fo = ctx.createOscillator()
    const foGain = ctx.createGain()
    fo.frequency.value = 0.04
    foGain.gain.value = 200
    fo.connect(foGain)
    foGain.connect(filter.frequency)
    fo.start()

    return () => {
      src.stop()
      lfo.stop()
      fo.stop()
    }
  },

  stream(ctx, out) {
    const noise = createNoiseBuffer(ctx, 2, 'white')
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = 1800
    filter.Q.value = 1.2

    const high = ctx.createBiquadFilter()
    high.type = 'highpass'
    high.frequency.value = 900

    filter.connect(high)
    high.connect(out)

    const src = loopNoise(ctx, noise, filter)

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.22
    lfoGain.gain.value = 400
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)
    lfo.start()

    return () => {
      src.stop()
      lfo.stop()
    }
  },

  night(ctx, out) {
    const stops: Array<() => void> = []
    let cancelled = false

    const chirp = () => {
      if (cancelled) return
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      const f = 2800 + Math.random() * 1800
      osc.type = 'sine'
      osc.frequency.value = f
      g.gain.value = 0
      osc.connect(g)
      g.connect(out)

      const now = ctx.currentTime
      g.gain.setValueAtTime(0, now)
      g.gain.linearRampToValueAtTime(0.08 + Math.random() * 0.06, now + 0.01)
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.04 + Math.random() * 0.05)
      osc.frequency.linearRampToValueAtTime(f * (0.92 + Math.random() * 0.1), now + 0.05)
      osc.start(now)
      osc.stop(now + 0.12)

      const wait = 80 + Math.random() * 400
      const t = window.setTimeout(chirp, wait)
      stops.push(() => window.clearTimeout(t))
    }

    // A few parallel cricket lines
    for (let i = 0; i < 3; i++) {
      const t = window.setTimeout(chirp, i * 200)
      stops.push(() => window.clearTimeout(t))
    }

    // Soft night bed
    const noise = createNoiseBuffer(ctx, 3, 'pink')
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 800
    const bed = ctx.createGain()
    bed.gain.value = 0.08
    filter.connect(bed)
    bed.connect(out)
    const src = loopNoise(ctx, noise, filter)
    stops.push(() => src.stop())

    return () => {
      cancelled = true
      stops.forEach((s) => s())
    }
  },

  birds(ctx, out) {
    let cancelled = false
    let timer = 0

    const sing = () => {
      if (cancelled) return
      const notes = 2 + Math.floor(Math.random() * 4)
      let t = ctx.currentTime + 0.02
      const base = 1200 + Math.random() * 1600

      for (let i = 0; i < notes; i++) {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.type = 'sine'
        const freq = base * (0.9 + Math.random() * 0.35)
        osc.frequency.setValueAtTime(freq, t)
        osc.frequency.linearRampToValueAtTime(freq * (1.05 + Math.random() * 0.15), t + 0.08)
        g.gain.setValueAtTime(0, t)
        g.gain.linearRampToValueAtTime(0.1, t + 0.015)
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
        osc.connect(g)
        g.connect(out)
        osc.start(t)
        osc.stop(t + 0.15)
        t += 0.09 + Math.random() * 0.08
      }

      timer = window.setTimeout(sing, 2500 + Math.random() * 7000)
    }

    timer = window.setTimeout(sing, 1500 + Math.random() * 2000)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  },
}

export function createLayer(ctx: AudioContext, id: LayerId, destination: AudioNode): LayerHandle {
  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.connect(destination)
  const stop = builders[id](ctx, gain)
  return { gain, stop }
}
