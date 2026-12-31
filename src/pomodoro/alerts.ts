type Tone = { frequency: number; delay: number; duration: number; volume: number }

export type AlertSound = 'focus' | 'rest' | 'stretch' | 'end'

type Message = { title: string; body: string }

// `renotify` exists in Chrome and is not in the TypeScript definitions
type NotificationWithRenotify = NotificationOptions & { renotify?: boolean }

const LOW_TONE = 523
const HIGH_TONE = 784

const tone = (frequency: number, delay: number, duration = 0.2, volume = 0.3): Tone => ({
  frequency,
  delay,
  duration,
  volume,
})
const NOTES: Record<AlertSound, Tone[]> = {
  focus: [tone(LOW_TONE, 0), tone(HIGH_TONE, 0.22, 0.35)],
  rest: [tone(HIGH_TONE, 0), tone(LOW_TONE, 0.22, 0.35)],
  stretch: [tone(LOW_TONE, 0, 0.8, 0.15)],
  end: [tone(880, 0), tone(880, 0.35), tone(880, 0.7)],
}
const TOLERANCE_MS = 2_000
// A hidden tab can reach the same notice up to 1 minute late
const KEEP_TURN_MS = 90_000
const VIBRATION = [200, 100, 200]

type AlertWindow = { navigator: Pick<Navigator, 'locks' | 'serviceWorker' | 'vibrate'> } & Pick<
  typeof globalThis,
  'AudioContext' | 'Notification'
>

export type Alerts = ReturnType<typeof createAlerts>

export function createAlerts(win: AlertWindow) {
  let audio: AudioContext | null = null

  function audioContext() {
    if (audio || typeof win.AudioContext !== 'function') return audio
    try {
      audio = new win.AudioContext()
    } catch {
      audio = null
    }
    return audio
  }

  function wake(ctx: AudioContext) {
    return ctx.state === 'running' ? null : ctx.resume()
  }

  function sound(ctx: AudioContext, type: AlertSound) {
    try {
      for (const { frequency, delay, duration, volume } of NOTES[type]) {
        const start = ctx.currentTime + delay
        const oscillator = ctx.createOscillator()
        const gain = ctx.createGain()
        oscillator.frequency.value = frequency
        gain.gain.setValueAtTime(volume, start)
        gain.gain.exponentialRampToValueAtTime(0.001, start + duration)
        oscillator.connect(gain)
        gain.connect(ctx.destination)
        oscillator.start(start)
        oscillator.stop(start + duration)
      }
    } catch {
      return
    }
  }

  // Without a tap on the page, the browser holds the sound. If it is only released later, the notice is no longer on time
  function withAudio(task: (ctx: AudioContext) => void) {
    const ctx = audioContext()
    if (!ctx) return
    const requestedAt = Date.now()
    const waitingFor = wake(ctx)
    if (ctx.state === 'running') task(ctx)
    else waitingFor?.then(() => Date.now() - requestedAt <= TOLERANCE_MS && task(ctx)).catch(() => {})
  }

  // With the app in two tabs, the first one to reach the instant of the notice takes it
  function inOneTab(name: string, instant: number | null | undefined, task: () => void) {
    const { locks } = win.navigator
    if (instant == null || locks === undefined) {
      task()
      return
    }
    locks
      .request(`aviso:${name}:${instant}`, { ifAvailable: true }, (lock) => {
        if (lock === null) return undefined
        task()
        return new Promise((release) => setTimeout(release, KEEP_TURN_MS))
      })
      .catch(() => {})
  }

  const play = (type: AlertSound, instant?: number | null) =>
    withAudio((ctx) => inOneTab(type, instant, () => sound(ctx, type)))

  function sendNotification({ title, body }: Message) {
    const NotificationClass = win.Notification
    if (typeof NotificationClass !== 'function' || NotificationClass.permission !== 'granted') return
    const options: NotificationWithRenotify = { body: body, tag: 'pomodoro', renotify: true, icon: '/icone-192.png' }

    function shared() {
      try {
        new NotificationClass(title, options)
      } catch {
        return
      }
    }

    // Chrome on Android only accepts a notification created by the service worker
    const container = win.navigator?.serviceWorker
    if (!container) {
      shared()
      return
    }
    container
      .getRegistration()
      .then((record) => (record?.active ? record.showNotification(title, options) : shared()))
      .catch(shared)
  }

  function vibrate() {
    if (typeof win.navigator?.vibrate !== 'function') return
    try {
      win.navigator.vibrate(VIBRATION)
    } catch {
      return
    }
  }

  return {
    prepareOnGesture() {
      const ctx = audioContext()
      if (ctx) wake(ctx)?.catch(() => {})
      const NotificationClass = win.Notification
      if (typeof NotificationClass === 'function' && NotificationClass.permission === 'default') {
        Promise.resolve(NotificationClass.requestPermission()).catch(() => {})
      }
    },
    play,
    notify(message: Message, instant?: number | null) {
      play('end', instant)
      inOneTab('notificacao', instant, () => {
        sendNotification(message)
        vibrate()
      })
    },
  }
}
