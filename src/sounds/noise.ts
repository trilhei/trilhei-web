// Math.random in the app, and a fixed sequence in the tests
type Random = () => number

const MEAN_VOLUME = 0.2
const MAX_PEAK = 0.94
const WARM_UP = 0.5
const SEAM = 0.5

function branco(random: Random) {
  return () => random() * 2 - 1
}

// Paul Kellet's filter: a sum of simple filters that drops 3 dB per octave
function rosa(random: Random) {
  const next = branco(random)
  let a = 0
  let b = 0
  let c = 0
  let d = 0
  let e = 0
  let f = 0
  let g = 0
  return () => {
    const x = next()
    a = 0.99886 * a + x * 0.0555179
    b = 0.99332 * b + x * 0.0750759
    c = 0.969 * c + x * 0.153852
    d = 0.8665 * d + x * 0.3104856
    e = 0.55 * e + x * 0.5329522
    f = -0.7616 * f - x * 0.016898
    const sum = a + b + c + d + e + f + g + x * 0.5362
    g = x * 0.115926
    return sum
  }
}

// Each value starts from the previous one, which drops 6 dB per octave
function marrom(random: Random) {
  const next = branco(random)
  let value = 0
  return () => {
    value = (value + 0.02 * next()) / 1.02
    return value
  }
}

const SOURCES = { rosa, branco, marrom }

export type NoiseType = keyof typeof SOURCES

export const NOISE_TYPES = Object.keys(SOURCES) as NoiseType[]

function level(samples: Float32Array<ArrayBuffer>) {
  let sum = 0
  let peak = 0
  for (const value of samples) {
    sum += value * value
    peak = Math.max(peak, Math.abs(value))
  }
  const gain = Math.min(MEAN_VOLUME / Math.sqrt(sum / samples.length), MAX_PEAK / peak)
  return samples.map((value) => value * gain)
}

type NoiseOptions = { rate: number; seconds?: number; random?: Random }

export function generateNoise(tipo: NoiseType, { rate, seconds = 10, random = Math.random }: NoiseOptions) {
  const next = SOURCES[tipo](random)
  for (let i = 0; i < rate * WARM_UP; i += 1) next()

  const size = Math.round(rate * seconds)
  const seam = Math.round(rate * SEAM)
  const samples = Float32Array.from({ length: size }, () => next())
  // The part that would come after the end is mixed into the start, so the loop does not click
  for (let i = 0; i < seam; i += 1) {
    const part = i / seam
    samples[i] = (samples[i] ?? 0) * Math.sqrt(part) + next() * Math.sqrt(1 - part)
  }
  return level(samples)
}
