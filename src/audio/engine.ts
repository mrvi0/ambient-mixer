import { createLayer, LAYER_META, type LayerHandle, type LayerId } from './layers'

const STORAGE_KEY = 'ambient-mixer:v1'

export type MixerState = {
  master: number
  layers: Record<LayerId, number>
}

function defaultState(): MixerState {
  const layers = Object.fromEntries(LAYER_META.map((l) => [l.id, 0])) as Record<LayerId, number>
  return { master: 0.7, layers }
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

export class AmbientEngine {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private handles = new Map<LayerId, LayerHandle>()
  private state: MixerState = loadState()
  private running = false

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

  async start(): Promise<void> {
    if (this.running) {
      await this.ctx?.resume()
      return
    }

    const ctx = new AudioContext()
    const master = ctx.createGain()
    master.gain.value = this.state.master
    master.connect(ctx.destination)

    for (const meta of LAYER_META) {
      const handle = createLayer(ctx, meta.id, master)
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
