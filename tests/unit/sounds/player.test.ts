import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createPlayer } from '@/sounds/player'
import { like } from '../../helpers/like'

const settle = () => vi.advanceTimersByTimeAsync(0)

function lockQueue() {
  const queue: { task: () => unknown; complete: (value?: unknown) => void }[] = []
  let busy = false
  function dueDate() {
    if (busy || queue.length === 0) return
    const { task, complete } = queue.shift()!
    busy = true
    Promise.resolve(task()).then(() => {
      busy = false
      complete()
      dueDate()
    })
  }
  return {
    request: (_name: string, { signal }: { signal: AbortSignal }, task: () => unknown) =>
      new Promise((complete, reject) => {
        const request = { task, complete }
        queue.push(request)
        signal.addEventListener('abort', () => {
          const i = queue.indexOf(request)
          if (i === -1) return
          queue.splice(i, 1)
          reject(new DOMException('cancelado', 'AbortError'))
        })
        queueMicrotask(dueDate)
      }),
  }
}

type Source = { connect: Mock; start: Mock; stop: Mock; loop: boolean }
type Gain = { gain: { value: number; setTargetAtTime: Mock }; connect: Mock }

function fakeWindow({ locks, state = 'running' }: { locks?: object; state?: string } = {}) {
  const contexts: FakeAudioContext[] = []
  class FakeAudioContext {
    state = state
    currentTime = 0
    sampleRate = 8_000
    destination = {}
    sources: Source[] = []
    gains: Gain[] = []
    resume = vi.fn(async () => {
      this.state = 'running'
    })
    suspend = vi.fn(async () => {
      this.state = 'suspended'
    })
    constructor() {
      contexts.push(this)
    }
    createBuffer(_channels: number, size: number) {
      return { length: size, copyToChannel: vi.fn() }
    }
    createBufferSource() {
      const source = {
        connect: vi.fn((destination: unknown) => destination),
        start: vi.fn(),
        stop: vi.fn(),
        loop: false,
      }
      this.sources.push(source)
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
      const node = { gain, connect: vi.fn((destination: unknown) => destination) }
      this.gains.push(node)
      return node
    }
  }
  return { win: { AudioContext: FakeAudioContext, navigator: locks ? { locks } : {} }, contexts }
}

type Context = ReturnType<typeof fakeWindow>['contexts'][number]

const playing = (context: Context) =>
  context.sources.filter((f) => f.start.mock.calls.length > 0 && f.stop.mock.calls.length === 0)

