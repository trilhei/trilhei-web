import { SOM_PADRAO, ganhoDe } from './preferencia'
import { gerarRuido } from './ruido'

const TRAVA = 'som-de-foco'
const TRANSICAO = 0.3
const DESLIGAR_MS = 1_000
const AVISO_MS = 1_200
const VOLUME_NO_AVISO = 0.2

export function criarTocador(win) {
  let contexto = null
  let volumeGeral = null
  let atenuacao = null
  let avisoAte = 0
  let volume = SOM_PADRAO.volume
  let pedido = null
  let turn = null
  let current = null
  let desligamento = null
  const prontos = new Map()

  function abrirAudio() {
    if (contexto || typeof win.AudioContext !== 'function') return contexto
    try {
      contexto = new win.AudioContext()
      volumeGeral = contexto.createGain()
      volumeGeral.gain.value = ganhoDe(volume)
      atenuacao = contexto.createGain()
      volumeGeral.connect(atenuacao)
      atenuacao.connect(contexto.destination)
      // No iPhone, diz ao sistema que é som contínuo, e não um efeito curto
      if (win.navigator.audioSession) win.navigator.audioSession.type = 'playback'
    } catch {
      contexto = null
    }
    return contexto
  }

  function wake() {
    if (pedido === null || contexto === null || contexto.state === 'running') return
    contexto.resume().catch(() => {})
  }

  function atenuar() {
    const faltaMs = avisoAte - Date.now()
    if (atenuacao === null || faltaMs <= 0) return
    const now = contexto.currentTime
    atenuacao.gain.cancelScheduledValues(now)
    atenuacao.gain.setTargetAtTime(VOLUME_NO_AVISO, now, 0.03)
    atenuacao.gain.setTargetAtTime(1, now + faltaMs / 1_000, 0.2)
  }

  function amostrasDe(tipo) {
    if (!prontos.has(tipo)) {
      const amostras = gerarRuido(tipo, { taxa: contexto.sampleRate })
      const buffer = contexto.createBuffer(1, amostras.length, contexto.sampleRate)
      buffer.copyToChannel(amostras, 0)
      prontos.set(tipo, buffer)
    }
    return prontos.get(tipo)
  }

  function calar() {
    if (current === null) return
    const { fonte, entrada } = current
    const now = contexto.currentTime
    entrada.gain.cancelScheduledValues(now)
    entrada.gain.setValueAtTime(entrada.gain.value, now)
    entrada.gain.linearRampToValueAtTime(0, now + TRANSICAO)
    fonte.stop(now + TRANSICAO)
    current = null
  }

  function sound() {
    if (current?.tipo === pedido) return
    calar()
    const now = contexto.currentTime
    const fonte = contexto.createBufferSource()
    const entrada = contexto.createGain()
    fonte.buffer = amostrasDe(pedido)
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
    const minha = { chegou: false, devolver: () => desistencia.abort() }
    turn = minha
    const guardar = () =>
      new Promise((release) => {
        minha.devolver = release
        minha.chegou = true
        if (turn === minha) sound()
        else release()
      })
    locks.request(TRAVA, { signal: desistencia.signal }, guardar).catch(() => {})
  }

  return {
    wake,
    play(tipo) {
      pedido = tipo
      clearTimeout(desligamento)
      if (contexto === null && abrirAudio() !== null) atenuar()
      if (contexto === null) return
      wake()
      if (turn === null) pedirVez()
      if (turn.chegou) sound()
    },
    parar() {
      if (pedido === null) return
      pedido = null
      if (contexto === null) return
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
    mudarVolume(newItem) {
      volume = newItem
      volumeGeral?.gain.setTargetAtTime(ganhoDe(volume), contexto.currentTime, 0.05)
    },
  }
}
