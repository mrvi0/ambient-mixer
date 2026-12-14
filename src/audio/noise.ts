/** Shared noise buffer helpers for procedural ambient layers. */

export function createNoiseBuffer(
  ctx: AudioContext,
  seconds = 2,
  color: 'white' | 'pink' | 'brown' = 'white',
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  if (color === 'white') {
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1
    return buffer
  }

  let last = 0
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1
    if (color === 'pink') {
      // Paul Kellet refined pink noise (approx)
      last = 0.99765 * last + white * 0.099046
      data[i] = last + white * 0.05
    } else {
      // Brown / red noise
      last = (last + 0.02 * white) / 1.02
      data[i] = last * 3.5
    }
  }
  return buffer
}

export function loopNoise(
  ctx: AudioContext,
  buffer: AudioBuffer,
  destination: AudioNode,
): AudioBufferSourceNode {
  const src = ctx.createBufferSource()
  src.buffer = buffer
  src.loop = true
  src.connect(destination)
  src.start()
  return src
}
