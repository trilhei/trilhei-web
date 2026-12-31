import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createFocus } from '../focuses/focuses'
import { REVIEW } from '../focuses/reviewFocus'
import { clearOldFocuses, recordFocus } from '../focuses/storage'
import { useOtherTab } from '../hooks/useOtherTab'
import { useTasks } from '../tasks/TasksContext'
import { createAlerts } from './alerts'
import { noticeMessage, tabTitle } from './notices'
import { RelogioContext, TimersContext } from './contextos'
import { DEFAULT_FOCUS, initialState, inLastStretch, notStarted, pause, remaining, backToFocus } from './pomodoro'
import { loadTimers, saveTimers } from './storage'
import {
  changeTimer,
  advanceTimers,
  restoreTimer,
  keepTimer,
  startTimer,
  keepOnly,
  normalizeTimers,
  skipTimer,
  resetTimer,
  timerDe,
} from './timers'

const TICK_MS = 250

let alertasDoNavegador = null
const alertasPadrao = () => (alertasDoNavegador ??= createAlerts(window))

function comTrava(task) {
  if (navigator.locks === undefined) task()
  else navigator.locks.request('pomodoro-focos', task).catch(task)
}

export function PomodoroProvider({ storage = window.localStorage, alertas, children }) {
  const avisos = alertas ?? alertasPadrao()
  const { tasks, getTask, incrementPomodoro } = useTasks()
  const [timers, setTimers] = useState(() => loadTimers(storage, Date.now()))
  const [now, setNow] = useState(() => Date.now())
  const timersRef = useRef(timers)
  const tituloOriginal = useRef(null)
  const retaAvisada = useRef(null)
  const ouvintes = useRef(new Set())

  const definir = useCallback((newItem) => {
    timersRef.current = newItem
    setTimers(newItem)
  }, [])

  const itemDe = useCallback((id) => (id === REVIEW.id ? REVIEW : getTask(id)), [getTask])
  const minutosDe = useCallback((id) => itemDe(id)?.focusMinutes ?? DEFAULT_FOCUS, [itemDe])

  const contarFoco = useCallback(
    (id, instant, minutos) => {
      const foco = createFocus({ taskId: id, title: itemDe(id)?.title ?? '', instant, minutos })
      comTrava(() => {
        if (recordFocus(storage, foco)) incrementPomodoro(id)
      })
    },
    [storage, itemDe, incrementPomodoro],
  )

  const ouvirAvisos = useCallback((ouvinte) => {
    ouvintes.current.add(ouvinte)
    return () => ouvintes.current.delete(ouvinte)
  }, [])

  // O som pode sair em outra aba. Por isso, todas as abas ficam sabendo, e a que tem ruído o abaixa
  const anunciar = useCallback(() => ouvintes.current.forEach((ouvinte) => ouvinte()), [])

  const conferirRetaFinal = useCallback(
    (instant, notify) => {
      const { ativa } = timersRef.current
      if (ativa === null) return
      const state = timerDe(timersRef.current, ativa)
      if (retaAvisada.current === state.fimEm || !inLastStretch(state, instant)) return
      retaAvisada.current = state.fimEm
      if (!notify) return
      anunciar()
      avisos.play('stretch', state.fimEm)
    },
    [avisos, anunciar],
  )

  const conferir = useCallback(
    ({ notify }) => {
      const instant = Date.now()
      setNow(instant)
      conferirRetaFinal(instant, notify)
      const { timers: newItem, event } = advanceTimers(timersRef.current, instant)
      if (event === null) return
      definir(newItem)
      if (event.focusCompleted) contarFoco(event.id, event.fimEm, event.minutos)
      if (!notify) return
      anunciar()
      const { focosConcluidos } = timerDe(newItem, event.id)
      avisos.notify(noticeMessage(event.ended, event.next, minutosDe(event.id), focosConcluidos), event.fimEm)
    },
    [avisos, anunciar, conferirRetaFinal, definir, contarFoco, minutosDe],
  )

  const conferirRef = useRef(conferir)
  useEffect(() => {
    conferirRef.current = conferir
  }, [conferir])

  useEffect(() => {
    const abertas = tasks.filter((task) => !task.iscompleted).map((task) => task.id)
    const newItem = keepOnly(timersRef.current, [...abertas, REVIEW.id])
    if (newItem !== timersRef.current) definir(newItem)
  }, [tasks, definir])

  useEffect(() => {
    conferirRef.current({ notify: false })
  }, [])

  useEffect(() => {
    clearOldFocuses(storage, Date.now())
  }, [storage])

  const estadoAtivo = timers.ativa === null ? null : timerDe(timers, timers.ativa)
  const rodando = estadoAtivo?.rodando ?? false

  useEffect(() => {
    if (!rodando) return undefined
    const id = setInterval(() => conferirRef.current({ notify: true }), TICK_MS)
    return () => clearInterval(id)
  }, [rodando])

  useEffect(() => {
    saveTimers(storage, timers)
  }, [storage, timers])

  useOtherTab(storage, 'pomodoro', (value) => {
    const instant = Date.now()
    setNow(instant)
    definir(normalizeTimers(value, instant))
  })

  const titulo = rodando ? tabTitle(remaining(estadoAtivo, now), estadoAtivo.periodo) : null

  useEffect(() => {
    if (titulo !== null) {
      tituloOriginal.current ??= document.title
      document.title = titulo
    } else if (tituloOriginal.current !== null) {
      document.title = tituloOriginal.current
      tituloOriginal.current = null
    }
  }, [titulo])

  useEffect(
    () => () => {
      if (tituloOriginal.current !== null) document.title = tituloOriginal.current
    },
    [],
  )

  const value = useMemo(() => {
    const noInstante = (change) => {
      const instant = Date.now()
      setNow(instant)
      definir(change(timersRef.current, instant))
    }
    return {
      timers,
      ouvirAvisos,
      start: (id) => {
        avisos.prepareOnGesture()
        const state = timerDe(timersRef.current, id, minutosDe(id))
        if (notStarted(state)) {
          anunciar()
          avisos.play(state.periodo === 'foco' ? 'foco' : 'rest')
        }
        noInstante((current, instant) => startTimer(current, id, instant, minutosDe(id)))
      },
      pause: (id) => noInstante((current, instant) => changeTimer(current, id, (state) => pause(state, instant))),
      reset: (id) => definir(resetTimer(timersRef.current, id)),
      skip: (id) => {
        const { timers: newItem, focusCompleted, minutos } = skipTimer(timersRef.current, id, minutosDe(id))
        definir(newItem)
        if (focusCompleted) contarFoco(id, Date.now(), minutos)
      },
      guardar: (id) => keepTimer(timersRef.current, id, Date.now()),
      devolver: (id, kept) => definir(restoreTimer(timersRef.current, id, kept)),
      backToFocus: (id) => definir(changeTimer(timersRef.current, id, backToFocus)),
      encerrar: (id) => definir(changeTimer(resetTimer(timersRef.current, id), id, () => initialState())),
    }
  }, [timers, avisos, anunciar, ouvirAvisos, definir, contarFoco, minutosDe])

  return (
    <TimersContext.Provider value={value}>
      <RelogioContext.Provider value={now}>{children}</RelogioContext.Provider>
    </TimersContext.Provider>
  )
}
