export type LayerId =
  | 'rain'
  | 'roof'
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
  /** Path under /public */
  src: string
  /** Per-sample trim — packs are mixed quiet for game underlays */
  gain: number
}

export const LAYER_META: LayerMeta[] = [
  {
    id: 'rain',
    name: 'Rain',
    hint: 'on leaves & ground',
    accent: '#7eb8c9',
    src: '/sounds/rain.ogg',
    gain: 1.35,
  },
  {
    id: 'roof',
    name: 'Roof rain',
    hint: 'patter on wood',
    accent: '#9aa7c2',
    src: '/sounds/rain-roof.ogg',
    gain: 1.25,
  },
  {
    id: 'fire',
    name: 'Fire',
    hint: 'campfire crackle',
    accent: '#e08a4a',
    src: '/sounds/campfire.ogg',
    gain: 1.4,
  },
  {
    id: 'wind',
    name: 'Wind',
    hint: 'through the trees',
    accent: '#a8c5b5',
    src: '/sounds/wind.ogg',
    gain: 1.2,
  },
  {
    id: 'ocean',
    name: 'Ocean',
    hint: 'shore waves',
    accent: '#5b9bb0',
    src: '/sounds/ocean.ogg',
    gain: 1.3,
  },
  {
    id: 'stream',
    name: 'Stream',
    hint: 'brook over stones',
    accent: '#6db3a0',
    src: '/sounds/river.ogg',
    gain: 1.25,
  },
  {
    id: 'night',
    name: 'Night',
    hint: 'crickets & hush',
    accent: '#c4b27a',
    src: '/sounds/night.ogg',
    gain: 1.15,
  },
  {
    id: 'birds',
    name: 'Forest',
    hint: 'birds & canopy',
    accent: '#d4a574',
    src: '/sounds/forest.ogg',
    gain: 1.2,
  },
]

export type LayerHandle = {
  gain: GainNode
  stop: () => void
}
