import type { CSSProperties } from 'react'
import type { LayerMeta } from '../audio/layers'

type Props = {
  meta: LayerMeta
  value: number
  onChange: (v: number) => void
  disabled?: boolean
}

export function LayerSlider({ meta, value, onChange, disabled }: Props) {
  const active = value > 0.01

  return (
    <label
      className={`layer ${active ? 'layer--on' : ''}`}
      style={{ '--accent': meta.accent } as CSSProperties}
    >
      <div className="layer__head">
        <span className="layer__name">{meta.name}</span>
        <span className="layer__hint">{meta.hint}</span>
        <span className="layer__pct">{Math.round(value * 100)}</span>
      </div>
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={`${meta.name} volume`}
      />
    </label>
  )
}
