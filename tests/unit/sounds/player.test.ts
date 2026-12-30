import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createPlayer } from '@/sounds/player'
import { like } from '../../helpers/like'

const esperar = () => vi.advanceTimersByTimeAsync(0)

function filaDeTravas() {
  const queue: { task: () => unknown; complete: (value?: unknown) => void }[] = []
  let ocupada = false
  function dueDate() {
    if (ocupada || queue.length === 0) return
    const { task, complete } = queue.shift()!
    ocupada = true
    Promise.resolve(task()).then(() => {
      ocupada = false
      complete()
      dueDate()
    })
  }
  return {
    request: (_nome: string, { signal }: { signal: AbortSignal }, task: () => unknown) =>
      new Promise((complete, falhar) => {
        const request = { task, complete }
        queue.push(request)
        signal.addEventListener('abort', () => {
          const i = queue.indexOf(request)
          if (i === -1) return
          queue.splice(i, 1)
          falhar(new DOMException('cancelado', 'AbortError'))
        })
        queueMicrotask(dueDate)
      }),
  }
}

type Source = { connect: Mock; start: Mock; stop: Mock; loop: boolean }
type Gain = { gain: { value: number; setTargetAtTime: Mock }; connect: Mock }

function janelaFalsa({ locks, state = 'running' }: { locks?: object; state?: string } = {}) {
  const contextos: AudioContextFalso[] = []
  class AudioContextFalso {
    state = state
    currentTime = 0
    sampleRate = 8_000
    destination = {}
    fontes: Source[] = []
    ganhos: Gain[] = []
    resume = vi.fn(async () => {
      this.state = 'running'
    })
    suspend = vi.fn(async () => {
      this.state = 'suspended'
    })
    constructor() {
      contextos.push(this)
    }
    createBuffer(_canais: number, size: number) {
      return { length: size, copyToChannel: vi.fn() }
    }
    createBufferSource() {
      const source = {
        connect: vi.fn((destination: unknown) => destination),
        start: vi.fn(),
        stop: vi.fn(),
        loop: false,
      }
      this.fontes.push(source)
      return source
    }
    createGain() {
      const gain = {
        value: 1,
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        cancelScheduledValues: vi.fn(),
        setTargetAtTime: vi.fn(),
      }
      const no = { gain, connect: vi.fn((destination: unknown) => destination) }
      this.ganhos.push(no)
      return no
    }
  }
  return { win: { AudioContext: AudioContextFalso, navigator: locks ? { locks } : {} }, contextos }
}

type Context = ReturnType<typeof janelaFalsa>['contextos'][number]

const playing = (context: Context) =>
  context.fontes.filter((f) => f.start.mock.calls.length > 0 && f.stop.mock.calls.length === 0)

