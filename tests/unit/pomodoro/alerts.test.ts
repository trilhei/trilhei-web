import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Mock } from 'vitest'
import { createAlerts } from '@/pomodoro/alerts'
import { like } from '../../helpers/like'

// Only the parts of the browser each test turns on
type Win = { navigator: { vibrate?: Mock; serviceWorker?: { getRegistration: Mock }; locks?: object } } & Record<
  string,
  unknown
>

function fakeBrowser({
  initialPermission = 'default',
  withAudio = true,
  withNotification = true,
  withVibration = true,
} = {}) {
  type Oscillator = { frequency: { value: number }; connect: Mock; start: Mock; stop: Mock }
  const oscillators: Oscillator[] = []
  const contexts: FakeAudioContext[] = []
  class FakeAudioContext {
    state = 'suspended'
    currentTime = 0
    destination = {}
    resume = vi.fn(async () => {
      this.state = 'running'
    })
    constructor() {
      contexts.push(this)
    }
    createOscillator() {
      const o = { frequency: { value: 0 }, connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
      oscillators.push(o)
      return o
    }
    createGain() {
      return { gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: vi.fn() }
    }
  }
  const shownNotifications: object[] = []
  function FakeNotification(title: string, options: object) {
    shownNotifications.push({ title, ...options })
  }
  FakeNotification.permission = initialPermission
  FakeNotification.requestPermission = vi.fn(async () => 'granted')

  const win: Win = { navigator: {} }
  if (withAudio) win.AudioContext = FakeAudioContext
  if (withNotification) win.Notification = FakeNotification
  if (withVibration) win.navigator.vibrate = vi.fn(() => true)
  return { win, oscillators, contexts, shownNotifications, FakeNotification }
}

type Browser = ReturnType<typeof fakeBrowser>

const alertsOf = (n: Pick<Browser, 'win'>) => createAlerts(like(n.win))

const MESSAGE = { title: 'Focus complete!', body: 'Time for a short break: 5 minutes.' }

const EXPECTED = {
  title: 'Focus complete!',
  body: 'Time for a short break: 5 minutes.',
  tag: 'pomodoro',
  renotify: true,
  icon: '/icone-192.png',
}

function withServiceWorker(n: Browser, record: unknown) {
  n.win.navigator.serviceWorker = { getRegistration: vi.fn(async () => record) }
  return n
}

describe('createAlerts', () => {
  describe('prepararNoGesto (chamado no clique em Iniciar)', () => {
    it('pede permissão de notificação só quando ainda não foi decidida', () => {
      const pending = fakeBrowser({ initialPermission: 'default' })
      alertsOf(pending).prepareOnGesture()
      expect(pending.FakeNotification.requestPermission).toHaveBeenCalledTimes(1)

      for (const initialPermission of ['granted', 'denied']) {
        const decided = fakeBrowser({ initialPermission })
        alertsOf(decided).prepareOnGesture()
        expect(decided.FakeNotification.requestPermission).not.toHaveBeenCalled()
      }
    })

    it('libera o áudio uma vez só, mesmo clicando várias vezes', () => {
      const n = fakeBrowser()
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      alerts.prepareOnGesture()
      expect(n.contexts).toHaveLength(1)
      expect(n.contexts[0].resume).toHaveBeenCalled()
    })
  })

  describe('notify', () => {
    it('com permissão concedida, mostra a notificação do sistema com o texto do aviso', () => {
      const n = fakeBrowser({ initialPermission: 'granted' })
      alertsOf(n).notify(MESSAGE)
      expect(n.shownNotifications).toEqual([EXPECTED])
    })

    it('com o app instalado, quem mostra a notificação é o service worker, uma vez só', async () => {
      const showNotification = vi.fn(async () => {})
      const n = withServiceWorker(fakeBrowser({ initialPermission: 'granted' }), { active: {}, showNotification })
      alertsOf(n).notify(MESSAGE)
      const { title, ...options } = EXPECTED
      await vi.waitFor(() => expect(showNotification).toHaveBeenCalledWith(title, options))
      expect(showNotification).toHaveBeenCalledTimes(1)
      expect(n.shownNotifications).toEqual([])
    })

    it.each([
      ['ainda não existe', undefined],
      ['ainda não está ativo', { active: null, showNotification: vi.fn() }],
      ['falha', { active: {}, showNotification: vi.fn(async () => Promise.reject(new Error('failed'))) }],
    ])('se o service worker %s, usa a notificação comum', async (_, record) => {
      const n = withServiceWorker(fakeBrowser({ initialPermission: 'granted' }), record)
      alertsOf(n).notify(MESSAGE)
      await vi.waitFor(() => expect(n.shownNotifications).toEqual([EXPECTED]))
    })

    it('sem permissão, nem procura o service worker', () => {
      const n = withServiceWorker(fakeBrowser({ initialPermission: 'denied' }), undefined)
      alertsOf(n).notify(MESSAGE)
      expect(n.win.navigator.serviceWorker!.getRegistration).not.toHaveBeenCalled()
    })

    it('com permissão negada ou pendente, não cria notificação', () => {
      for (const initialPermission of ['denied', 'default']) {
        const n = fakeBrowser({ initialPermission })
        alertsOf(n).notify(MESSAGE)
        expect(n.shownNotifications).toEqual([])
      }
    })

    it('toca três bipes', () => {
      const n = fakeBrowser()
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      alerts.notify(MESSAGE)
      expect(n.oscillators).toHaveLength(3)
      for (const o of n.oscillators) {
        expect(o.start).toHaveBeenCalledTimes(1)
        expect(o.stop).toHaveBeenCalledTimes(1)
      }
    })

    it('vibra curto, pausa, curto', () => {
      const n = fakeBrowser()
      alertsOf(n).notify(MESSAGE)
      expect(n.win.navigator.vibrate).toHaveBeenCalledWith([200, 100, 200])
    })

    it('se o navegador recusa a notificação (Chrome do Android), ainda toca e vibra sem quebrar', () => {
      const n = fakeBrowser({ initialPermission: 'granted' })
      const Rejection = function () {
        throw new TypeError('Illegal constructor')
      }
      Rejection.permission = 'granted'
      n.win.Notification = Rejection
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      expect(() => alerts.notify(MESSAGE)).not.toThrow()
      expect(n.oscillators).toHaveLength(3)
      expect(n.win.navigator.vibrate).toHaveBeenCalled()
    })

    it('navegador sem áudio, notificação nem vibração não quebra o app', () => {
      const n = fakeBrowser({ withAudio: false, withNotification: false, withVibration: false })
      const alerts = alertsOf(n)
      expect(() => alerts.prepareOnGesture()).not.toThrow()
      expect(() => alerts.notify(MESSAGE)).not.toThrow()
    })
  })

  describe('play', () => {
    const frequencies = ({ oscillators }: Browser) => oscillators.map((o) => o.frequency.value)

    function ready(n = fakeBrowser()) {
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      return { ...n, alerts }
    }

    it('o início do foco sobe, e o do descanso desce', () => {
      const focus = ready()
      focus.alerts.play('focus')
      const [low, high] = frequencies(focus)
      expect(frequencies(focus)).toHaveLength(2)
      expect(high).toBeGreaterThan(low)
      const rest = ready()
      rest.alerts.play('rest')
      expect(frequencies(rest)).toEqual([high, low])
    })

    it('a reta final é um tom só', () => {
      const n = ready()
      n.alerts.play('stretch')
      expect(n.oscillators).toHaveLength(1)
    })

    it('sem áudio liberado, o aviso é deixado de lado e não toca atrasado', async () => {
      vi.useFakeTimers()
      const n = fakeBrowser()
      const alerts = alertsOf(n)
      alerts.prepareOnGesture()
      const [context] = n.contexts
      context.state = 'suspended'
      let release = () => {}
      context.resume = vi.fn(() => new Promise<void>((ok) => (release = ok)))
      alerts.play('stretch', 1)
      await vi.advanceTimersByTimeAsync(10_000)
      release()
      await vi.advanceTimersByTimeAsync(0)
      expect(n.oscillators).toHaveLength(0)
      vi.useRealTimers()
    })
  })

  describe('duas abas', () => {
    function browserLocks() {
      const held = new Set<string>()
      return {
        async request(name: string, { ifAvailable }: LockOptions, task: (lock: object | null) => unknown) {
          expect(ifAvailable).toBe(true)
          if (held.has(name)) return task(null)
          held.add(name)
          await task({ name: name })
          held.delete(name)
        },
      }
    }

    function openTabs(howMany: number) {
      const locks = browserLocks()
      return Array.from({ length: howMany }, () => {
        const n = fakeBrowser({ initialPermission: 'granted' })
        n.win.navigator.locks = locks
        return { ...n, alerts: alertsOf(n) }
      })
    }

    beforeEach(() => vi.useFakeTimers())
    afterEach(() => vi.useRealTimers())

    it('o fim da sessão toca e notifica em uma aba só, mesmo com a outra atrasada', async () => {
      const [a, b] = openTabs(2)
      a.alerts.prepareOnGesture()
      b.alerts.prepareOnGesture()
      a.alerts.notify(MESSAGE, 1_000)
      await vi.advanceTimersByTimeAsync(60_000)
      b.alerts.notify(MESSAGE, 1_000)
      await vi.advanceTimersByTimeAsync(0)
      expect([a, b].map((tab) => tab.oscillators.length)).toEqual([3, 0])
      expect([a, b].map((tab) => tab.shownNotifications.length)).toEqual([1, 0])
    })

    it('a aba sem áudio liberado não fica com a vez de tocar', async () => {
      const [mutedTab, withAudio] = openTabs(2)
      mutedTab.alerts.prepareOnGesture()
      mutedTab.contexts[0].state = 'suspended'
      mutedTab.contexts[0].resume = vi.fn(() => new Promise<void>(() => {}))
      withAudio.alerts.prepareOnGesture()
      mutedTab.alerts.play('stretch', 1_000)
      withAudio.alerts.play('stretch', 1_000)
      await vi.advanceTimersByTimeAsync(0)
      expect(withAudio.oscillators).toHaveLength(1)
    })

    it('a sessão seguinte volta a avisar', async () => {
      const [a] = openTabs(1)
      a.alerts.prepareOnGesture()
      a.alerts.play('stretch', 1_000)
      a.alerts.play('stretch', 2_000)
      await vi.advanceTimersByTimeAsync(0)
      expect(a.oscillators).toHaveLength(2)
    })
  })
})
