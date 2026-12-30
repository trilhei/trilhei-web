import { SOM_PADRAO, ganhoDe } from './preferencia'
import { gerarRuido } from './ruido'
import type { NoiseType } from './ruido'

// `audioSession` exists in Safari and is not in the TypeScript definitions
type PlayerWindow = Pick<typeof globalThis, 'AudioContext'> & {
  navigator: Pick<Navigator, 'locks'> & { audioSession?: { type: string } }
}

// The three parts of the open audio are created together
type OpenAudio = { contexto: AudioContext; volumeGeral: GainNode; atenuacao: GainNode }

type Turn = { chegou: boolean; devolver: () => void }

type Sound = { tipo: NoiseType; fonte: AudioBufferSourceNode; entrada: GainNode }

export type Player = ReturnType<typeof criarTocador>

const TRAVA = 'som-de-foco'
const TRANSICAO = 0.3
const DESLIGAR_MS = 1_000
const AVISO_MS = 1_200
const VOLUME_NO_AVISO = 0.2

export function criarTocador(win: PlayerWindow) {
  let audio: OpenAudio | null = null
  let avisoAte = 0
  let volume = SOM_PADRAO.volume
  let pedido: NoiseType | null = null
  let turn: Turn | null = null
  let current: Sound | null = null
  let desligamento: ReturnType<typeof setTimeout> | undefined
  const prontos = new Map<NoiseType, AudioBuffer>()

  function abrirAudio() {
    if (audio || typeof win.AudioContext !== 'function') return audio
    try {
      const contexto = new win.AudioContext()
      const volumeGeral = contexto.createGain()
      volumeGeral.gain.value = ganhoDe(volume)
      const atenuacao = contexto.createGain()
      volumeGeral.connect(atenuacao)
      atenuacao.connect(contexto.destination)
      audio = { contexto, volumeGeral, atenuacao }
      // No iPhone, diz ao sistema que é som contínuo, e não um efeito curto
      if (win.navigator.audioSession) win.navigator.audioSession.type = 'playback'
    } catch {
      audio = null
    }
    return audio
  }

  function wake() {
    if (pedido === null || audio === null || audio.contexto.state === 'running') return
    audio.contexto.resume().catch(() => {})
  }

  function atenuar() {
    const faltaMs = avisoAte - Date.now()
    if (audio === null || faltaMs <= 0) return
    const { contexto, atenuacao } = audio
    const now = contexto.currentTime
    atenuacao.gain.cancelScheduledValues(now)
    atenuacao.gain.setTargetAtTime(VOLUME_NO_AVISO, now, 0.03)
    atenuacao.gain.setTargetAtTime(1, now + faltaMs / 1_000, 0.2)
  }

  function amostrasDe(contexto: AudioContext, tipo: NoiseType) {
    const pronto = prontos.get(tipo)
    if (pronto !== undefined) return pronto
    const amostras = gerarRuido(tipo, { taxa: contexto.sampleRate })
    const buffer = contexto.createBuffer(1, amostras.length, contexto.sampleRate)
    buffer.copyToChannel(amostras, 0)
    prontos.set(tipo, buffer)
    return buffer
  }

  function calar() {
    if (current === null || audio === null) return
    const { fonte, entrada } = current
    const now = audio.contexto.currentTime
    entrada.gain.cancelScheduledValues(now)
    entrada.gain.setValueAtTime(entrada.gain.value, now)
    entrada.gain.linearRampToValueAtTime(0, now + TRANSICAO)
    fonte.stop(now + TRANSICAO)
    current = null
  }

  function sound() {
    if (audio === null || pedido === null || current?.tipo === pedido) return
    const { contexto, volumeGeral } = audio
    calar()
    const now = contexto.currentTime
    const fonte = contexto.createBufferSource()
    const entrada = contexto.createGain()
    fonte.buffer = amostrasDe(contexto, pedido)
    fonte.loop = true
    entrada.gain.setValueAtTime(0, now)
    entrada.gain.linearRampToValueAtTime(1, now + TRANSICAO)
    fonte.connect(entrada)
    entrada.connect(volumeGeral)
    fonte.start()
    current = { tipo: pedido, fonte, entrada }
  }

  // Com o app em duas abas, a trava deixa só uma tocar. A outra assume quando esta para.
  function pedirVez() {
    const { locks } = win.navigator
    if (locks === undefined) {
      turn = { chegou: true, devolver() {} }
      return
    }
    const desistencia = new AbortController()
    const minha: Turn = { chegou: false, devolver: () => desistencia.abort() }
    turn = minha
    const guardar = () =>
      new Promise<void>((release) => {
        minha.devolver = release
        minha.chegou = true
        if (turn === minha) sound()
        else release()
      })
    locks.request(TRAVA, { signal: desistencia.signal }, guardar).catch(() => {})
  }

  return {
    wake,
    play(tipo: NoiseType) {
      pedido = tipo
      clearTimeout(desligamento)
      if (audio === null && abrirAudio() !== null) atenuar()
      if (audio === null) return
      wake()
      if (turn === null) pedirVez()
      if (turn?.chegou) sound()
    },
    parar() {
      if (pedido === null) return
      pedido = null
      if (audio === null) return
      const { contexto } = audio
      calar()
      turn?.devolver()
      turn = null
      desligamento = setTimeout(() => contexto.suspend().catch(() => {}), DESLIGAR_MS)
    },
    // O aviso de início chega antes do ruído, então a hora fica guardada para quando ele abrir
    abaixar() {
      avisoAte = Date.now() + AVISO_MS
      atenuar()
    },
    mudarVolume(newItem: number) {
      volume = newItem
      audio?.volumeGeral.gain.setTargetAtTime(ganhoDe(volume), audio.contexto.currentTime, 0.05)
    },
  }
}