describe('createPlayer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('toca o ruído em repetição e para quando pedem', async () => {
    const { win, contextos } = janelaFalsa()
    const player = createPlayer(like(win))
    player.play('pink')
    expect(playing(contextos[0])).toHaveLength(1)
    expect(playing(contextos[0])[0].loop).toBe(true)
    player.stop()
    expect(playing(contextos[0])).toHaveLength(0)
  })

  it('pedir o mesmo ruído de novo não reinicia, e outro ruído troca', () => {
    const { win, contextos } = janelaFalsa()
    const player = createPlayer(like(win))
    player.play('pink')
    const [primeira] = playing(contextos[0])
    player.play('pink')
    expect(playing(contextos[0])).toEqual([primeira])
    player.play('white')
    expect(playing(contextos[0])).toHaveLength(1)
    expect(playing(contextos[0])[0]).not.toBe(primeira)
    expect(contextos).toHaveLength(1)
  })

  it('o volume muda sem recomeçar o som', () => {
    const { win, contextos } = janelaFalsa()
    const player = createPlayer(like(win))
    player.changeVolume(100)
    player.play('pink')
    const [source] = playing(contextos[0])
    player.changeVolume(0)
    expect(contextos[0].ganhos[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number))
    expect(playing(contextos[0])).toEqual([source])
  })

  it('acorda o áudio bloqueado pelo navegador só enquanto há som pedido', async () => {
    const { win, contextos } = janelaFalsa({ state: 'suspended' })
    const player = createPlayer(like(win))
    player.wake()
    expect(contextos).toHaveLength(0)
    player.play('pink')
    contextos[0].state = 'interrupted'
    contextos[0].resume.mockClear()
    player.wake()
    expect(contextos[0].resume).toHaveBeenCalledTimes(1)
    player.stop()
    contextos[0].state = 'suspended'
    contextos[0].resume.mockClear()
    player.wake()
    expect(contextos[0].resume).not.toHaveBeenCalled()
  })

  it('depois de parar, desliga o áudio para poupar bateria, a menos que volte a tocar', async () => {
    const { win, contextos } = janelaFalsa()
    const player = createPlayer(like(win))
    player.play('pink')
    player.stop()
    player.play('pink')
    await vi.advanceTimersByTimeAsync(2_000)
    expect(contextos[0].suspend).not.toHaveBeenCalled()
    player.stop()
    await vi.advanceTimersByTimeAsync(2_000)
    expect(contextos[0].suspend).toHaveBeenCalledTimes(1)
  })

  it('com duas abas, só uma toca, e a outra assume quando a primeira para', async () => {
    const locks = filaDeTravas()
    const a = janelaFalsa({ locks })
    const b = janelaFalsa({ locks })
    const abaA = createPlayer(like(a.win))
    const abaB = createPlayer(like(b.win))
    abaA.play('pink')
    await esperar()
    abaB.play('pink')
    await esperar()
    expect(playing(a.contextos[0])).toHaveLength(1)
    expect(playing(b.contextos[0])).toHaveLength(0)
    abaA.stop()
    await esperar()
    expect(playing(b.contextos[0])).toHaveLength(1)
  })

  it('parar antes de chegar a vez desiste do pedido', async () => {
    const locks = filaDeTravas()
    const a = janelaFalsa({ locks })
    const b = janelaFalsa({ locks })
    const abaA = createPlayer(like(a.win))
    const abaB = createPlayer(like(b.win))
    abaA.play('pink')
    await esperar()
    abaB.play('pink')
    abaB.stop()
    abaA.stop()
    await esperar()
    expect(playing(b.contextos[0])).toHaveLength(0)
  })

  it('tocar, parar e tocar em seguida deixa um som só', async () => {
    const { win, contextos } = janelaFalsa({ locks: filaDeTravas() })
    const player = createPlayer(like(win))
    player.play('pink')
    player.stop()
    player.play('pink')
    await esperar()
    expect(playing(contextos[0])).toHaveLength(1)
  })

  it('sem suporte a áudio, ou com erro ao criar, nada quebra', () => {
    const semAudio = createPlayer(like({ navigator: {} }))
    const comErro = createPlayer(
      like({
        navigator: {},
        AudioContext: class {
          constructor() {
            throw new Error('sem placa')
          }
        },
      }),
    )
    for (const player of [semAudio, comErro]) {
      expect(() => {
        player.changeVolume(50)
        player.play('pink')
        player.wake()
        player.stop()
      }).not.toThrow()
    }
  })

  describe('abaixar durante um aviso', () => {
    const quedas = ({ ganhos }: Context) =>
      ganhos.flatMap(({ gain }) => gain.setTargetAtTime.mock.calls).filter(([value]) => value === 0.2 || value === 1)

    it('baixa o ruído e devolve o volume depois do aviso', () => {
      const { win, contextos } = janelaFalsa()
      const player = createPlayer(like(win))
      player.play('pink')
      player.lower()
      const [[baixo, comeco], [normal, end]] = quedas(contextos[0])
      expect([baixo, normal]).toEqual([0.2, 1])
      expect(end).toBeGreaterThan(comeco)
      expect(playing(contextos[0])).toHaveLength(1)
    })

    it('o aviso de início vem antes do ruído, e ele já começa baixo', () => {
      const { win, contextos } = janelaFalsa()
      const player = createPlayer(like(win))
      player.lower()
      expect(contextos).toHaveLength(0)
      player.play('pink')
      expect(quedas(contextos[0]).map(([value]) => value)).toEqual([0.2, 1])
    })

    it('um aviso antigo não baixa o ruído que começa depois', () => {
      const { win, contextos } = janelaFalsa()
      const player = createPlayer(like(win))
      player.lower()
      vi.advanceTimersByTime(5_000)
      player.play('pink')
      expect(quedas(contextos[0])).toEqual([])
    })
  })
})
