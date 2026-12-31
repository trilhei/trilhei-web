import { describe, expect, it } from 'vitest'
import { NOISE_TYPES, generateNoise } from '@/sounds/noise'
import type { NoiseType } from '@/sounds/noise'

const RATE = 16_000

function fixedRandom(seed = 7) {
  let state = seed
  return () => {
    state = (state * 16_807) % 2_147_483_647
    return state / 2_147_483_647
  }
}

const generate = (type: NoiseType) => generateNoise(type, { rate: RATE, seconds: 4, random: fixedRandom() })
const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)

// Potência média perto de uma frequência, pelo algoritmo de Goertzel em janelas curtas
function power(samples: Float32Array, frequency: number) {
  const win = 1_024
  const k = 2 * Math.cos((2 * Math.PI * frequency) / RATE)
  let total = 0
  let windows = 0
  for (let start = 0; start + win <= samples.length; start += win, windows += 1) {
    let a = 0
    let b = 0
    for (let i = 0; i < win; i += 1) {
      const weight = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win)
      const c = samples[start + i] * weight + k * a - b
      b = a
      a = c
    }
    total += a * a + b * b - k * a * b
  }
  return total / windows
}

function dropPerOctave(samples: Float32Array) {
  const medium = (center: number) => [0.9, 0.95, 1, 1.05, 1.1].reduce((sum, f) => sum + power(samples, center * f), 0)
  return (10 * Math.log10(medium(4_000) / medium(250))) / 4
}

describe('generateNoise', () => {
  it.each([
    ['white', 0],
    ['pink', -3],
    ['brown', -6],
  ] as const)('o ruído %s muda %i dB por oitava', (type, expected) => {
    expect(Math.abs(dropPerOctave(generate(type)) - expected)).toBeLessThan(0.7)
  })

  it.each(NOISE_TYPES)('o ruído %s tem a duração pedida e nunca estoura', (type) => {
    const samples = generate(type)
    expect(samples).toHaveLength(4 * RATE)
    expect(samples.every((v) => Math.abs(v) <= 0.95)).toBe(true)
  })

  it('os três têm volume parecido, para a troca não assustar', () => {
    const volumes = NOISE_TYPES.map((type) => rms(generate(type)))
    expect(Math.max(...volumes) / Math.min(...volumes)).toBeLessThan(1.3)
    expect(Math.min(...volumes)).toBeGreaterThan(0.1)
  })

  it.each(['pink', 'brown'] as const)('o fim do ruído %s emenda no começo sem estalo', (type) => {
    const samples = generate(type)
    const stepCount = samples.slice(1).map((v, i) => Math.abs(v - samples[i]))
    const biggestStep = stepCount.reduce((a, b) => Math.max(a, b), 0)
    expect(Math.abs(samples[0] - samples.at(-1)!)).toBeLessThanOrEqual(biggestStep)
  })
})
