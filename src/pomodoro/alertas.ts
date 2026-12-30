type Tone = { frequencia: number; atraso: number; duracao: number; volume: number }

export type AlertSound = 'foco' | 'descanso' | 'reta' | 'fim'

type Message = { titulo: string; corpo: string }

// `renotify` exists in Chrome and is not in the TypeScript definitions
type NotificationWithRenotify = NotificationOptions & { renotify?: boolean }

const GRAVE = 523
const AGUDO = 784

const tom = (frequencia: number, atraso: number, duracao = 0.2, volume = 0.3): Tone => ({
  frequencia,
  atraso,
  duracao,
  volume,
})
const NOTAS: Record<AlertSound, Tone[]> = {
  foco: [tom(GRAVE, 0), tom(AGUDO, 0.22, 0.35)],
  descanso: [tom(AGUDO, 0), tom(GRAVE, 0.22, 0.35)],
  reta: [tom(GRAVE, 0, 0.8, 0.15)],
  fim: [tom(880, 0), tom(880, 0.35), tom(880, 0.7)],
}
const TOLERANCIA_MS = 2_000
// Uma aba escondida pode chegar até 1 minuto atrasada ao mesmo aviso
const GUARDAR_VEZ_MS = 90_000
const VIBRACAO = [200, 100, 200]

type AlertWindow = { navigator: Pick<Navigator, 'locks' | 'serviceWorker' | 'vibrate'> } & Pick<
  typeof globalThis,
  'AudioContext' | 'Notification'
>

export type Alerts = ReturnType<typeof criarAlertas>

export function criarAlertas(janela: AlertWindow) {
  let audio: AudioContext | null = null

  function contextoDeAudio() {
    if (audio || typeof janela.AudioContext !== 'function') return audio
    try {
      audio = new janela.AudioContext()
    } catch {
      audio = null
    }
    return audio
  }

  function acordar(ctx: AudioContext) {
    return ctx.state === 'running' ? null : ctx.resume()
  }

  function soar(ctx: AudioContext, tipo: AlertSound) {
    try {
      for (const { frequencia, atraso, duracao, volume } of NOTAS[tipo]) {
        const inicio = ctx.currentTime + atraso
        const oscilador = ctx.createOscillator()
        const ganho = ctx.createGain()
        oscilador.frequency.value = frequencia
        ganho.gain.setValueAtTime(volume, inicio)
        ganho.gain.exponentialRampToValueAtTime(0.001, inicio + duracao)
        oscilador.connect(ganho)
        ganho.connect(ctx.destination)
        oscilador.start(inicio)
        oscilador.stop(inicio + duracao)
      }
    } catch {
      return
    }
  }

  // Sem um toque na página, o navegador segura o som. Se ele só for liberado depois, o aviso já perdeu a hora
  function comAudio(tarefa: (ctx: AudioContext) => void) {
    const ctx = contextoDeAudio()
    if (!ctx) return
    const pedidoEm = Date.now()
    const espera = acordar(ctx)
    if (ctx.state === 'running') tarefa(ctx)
    else espera?.then(() => Date.now() - pedidoEm <= TOLERANCIA_MS && tarefa(ctx)).catch(() => {})
  }

  // Com o app em duas abas, a primeira que chega ao instante do aviso fica com ele
  function emUmaAba(nome: string, instante: number | null | undefined, tarefa: () => void) {
    const { locks } = janela.navigator
    if (instante == null || locks === undefined) {
      tarefa()
      return
    }
    locks
      .request(`aviso:${nome}:${instante}`, { ifAvailable: true }, (trava) => {
        if (trava === null) return undefined
        tarefa()
        return new Promise((soltar) => setTimeout(soltar, GUARDAR_VEZ_MS))
      })
      .catch(() => {})
  }

  const tocar = (tipo: AlertSound, instante?: number | null) =>
    comAudio((ctx) => emUmaAba(tipo, instante, () => soar(ctx, tipo)))

  function notificar({ titulo, corpo }: Message) {
    const Notificacao = janela.Notification
    if (typeof Notificacao !== 'function' || Notificacao.permission !== 'granted') return
    const opcoes: NotificationWithRenotify = { body: corpo, tag: 'pomodoro', renotify: true, icon: '/icone-192.png' }

    function comum() {
      try {
        new Notificacao(titulo, opcoes)
      } catch {
        return
      }
    }

    // O Chrome do Android só aceita notificação criada pelo service worker
    const container = janela.navigator?.serviceWorker
    if (!container) {
      comum()
      return
    }
    container
      .getRegistration()
      .then((registro) => (registro?.active ? registro.showNotification(titulo, opcoes) : comum()))
      .catch(comum)
  }

  function vibrar() {
    if (typeof janela.navigator?.vibrate !== 'function') return
    try {
      janela.navigator.vibrate(VIBRACAO)
    } catch {
      return
    }
  }

  return {
    prepararNoGesto() {
      const ctx = contextoDeAudio()
      if (ctx) acordar(ctx)?.catch(() => {})
      const Notificacao = janela.Notification
      if (typeof Notificacao === 'function' && Notificacao.permission === 'default') {
        Promise.resolve(Notificacao.requestPermission()).catch(() => {})
      }
    },
    tocar,
    avisar(mensagem: Message, instante?: number | null) {
      tocar('fim', instante)
      emUmaAba('notificacao', instante, () => {
        notificar(mensagem)
        vibrar()
      })
    },
  }
}
