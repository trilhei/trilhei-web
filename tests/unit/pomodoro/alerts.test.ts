import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createAlerts } from '@/pomodoro/alerts'
import { like } from '../../helpers/like'

// Only the parts of the browser each test turns on
type Win = { navigator: { vibrate?: Mock; serviceWorker?: { getRegistration: Mock }; locks?: object } } & Record<
  string,
  unknown
>

function navegadorFalso({ permissao = 'default', withAudio = true, comNotificacao = true, comVibracao = true } = {}) {
  type Oscillator = { frequency: { value: number }; connect: Mock; start: Mock; stop: Mock }
  const osciladores: Oscillator[] = []
  const contextos: AudioContextFalso[] = []
  class AudioContextFalso {
    state = 'suspended'
    currentTime = 0
    destination = {}
    resume = vi.fn(async () => {
      this.state = 'running'
    })
    constructor() {
      contextos.push(this)
    }
    createOscillator() {
      const o = { frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
      osciladores.push(o)
      return o
    }
    createGain() {
      return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() }
    }
  }
  const notificacoes: object[] = []
  function NotificationFalsa(title: string, options: object) {
    notificacoes.push({ title, ...options })
  }
  NotificationFalsa.permission = permissao
  NotificationFalsa.requestPermission = vi.fn(async () => 'granted')

  const win: Win = { navigator: {} }
  if (withAudio) win.AudioContext = AudioContextFalso
  if (comNotificacao) win.Notification = NotificationFalsa
  if (comVibracao) win.navigator.vibrate = vi.fn(() => true)
  return { win, osciladores, contextos, notificacoes, NotificationFalsa }
}

type Browser = ReturnType<typeof navegadorFalso>

const alertsOf = (n: Pick<Browser, 'win'>) => createAlerts(like(n.win))

const MENSAGEM = { title: 'Focus complete!', body: 'Time for a short break: 5 minutes.' }

const ESPERADA = {
  title: 'Focus complete!',
  body: 'Time for a short break: 5 minutes.',
  tag: 'pomodoro',
  renotify: true,
  icon: '/icone-192.png',
}

function comServiceWorker(n: Browser, record: unknown) {
  n.win.navigator.serviceWorker = { getRegistration: vi.fn(async () => record) }
  return n
}

