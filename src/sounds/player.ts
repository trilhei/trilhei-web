import { DEFAULT_SOUND, gainOf } from './focusSound'
import { generateNoise } from './noise'
import type { NoiseType } from './noise'

// `audioSession` existe no Safari e não está nas definições do TypeScript
type PlayerWindow = Pick<typeof globalThis, 'AudioContext'> & {
  navigator: Pick<Navigator, 'locks'> & { audioSession?: { type: string } }
}

// As três partes do áudio aberto são criadas juntas
type OpenAudio = { context: AudioContext; mainVolume: GainNode; damping: GainNode }

type Turn = { reached: boolean; restore: () => void }

type Sound = { type: NoiseType; source: AudioBufferSourceNode; entry: GainNode }

export type Player = ReturnType<typeof createPlayer>

const LOCK = 'focus-sound'
const TRANSITION = 0.3
const FADE_OUT_MS = 1_000
const NOTICE_MS = 1_200
const NOTICE_VOLUME = 0.2

export function createPlayer(win: PlayerWindow) {
  let audio: OpenAudio | null = null
  let noticeUntil = 0
  let volume = DEFAULT_SOUND.volume
  let request: NoiseType | null = null
  let turn: Turn | null = null
  let current: Sound | null = null
  let shutdown: ReturnType<typeof setTimeout> | undefined
  const readyCards = new Map<NoiseType, AudioBuffer>()

  function openAudio() {
    if (audio || typeof win.AudioContext !== 'function') return audio
    try {
      const context = new win.AudioContext()
      const mainVolume = context.createGain()
      mainVolume.gain.value = gainOf(volume)
      const damping = context.createGain()
      mainVolume.connect(damping)
      damping.connect(context.destination)
      audio = { context, mainVolume, damping }
      // No iPhone, diz ao sistema que o som é contínuo, e não um efeito curto
      if (win.navigator.audioSession) win.navigator.audioSession.type = 'playback'
    } catch {
      audio = null
    }
    return audio
  }

  function wake() {
    if (request === null || audio === null || audio.context.state === 'running') return
    audio.context.resume().catch(() => {})
  }

  function soften() {
    const msLeft = noticeUntil - Date.now()
    if (audio === null || msLeft <= 0) return
    const { context, damping } = audio
    const now = context.currentTime
    damping.gain.cancelScheduledValues(now)
    damping.gain.setTargetAtTime(NOTICE_VOLUME, now, 0.03)
    damping.gain.setTargetAtTime(1, now + msLeft / 1_000, 0.2)
  }

  function samplesOf(context: AudioContext, type: NoiseType) {
    const ready = readyCards.get(type)
    if (ready !== undefined) return ready
    const samples = generateNoise(type, { rate: context.sampleRate })
    const buffer = context.createBuffer(1, samples.length, context.sampleRate)
    buffer.copyToChannel(samples, 0)
    readyCards.set(type, buffer)
    return buffer
  }

  function silence() {
    if (current === null || audio === null) return
    const { source, entry } = current
    const now = audio.context.currentTime
    entry.gain.cancelScheduledValues(now)
    entry.gain.setValueAtTime(entry.gain.value, now)
    entry.gain.linearRampToValueAtTime(0, now + TRANSITION)
    source.stop(now + TRANSITION)
    current = null
  }

  function sound() {
    if (audio === null || request === null || current?.type === request) return
    const { context, mainVolume } = audio
    silence()
    const now = context.currentTime
    const source = context.createBufferSource()
    const entry = context.createGain()
    source.buffer = samplesOf(context, request)
    source.loop = true
    entry.gain.setValueAtTime(0, now)
    entry.gain.linearRampToValueAtTime(1, now + TRANSITION)
    source.connect(entry)
    entry.connect(mainVolume)
    source.start()
    current = { type: request, source, entry }
  }

  // Com o app em duas abas, a trava deixa só uma tocar. A outra assume quando esta para
  function requestTurn() {
    const { locks } = win.navigator
    if (locks === undefined) {
      turn = { reached: true, restore() {} }
      return
    }
    const abandonment = new AbortController()
    const mine: Turn = { reached: false, restore: () => abandonment.abort() }
    turn = mine
    const keep = () =>
      new Promise<void>((release) => {
        mine.restore = release
        mine.reached = true
        if (turn === mine) sound()
        else release()
      })
    locks.request(LOCK, { signal: abandonment.signal }, keep).catch(() => {})
  }

  return {
    wake,
    play(type: NoiseType) {
      request = type
      clearTimeout(shutdown)
      if (audio === null && openAudio() !== null) soften()
      if (audio === null) return
      wake()
      if (turn === null) requestTurn()
      if (turn?.reached) sound()
    },
    stop() {
      if (request === null) return
      request = null
      if (audio === null) return
      const { context } = audio
      silence()
      turn?.restore()
      turn = null
      shutdown = setTimeout(() => context.suspend().catch(() => {}), FADE_OUT_MS)
    },
    // O aviso do começo vem antes do ruído, então a hora dele fica guardada para quando o ruído abrir
    lower() {
      noticeUntil = Date.now() + NOTICE_MS
      soften()
    },
    changeVolume(newItem: number) {
      volume = newItem
      audio?.mainVolume.gain.setTargetAtTime(gainOf(volume), audio.context.currentTime, 0.05)
    },
  }
}
