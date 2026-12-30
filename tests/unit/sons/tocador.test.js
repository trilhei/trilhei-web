import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { criarTocador } from '@/sons/tocador'

const esperar = () => vi.advanceTimersByTimeAsync(0)

function filaDeTravas() {
  const fila = []
  let ocupada = false
  function proxima() {
    if (ocupada || fila.length === 0) return
    const { task, complete } = fila.shift()
    ocupada = true
    Promise.resolve(task()).then(() => {
      ocupada = false
      complete()
      proxima()
    })
  }
  return {
    request: (_nome, { signal }, task) =>
      new Promise((complete, falhar) => {
        const pedido = { task, complete }
        fila.push(pedido)
        signal.addEventListener('abort', () => {
          const i = fila.indexOf(pedido)
          if (i === -1) return
          fila.splice(i, 1)
          falhar(new DOMException('cancelado', 'AbortError'))
        })
        queueMicrotask(proxima)
      }),
  }
}

function janelaFalsa({ locks, state = 'running' } = {}) {
  const contextos = []
  class AudioContextFalso {
    constructor() {
      Object.assign(this, { state: state, currentTime: 0, sampleRate: 8_000, destination: {}, fontes: [], ganhos: [] })
      this.resume = vi.fn(async () => {
        this.state = 'running'
      })
      this.suspend = vi.fn(async () => {
        this.state = 'suspended'
      })
      contextos.push(this)
    }
    createBuffer(_canais, tamanho) {
      return { length: tamanho, copyToChannel: vi.fn() }
    }
    createBufferSource() {
      const fonte = { connect: vi.fn((destino) => destino), start: vi.fn(), stop: vi.fn(), loop: false }
      this.fontes.push(fonte)
      return fonte
    }
    createGain() {
      const gain = {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
        setTargetAtTime: vi.fn(),
      }
      const no = { gain, connect: vi.fn((destino) => destino) }
      this.ganhos.push(no)
      return no
    }
  }
  return { win: { AudioContext: AudioContextFalso, navigator: locks ? { locks } : {} }, contextos }
}

const tocando = (contexto) =>
  contexto.fontes.filter((f) => f.start.mock.calls.length > 0 && f.stop.mock.calls.length === 0)

