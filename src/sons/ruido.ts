// Math.random in the app, and a fixed sequence in the tests
type Random = () => number

const VOLUME_MEDIO = 0.2
const PICO_MAXIMO = 0.94
const AQUECIMENTO = 0.5
const EMENDA = 0.5

function branco(sortear: Random) {
  return () => sortear() * 2 - 1
}

// Filtro de Paul Kellet: soma de filtros simples que derruba 3 dB por oitava
function rosa(sortear: Random) {
  const next = branco(sortear)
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
    const soma = a + b + c + d + e + f + g + x * 0.5362
    g = x * 0.115926
    return soma
  }
}

// Cada valor parte do anterior, o que derruba 6 dB por oitava
function marrom(sortear: Random) {
  const next = branco(sortear)
  let value = 0
  return () => {
    value = (value + 0.02 * next()) / 1.02
    return value
  }
}

const FONTES = { rosa, branco, marrom }

export type NoiseType = keyof typeof FONTES

export const TIPOS_DE_RUIDO = Object.keys(FONTES) as NoiseType[]

function nivelar(amostras: Float32Array<ArrayBuffer>) {
  let soma = 0
  let pico = 0
  for (const value of amostras) {
    soma += value * value
    pico = Math.max(pico, Math.abs(value))
  }
  const gain = Math.min(VOLUME_MEDIO / Math.sqrt(soma / amostras.length), PICO_MAXIMO / pico)
  return amostras.map((value) => value * gain)
}

type NoiseOptions = { taxa: number; seconds?: number; sortear?: Random }

export function gerarRuido(tipo: NoiseType, { taxa, seconds = 10, sortear = Math.random }: NoiseOptions) {
  const next = FONTES[tipo](sortear)
  for (let i = 0; i < taxa * AQUECIMENTO; i += 1) next()

  const tamanho = Math.round(taxa * seconds)
  const emenda = Math.round(taxa * EMENDA)
  const amostras = Float32Array.from({ length: tamanho }, () => next())
  // O trecho que viria depois do fim entra misturado no começo, e a repetição não estala
  for (let i = 0; i < emenda; i += 1) {
    const part = i / emenda
    amostras[i] = (amostras[i] ?? 0) * Math.sqrt(part) + next() * Math.sqrt(1 - part)
  }
  return nivelar(amostras)
}