describe('createAlerts', () => {
  describe('prepararNoGesto (chamado no clique em Iniciar)', () => {
    it('pede permissão de notificação só quando ainda não foi decidida', () => {
      const pending = navegadorFalso({ permissao: 'default' })
      alertsOf(pending).prepareOnGesture()
      expect(pending.NotificationFalsa.requestPermission).toHaveBeenCalledTimes(1)

      for (const permissao of ['granted', 'denied']) {
        const decidido = navegadorFalso({ permissao })
        alertsOf(decidido).prepareOnGesture()
        expect(decidido.NotificationFalsa.requestPermission).not.toHaveBeenCalled()
      }
    })

    it('libera o áudio uma vez só, mesmo clicando várias vezes', () => {
      const n = navegadorFalso()
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      alerts.prepareOnGesture()
      expect(n.contextos).toHaveLength(1)
      expect(n.contextos[0].resume).toHaveBeenCalled()
    })
  })

  describe('notify', () => {
    it('com permissão concedida, mostra a notificação do sistema com o texto do aviso', () => {
      const n = navegadorFalso({ permissao: 'granted' })
      alertsOf(n).notify(MENSAGEM)
      expect(n.notificacoes).toEqual([ESPERADA])
    })

    it('com o app instalado, quem mostra a notificação é o service worker, uma vez só', async () => {
      const showNotification = vi.fn(async () => {})
      const n = comServiceWorker(navegadorFalso({ permissao: 'granted' }), { active: {}, showNotification })
      alertsOf(n).notify(MENSAGEM)
      const { title, ...options } = ESPERADA
      await vi.waitFor(() => expect(showNotification).toHaveBeenCalledWith(title, options))
      expect(showNotification).toHaveBeenCalledTimes(1)
      expect(n.notificacoes).toEqual([])
    })

    it.each([
      ['ainda não existe', undefined],
      ['ainda não está ativo', { active: null, showNotification: vi.fn() }],
      ['falha', { active: {}, showNotification: vi.fn(async () => Promise.reject(new Error('failed'))) }],
    ])('se o service worker %s, usa a notificação comum', async (_, record) => {
      const n = comServiceWorker(navegadorFalso({ permissao: 'granted' }), record)
      alertsOf(n).notify(MENSAGEM)
      await vi.waitFor(() => expect(n.notificacoes).toEqual([ESPERADA]))
    })

    it('sem permissão, nem procura o service worker', () => {
      const n = comServiceWorker(navegadorFalso({ permissao: 'denied' }), undefined)
      alertsOf(n).notify(MENSAGEM)
      expect(n.win.navigator.serviceWorker!.getRegistration).not.toHaveBeenCalled()
    })

    it('com permissão negada ou pendente, não cria notificação', () => {
      for (const permissao of ['denied', 'default']) {
        const n = navegadorFalso({ permissao })
        alertsOf(n).notify(MENSAGEM)
        expect(n.notificacoes).toEqual([])
      }
    })

    it('toca três bipes', () => {
      const n = navegadorFalso()
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      alerts.notify(MENSAGEM)
      expect(n.osciladores).toHaveLength(3)
      for (const o of n.osciladores) {
        expect(o.start).toHaveBeenCalledTimes(1)
        expect(o.stop).toHaveBeenCalledTimes(1)
      }
    })

    it('vibra curto, pausa, curto', () => {
      const n = navegadorFalso()
      alertsOf(n).notify(MENSAGEM)
      expect(n.win.navigator.vibrate).toHaveBeenCalledWith([200, 100, 200])
    })

    it('se o navegador recusa a notificação (Chrome do Android), ainda toca e vibra sem quebrar', () => {
      const n = navegadorFalso({ permissao: 'granted' })
      const Recusa = function () {
        throw new TypeError('Illegal constructor')
      }
      Recusa.permission = 'granted'
      n.win.Notification = Recusa
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      expect(() => alerts.notify(MENSAGEM)).not.toThrow()
      expect(n.osciladores).toHaveLength(3)
      expect(n.win.navigator.vibrate).toHaveBeenCalled()
    })

    it('navegador sem áudio, notificação nem vibração não quebra o app', () => {
      const n = navegadorFalso({ withAudio: false, comNotificacao: false, comVibracao: false })
      const alerts = alertsOf(n)
      expect(() => alerts.prepareOnGesture()).not.toThrow()
      expect(() => alerts.notify(MENSAGEM)).not.toThrow()
    })
  })

  describe('play', () => {
    const frequencias = ({ osciladores }: Browser) => osciladores.map((o) => o.frequency.value)

    function ready(n = navegadorFalso()) {
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      return { ...n, alerts }
    }

    it('o início do foco sobe, e o do descanso desce', () => {
      const focus = ready()
      focus.alerts.play('focus')
      const [grave, agudo] = frequencias(focus)
      expect(frequencias(focus)).toHaveLength(2)
      expect(agudo).toBeGreaterThan(grave)
      const rest = ready()
      rest.alerts.play('rest')
      expect(frequencias(rest)).toEqual([agudo, grave])
    })

    it('a reta final é um tom só', () => {
      const n = ready()
      n.alerts.play('stretch')
      expect(n.osciladores).toHaveLength(1)
    })

    it('sem áudio liberado, o aviso é deixado de lado e não toca atrasado', async () => {
      vi.useFakeTimers()
      const n = navegadorFalso()
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      const [context] = n.contextos
      context.state = 'suspended'
      let liberar = () => {}
      context.resume = vi.fn(() => new Promise<void>((ok) => (liberar = ok)))
      alerts.play('stretch', 1)
      await vi.advanceTimersByTimeAsync(10_000)
      liberar()
      await vi.advanceTimersByTimeAsync(0)
      expect(n.osciladores).toHaveLength(0)
      vi.useRealTimers()
    })
  })

  describe('duas abas', () => {
    function travasDoNavegador() {
      const presas = new Set<string>()
      return {
        async request(name: string, { ifAvailable }: LockOptions, task: (lock: object | null) => unknown) {
          expect(ifAvailable).toBe(true)
          if (presas.has(name)) return task(null)
          presas.add(name)
          await task({ name: name })
          presas.delete(name)
        },
      }
    }

    function abas(howMany: number) {
      const locks = travasDoNavegador()
      return Array.from({ length: howMany }, () => {
        const n = navegadorFalso({ permissao: 'granted' })
        n.win.navigator.locks = locks
        return { ...n, alerts: alertsOf(n) }
      })
    }

    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('o fim da sessão toca e notifica em uma aba só, mesmo com a outra atrasada', async () => {
      const [a, b] = abas(2)
      a.alerts.prepareOnGesture()
      b.alerts.prepareOnGesture()
      a.alerts.notify(MENSAGEM, 1_000)
      await vi.advanceTimersByTimeAsync(60_000)
      b.alerts.notify(MENSAGEM, 1_000)
      await vi.advanceTimersByTimeAsync(0)
      expect([a, b].map((aba) => aba.osciladores.length)).toEqual([3, 0])
      expect([a, b].map((aba) => aba.notificacoes.length)).toEqual([1, 0])
    })

    it('a aba sem áudio liberado não fica com a vez de tocar', async () => {
      const [muda, withAudio] = abas(2)
      muda.alerts.prepareOnGesture()
      muda.contextos[0].state = 'suspended'
      muda.contextos[0].resume = vi.fn(() => new Promise<void>(() => {}))
      withAudio.alerts.prepareOnGesture()
      muda.alerts.play('stretch', 1_000)
      withAudio.alerts.play('stretch', 1_000)
      await vi.advanceTimersByTimeAsync(0)
      expect(withAudio.osciladores).toHaveLength(1)
    })

    it('a sessão seguinte volta a avisar', async () => {
      const [a] = abas(1)
      a.alerts.prepareOnGesture()
      a.alerts.play('stretch', 1_000)
      a.alerts.play('stretch', 2_000)
      await vi.advanceTimersByTimeAsync(0)
      expect(a.osciladores).toHaveLength(2)
    })
  })
})