describe('criarTocador', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('toca o ruído em repetição e para quando pedem', async () => {
    const { win, contextos } = janelaFalsa()
    const tocador = criarTocador(win)
    tocador.play('rosa')
    expect(tocando(contextos[0])).toHaveLength(1)
    expect(tocando(contextos[0])[0].loop).toBe(true)
    tocador.parar()
    expect(tocando(contextos[0])).toHaveLength(0)
  })

  it('pedir o mesmo ruído de novo não reinicia, e outro ruído troca', () => {
    const { win, contextos } = janelaFalsa()
    const tocador = criarTocador(win)
    tocador.play('rosa')
    const [primeira] = tocando(contextos[0])
    tocador.play('rosa')
    expect(tocando(contextos[0])).toEqual([primeira])
    tocador.play('branco')
    expect(tocando(contextos[0])).toHaveLength(1)
    expect(tocando(contextos[0])[0]).not.toBe(primeira)
    expect(contextos).toHaveLength(1)
  })

  it('o volume muda sem recomeçar o som', () => {
    const { win, contextos } = janelaFalsa()
    const tocador = criarTocador(win)
    tocador.mudarVolume(100)
    tocador.play('rosa')
    const [fonte] = tocando(contextos[0])
    tocador.mudarVolume(0)
    expect(contextos[0].ganhos[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number))
    expect(tocando(contextos[0])).toEqual([fonte])
  })

  it('acorda o áudio bloqueado pelo navegador só enquanto há som pedido', async () => {
    const { win, contextos } = janelaFalsa({ state: 'suspended' })
    const tocador = criarTocador(win)
    tocador.wake()
    expect(contextos).toHaveLength(0)
    tocador.play('rosa')
    contextos[0].state = 'interrupted'
    contextos[0].resume.mockClear()
    tocador.wake()
    expect(contextos[0].resume).toHaveBeenCalledTimes(1)
    tocador.parar()
    contextos[0].state = 'suspended'
    contextos[0].resume.mockClear()
    tocador.wake()
    expect(contextos[0].resume).not.toHaveBeenCalled()
  })

  it('depois de parar, desliga o áudio para poupar bateria, a menos que volte a tocar', async () => {
    const { win, contextos } = janelaFalsa()
    const tocador = criarTocador(win)
    tocador.play('rosa')
    tocador.parar()
    tocador.play('rosa')
    await vi.advanceTimersByTimeAsync(2_000)
    expect(contextos[0].suspend).not.toHaveBeenCalled()
    tocador.parar()
    await vi.advanceTimersByTimeAsync(2_000)
    expect(contextos[0].suspend).toHaveBeenCalledTimes(1)
  })

  it('com duas abas, só uma toca, e a outra assume quando a primeira para', async () => {
    const locks = filaDeTravas()
    const a = janelaFalsa({ locks })
    const b = janelaFalsa({ locks })
    const abaA = criarTocador(a.win)
    const abaB = criarTocador(b.win)
    abaA.play('rosa')
    await esperar()
    abaB.play('rosa')
    await esperar()
    expect(tocando(a.contextos[0])).toHaveLength(1)
    expect(tocando(b.contextos[0])).toHaveLength(0)
    abaA.parar()
    await esperar()
    expect(tocando(b.contextos[0])).toHaveLength(1)
  })

  it('parar antes de chegar a vez desiste do pedido', async () => {
    const locks = filaDeTravas()
    const a = janelaFalsa({ locks })
    const b = janelaFalsa({ locks })
    const abaA = criarTocador(a.win)
    const abaB = criarTocador(b.win)
    abaA.play('rosa')
    await esperar()
    abaB.play('rosa')
    abaB.parar()
    abaA.parar()
    await esperar()
    expect(tocando(b.contextos[0])).toHaveLength(0)
  })

  it('tocar, parar e tocar em seguida deixa um som só', async () => {
    const { win, contextos } = janelaFalsa({ locks: filaDeTravas() })
    const tocador = criarTocador(win)
    tocador.play('rosa')
    tocador.parar()
    tocador.play('rosa')
    await esperar()
    expect(tocando(contextos[0])).toHaveLength(1)
  })

  it('sem suporte a áudio, ou com erro ao criar, nada quebra', () => {
    const semAudio = criarTocador({ navigator: {} })
    const comErro = criarTocador({
      navigator: {},
      AudioContext: class {
        constructor() {
          throw new Error('sem placa')
        }
      },
    })
    for (const tocador of [semAudio, comErro]) {
      expect(() => {
        tocador.mudarVolume(50)
        tocador.play('rosa')
        tocador.wake()
        tocador.parar()
      }).not.toThrow()
    }
  })

  describe('abaixar durante um aviso', () => {
    const quedas = ({ ganhos }) =>
      ganhos.flatMap(({ gain }) => gain.setTargetAtTime.mock.calls).filter(([value]) => value === 0.2 || value === 1)

    it('baixa o ruído e devolve o volume depois do aviso', () => {
      const { win, contextos } = janelaFalsa()
      const tocador = criarTocador(win)
      tocador.play('rosa')
      tocador.abaixar()
      const [[baixo, comeco], [normal, end]] = quedas(contextos[0])
      expect([baixo, normal]).toEqual([0.2, 1])
      expect(end).toBeGreaterThan(comeco)
      expect(tocando(contextos[0])).toHaveLength(1)
    })

    it('o aviso de início vem antes do ruído, e ele já começa baixo', () => {
      const { win, contextos } = janelaFalsa()
      const tocador = criarTocador(win)
      tocador.abaixar()
      expect(contextos).toHaveLength(0)
      tocador.play('rosa')
      expect(quedas(contextos[0]).map(([value]) => value)).toEqual([0.2, 1])
    })

    it('um aviso antigo não baixa o ruído que começa depois', () => {
      const { win, contextos } = janelaFalsa()
      const tocador = criarTocador(win)
      tocador.abaixar()
      vi.advanceTimersByTime(5_000)
      tocador.play('rosa')
      expect(quedas(contextos[0])).toEqual([])
    })
  })
})
