import { useCallback, useState } from 'react'
import { engine } from './audio/engine'
import { LAYER_META, type LayerId } from './audio/layers'
import { Atmosphere } from './components/Atmosphere'
import { LayerSlider } from './components/LayerSlider'
import './App.css'

const initial = engine.getState()

export default function App() {
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  const [master, setMaster] = useState(initial.master)
  const [layers, setLayers] = useState(initial.layers)

  const toggle = useCallback(async () => {
    setBusy(true)
    try {
      if (playing) {
        engine.stop()
        setPlaying(false)
      } else {
        await engine.start()
        setPlaying(true)
      }
    } finally {
      setBusy(false)
    }
  }, [playing])

  const onMaster = (v: number) => {
    setMaster(v)
    engine.setMaster(v)
  }

  const onLayer = (id: LayerId, v: number) => {
    setLayers((prev) => ({ ...prev, [id]: v }))
    engine.setLayer(id, v)
  }

  const clear = () => {
    engine.muteAllLayers()
    setLayers(engine.getState().layers)
  }

  const preset = (mix: Partial<Record<LayerId, number>>) => {
    for (const meta of LAYER_META) {
      const v = mix[meta.id] ?? 0
      engine.setLayer(meta.id, v)
    }
    setLayers(engine.getState().layers)
  }

  return (
    <div className="app">
      <Atmosphere active={layers} playing={playing} />

      <header className="hero">
        <p className="brand">Stillroom</p>
        <h1 className="title">Build a weather of your own</h1>
        <p className="lede">
          Layer rain, fire, wind and night until the room feels right. Sounds are synthesized in
          your browser — nothing leaves the machine.
        </p>

        <div className="cta">
          <button className="play" type="button" onClick={toggle} disabled={busy}>
            {playing ? 'Pause' : 'Listen'}
          </button>
          <label className="master">
            <span>Master</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={master}
              onChange={(e) => onMaster(Number(e.target.value))}
            />
          </label>
        </div>
      </header>

      <section className="presets" aria-label="Presets">
        <button
          type="button"
          onClick={() => preset({ rain: 0.55, thunder: 0.25, wind: 0.2 })}
        >
          Storm window
        </button>
        <button type="button" onClick={() => preset({ fire: 0.65, rain: 0.3, night: 0.15 })}>
          Cabin rain
        </button>
        <button type="button" onClick={() => preset({ ocean: 0.6, wind: 0.35, birds: 0.2 })}>
          Shore morning
        </button>
        <button type="button" onClick={() => preset({ stream: 0.5, birds: 0.35, wind: 0.15 })}>
          Forest creek
        </button>
        <button type="button" onClick={clear}>
          Clear
        </button>
      </section>

      <main className="mixer">
        {LAYER_META.map((meta) => (
          <LayerSlider
            key={meta.id}
            meta={meta}
            value={layers[meta.id]}
            onChange={(v) => onLayer(meta.id, v)}
          />
        ))}
      </main>

      <footer className="foot">
        <span>Procedural Web Audio · mix saved locally</span>
      </footer>
    </div>
  )
}
