import { describe, expect, it } from 'vitest'
import { NOISE_TYPES, generateNoise } from '@/sounds/noise'
import type { NoiseType } from '@/sounds/noise'

const TAXA = 16_000

function sorteioFixo(semente = 7) {
  let state = semente
  return () => {
    state = (state * 16_807) % 2_147_483_647
    return state / 2_147_483_647
  }
}

const gerar = (type: NoiseType) => generateNoise(type, { rate: TAXA, seconds: 4, random: sorteioFixo() })
const rms = (samples: Float32Array) => Math.sqrt(samples.reduce((sum, v) => sum + v * v, 0) / samples.length)

// Potência média perto de uma frequência, pelo algoritmo de Goertzel em janelas curtas
function potencia(samples: Float32Array, frequency: number) {
  const win = 1_024
  const k = 2 * Math.cos((2 * Math.PI * frequency) / TAXA)
  let total = 0
  let janelas = 0
  for (let start = 0; start + win <= samples.length; start += win, janelas += 1) {
    let a = 0
    let b = 0
    for (let i = 0; i < win; i += 1) {
      const peso = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / win)
      const c = samples[start + i] * peso + k * a - b
      b = a
      a = c
    }
    total += a * a + b * b - k * a * b
  }
  return total / janelas
}

function quedaPorOitava(samples: Float32Array) {
  const medium = (centro: number) =>
    [0.9, 0.95, 1, 1.05, 1.1].reduce((sum, f) => sum + potencia(samples, centro * f), 0)
  return (10 * Math.log10(medium(4_000) / medium(250))) / 4
}

describe('generateNoise', () => {
  it.each([
    ['white', 0],
    ['pink', -3],
    ['brown', -6],
  ] as const)('o ruído %s muda %i dB por oitava', (type, esperado) => {
    expect(Math.abs(quedaPorOitava(gerar(type)) - esperado)).toBeLessThan(0.7)
  })

  it.each(NOISE_TYPES)('o ruído %s tem a duração pedida e nunca estoura', (type) => {
    const samples = gerar(type)
    expect(samples).toHaveLength(4 * TAXA)
    expect(samples.every((v) => Math.abs(v) <= 0.95)).toBe(true)
  })

  it('os três têm volume parecido, para a troca não assustar', () => {
    const volumes = NOISE_TYPES.map((type) => rms(gerar(type)))
    expect(Math.max(...volumes) / Math.min(...volumes)).toBeLessThan(1.3)
    expect(Math.min(...volumes)).toBeGreaterThan(0.1)
  })

  it.each(['pink', 'brown'] as const)('o fim do ruído %s emenda no começo sem estalo', (type) => {
    const samples = gerar(type)
    const passos = samples.slice(1).map((v, i) => Math.abs(v - samples[i]))
    const maiorPasso = passos.reduce((a, b) => Math.max(a, b), 0)
    expect(Math.abs(samples[0] - samples.at(-1)!)).toBeLessThanOrEqual(maiorPasso)
  })
})
