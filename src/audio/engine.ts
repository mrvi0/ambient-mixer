import { LAYER_META, type LayerHandle, type LayerId, type LayerMeta } from './layers'

const STORAGE_KEY = 'ambient-mixer:v2'

export type MixerState = {
  master: number
  layers: Record<LayerId, number>
}

function defaultState(): MixerState {
  const layers = Object.fromEntries(LAYER_META.map((l) => [l.id, 0])) as Record<LayerId, number>
  return { master: 0.75, layers }
}

function loadState(): MixerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    const parsed = JSON.parse(raw) as MixerState
    const base = defaultState()
    return {
      master: typeof parsed.master === 'number' ? parsed.master : base.master,
      layers: { ...base.layers, ...parsed.layers },
    }
  } catch {
    return defaultState()
  }
}

async function decodeSample(ctx: AudioContext, url: string): Promise<AudioBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Failed to load ${url}`)
  const data = await res.arrayBuffer()
  return ctx.decodeAudioData(data.slice(0))
}

function startLoop(
  ctx: AudioContext,
  buffer: AudioBuffer,
  destination: AudioNode,
  offsetBias = 0,
): AudioBufferSourceNode {
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.connect(destination)
  const offset = (offsetBias * buffer.duration + Math.random() * buffer.duration) % buffer.duration
  src.start(0, offset)
  return src
}

/** Two staggered copies soften the loop seam and reduce “same moment” sync. */
function createSampleLayer(
  ctx: AudioContext,
  meta: LayerMeta,
  buffer: AudioBuffer,
  destination: AudioNode,
): LayerHandle {
  const gain = ctx.createGain()
  gain.gain.value = 0
  gain.connect(destination)

  const bed = ctx.createGain()
  bed.gain.value = meta.gain * 0.72
  bed.connect(gain)

  const ghost = ctx.createGain()
  ghost.gain.value = meta.gain * 0.38
  ghost.connect(gain)

  const a = startLoop(ctx, buffer, bed, 0)
  const b = startLoop(ctx, buffer, ghost, 0.5)

  return {
    gain,
    stop: () => {
      try {
        a.stop()
        b.stop()
      } catch {
        /* already stopped */
      }
    },
  }
}

export class AmbientEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private handles = new Map<LayerId, LayerHandle>()
  private buffers = new Map<LayerId, AudioBuffer>()
  private state: MixerState = loadState()
  private running = false
  private loading: Promise<void> | null = null

  getState(): MixerState {
    return {
      master: this.state.master,
      layers: { ...this.state.layers },
    }
  }

  isRunning(): boolean {
    return this.running
  }

  private persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state))
  }

  private async ensureBuffers(ctx: AudioContext): Promise<void> {
    if (this.buffers.size === LAYER_META.length) return
    if (!this.loading) {
      this.loading = (async () => {
        await Promise.all(
          LAYER_META.map(async (meta) => {
            if (this.buffers.has(meta.id)) return
            const buffer = await decodeSample(ctx, meta.src)
            this.buffers.set(meta.id, buffer)
          }),
        )
      })().finally(() => {
        this.loading = null
      })
    }
    await this.loading
  }

  async start(): Promise<void> {
    if (this.running) {
      await this.ctx?.resume()
      return
    }

    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = this.state.master
    master.connect(ctx.destination)

    try {
      await this.ensureBuffers(ctx)
    } catch (err) {
      await ctx.close()
      throw err
    }

    for (const meta of LAYER_META) {
      const buffer = this.buffers.get(meta.id)
      if (!buffer) continue
      const handle = createSampleLayer(ctx, meta, buffer, master)
      handle.gain.gain.value = this.state.layers[meta.id]
      this.handles.set(meta.id, handle)
    }

    this.ctx = ctx
    this.master = master
    this.running = true
    await ctx.resume()
  }

  stop(): void {
    if (!this.running) return
    for (const handle of this.handles.values()) {
      try {
        handle.stop()
      } catch {
        /* already stopped */
      }
    }
    this.handles.clear()
    void this.ctx?.close()
    this.ctx = null
    this.master = null
    this.running = false
  }

  setMaster(volume: number): void {
    const v = clamp01(volume)
    this.state.master = v
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05)
    }
    this.persist()
  }

  setLayer(id: LayerId, volume: number): void {
    const v = clamp01(volume)
    this.state.layers[id] = v
    const handle = this.handles.get(id)
    if (handle && this.ctx) {
      handle.gain.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05)
    }
    this.persist()
  }

  muteAllLayers(): void {
    for (const meta of LAYER_META) {
      this.setLayer(meta.id, 0)
    }
  }
}

function clamp01(n: number): number {
  return Math.min(1, Math.max(0, n))
}

export const engine = new AmbientEngine()