describe('createPlayer', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('toca o ruído em repetição e para quando pedem', async () => {
    const { win, contexts } = fakeWindow()
    const player = createPlayer(like(win))
    player.play('pink')
    expect(playing(contexts[0])).toHaveLength(1)
    expect(playing(contexts[0])[0].loop).toBe(true)
    player.stop()
    expect(playing(contexts[0])).toHaveLength(0)
  })

  it('pedir o mesmo ruído de novo não reinicia, e outro ruído troca', () => {
    const { win, contexts } = fakeWindow()
    const player = createPlayer(like(win))
    player.play('pink')
    const [firstOne] = playing(contexts[0])
    player.play('pink')
    expect(playing(contexts[0])).toEqual([firstOne])
    player.play('white')
    expect(playing(contexts[0])).toHaveLength(1)
    expect(playing(contexts[0])[0]).not.toBe(firstOne)
    expect(contexts).toHaveLength(1)
  })

  it('o volume muda sem recomeçar o som', () => {
    const { win, contexts } = fakeWindow()
    const player = createPlayer(like(win))
    player.changeVolume(100)
    player.play('pink')
    const [source] = playing(contexts[0])
    player.changeVolume(0)
    expect(contexts[0].gains[0].gain.setTargetAtTime).toHaveBeenLastCalledWith(0, 0, expect.any(Number))
    expect(playing(contexts[0])).toEqual([source])
  })

  it('acorda o áudio bloqueado pelo navegador só enquanto há som pedido', async () => {
    const { win, contexts } = fakeWindow({ state: 'suspended' })
    const player = createPlayer(like(win))
    player.wake()
    expect(contexts).toHaveLength(0)
    player.play('pink')
    contexts[0].state = 'interrupted'
    contexts[0].resume.mockClear()
    player.wake()
    expect(contexts[0].resume).toHaveBeenCalledTimes(1)
    player.stop()
    contexts[0].state = 'suspended'
    contexts[0].resume.mockClear()
    player.wake()
    expect(contexts[0].resume).not.toHaveBeenCalled()
  })

  it('depois de parar, desliga o áudio para poupar bateria, a menos que volte a tocar', async () => {
    const { win, contexts } = fakeWindow()
    const player = createPlayer(like(win))
    player.play('pink')
    player.stop()
    player.play('pink')
    await vi.advanceTimersByTimeAsync(2_000)
    expect(contexts[0].suspend).not.toHaveBeenCalled()
    player.stop()
    await vi.advanceTimersByTimeAsync(2_000)
    expect(contexts[0].suspend).toHaveBeenCalledTimes(1)
  })

  it('com duas abas, só uma toca, e a outra assume quando a primeira para', async () => {
    const locks = lockQueue()
    const a = fakeWindow({ locks })
    const b = fakeWindow({ locks })
    const tabA = createPlayer(like(a.win))
    const tabB = createPlayer(like(b.win))
    tabA.play('pink')
    await settle()
    tabB.play('pink')
    await settle()
    expect(playing(a.contexts[0])).toHaveLength(1)
    expect(playing(b.contexts[0])).toHaveLength(0)
    tabA.stop()
    await settle()
    expect(playing(b.contexts[0])).toHaveLength(1)
  })

  it('parar antes de chegar a vez desiste do pedido', async () => {
    const locks = lockQueue()
    const a = fakeWindow({ locks })
    const b = fakeWindow({ locks })
    const tabA = createPlayer(like(a.win))
    const tabB = createPlayer(like(b.win))
    tabA.play('pink')
    await settle()
    tabB.play('pink')
    tabB.stop()
    tabA.stop()
    await settle()
    expect(playing(b.contexts[0])).toHaveLength(0)
  })

  it('tocar, parar e tocar em seguida deixa um som só', async () => {
    const { win, contexts } = fakeWindow({ locks: lockQueue() })
    const player = createPlayer(like(win))
    player.play('pink')
    player.stop()
    player.play('pink')
    await settle()
    expect(playing(contexts[0])).toHaveLength(1)
  })

  it('sem suporte a áudio, ou com erro ao criar, nada quebra', () => {
    const withoutAudio = createPlayer(like({ navigator: {} }))
    const withError = createPlayer(
      like({
        navigator: {},
        AudioContext: class {
          constructor() {
            throw new Error('sem placa')
          }
        },
      }),
    )
    for (const player of [withoutAudio, withError]) {
      expect(() => {
        player.changeVolume(50)
        player.play('pink')
        player.wake()
        player.stop()
      }).not.toThrow()
    }
  })

  describe('abaixar durante um aviso', () => {
    const volumeChanges = ({ gains }: Context) =>
      gains.flatMap(({ gain }) => gain.setTargetAtTime.mock.calls).filter(([value]) => value === 0.2 || value === 1)

    it('baixa o ruído e devolve o volume depois do aviso', () => {
      const { win, contexts } = fakeWindow()
      const player = createPlayer(like(win))
      player.play('pink')
      player.lower()
      const [[below, startAt], [normal, end]] = volumeChanges(contexts[0])
      expect([below, normal]).toEqual([0.2, 1])
      expect(end).toBeGreaterThan(startAt)
      expect(playing(contexts[0])).toHaveLength(1)
    })

    it('o aviso de início vem antes do ruído, e ele já começa baixo', () => {
      const { win, contexts } = fakeWindow()
      const player = createPlayer(like(win))
      player.lower()
      expect(contexts).toHaveLength(0)
      player.play('pink')
      expect(volumeChanges(contexts[0]).map(([value]) => value)).toEqual([0.2, 1])
    })

    it('um aviso antigo não baixa o ruído que começa depois', () => {
      const { win, contexts } = fakeWindow()
      const player = createPlayer(like(win))
      player.lower()
      vi.advanceTimersByTime(5_000)
      player.play('pink')
      expect(volumeChanges(contexts[0])).toEqual([])
    })
  })
})
