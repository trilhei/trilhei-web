import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createFocus } from '../focuses/focuses'
import { REVIEW } from '../focuses/reviewFocus'
import { clearOldFocuses, recordFocus } from '../focuses/storage'
import { useOtherTab } from '../hooks/useOtherTab'
import { useTasks } from '../tasks/TasksContext'
import { createAlerts } from './alerts'
import { noticeMessage, tabTitle } from './notices'
import { ClockContext, TimersContext } from './contexts'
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
  timerOf,
} from './timers'
import type { ProviderProps } from '../tasks/TasksContext'
import type { Alerts } from './alerts'
import type { TimersValue } from './contexts'
import type { FocusMinutes } from './pomodoro'
import type { Timers } from './timers'

const TICK_MS = 250

let browserAlerts: Alerts | null = null
const defaultAlerts = () => (browserAlerts ??= createAlerts(window))

function withLock(task: () => void) {
  if (navigator.locks === undefined) task()
  else navigator.locks.request('pomodoro-focuses', task).catch(task)
}

type Props = ProviderProps & { alerts?: Alerts | undefined }

export function PomodoroProvider({ storage = window.localStorage, alerts, children }: Props) {
  const notices = alerts ?? defaultAlerts()
  const { tasks, getTask, incrementPomodoro } = useTasks()
  const [timers, setTimers] = useState(() => loadTimers(storage, Date.now()))
  const [now, setNow] = useState(() => Date.now())
  const timersRef = useRef(timers)
  const originalTitle = useRef<string | null>(null)
  const stretchNotified = useRef<number | null>(null)
  const listeners = useRef(new Set<() => void>())

  const applyTimers = useCallback((newItem: Timers) => {
    timersRef.current = newItem
    setTimers(newItem)
  }, [])

  const itemOf = useCallback((id: string) => (id === REVIEW.id ? REVIEW : getTask(id)), [getTask])
  const minutesOf = useCallback((id: string) => itemOf(id)?.focusMinutes ?? DEFAULT_FOCUS, [itemOf])

  const countFocus = useCallback(
    (id: string, instant: number, minutos: FocusMinutes) => {
      const foco = createFocus({ taskId: id, title: itemOf(id)?.title ?? '', instant, minutos })
      withLock(() => {
        if (recordFocus(storage, foco)) incrementPomodoro(id)
      })
    },
    [storage, itemOf, incrementPomodoro],
  )

  const listenToNotices = useCallback((listener: () => void) => {
    listeners.current.add(listener)
    return () => {
      listeners.current.delete(listener)
    }
  }, [])

  // The sound may come from another tab. So every tab is told, and the one playing noise lowers it
  const announce = useCallback(() => listeners.current.forEach((listener) => listener()), [])

  const checkLastStretch = useCallback(
    (instant: number, notify: boolean) => {
      const { ativa } = timersRef.current
      if (ativa === null) return
      const state = timerOf(timersRef.current, ativa)
      if (stretchNotified.current === state.fimEm || !inLastStretch(state, instant)) return
      stretchNotified.current = state.fimEm
      if (!notify) return
      announce()
      notices.play('stretch', state.fimEm)
    },
    [notices, announce],
  )

  const check = useCallback(
    ({ notify }: { notify: boolean }) => {
      const instant = Date.now()
      setNow(instant)
      checkLastStretch(instant, notify)
      const { timers: newItem, event } = advanceTimers(timersRef.current, instant)
      if (event === null) return
      applyTimers(newItem)
      if (event.focusCompleted) countFocus(event.id, event.fimEm, event.minutos)
      if (!notify) return
      announce()
      const { focosConcluidos } = timerOf(newItem, event.id)
      notices.notify(noticeMessage(event.ended, event.next, minutesOf(event.id), focosConcluidos), event.fimEm)
    },
    [notices, announce, checkLastStretch, applyTimers, countFocus, minutesOf],
  )

  const checkRef = useRef(check)
  useEffect(() => {
    checkRef.current = check
  }, [check])

  useEffect(() => {
    const openItems = tasks.filter((task) => !task.iscompleted).map((task) => task.id)
    const newItem = keepOnly(timersRef.current, [...openItems, REVIEW.id])
    if (newItem !== timersRef.current) applyTimers(newItem)
  }, [tasks, applyTimers])

  useEffect(() => {
    checkRef.current({ notify: false })
  }, [])

  useEffect(() => {
    clearOldFocuses(storage, Date.now())
  }, [storage])

  const activeState = timers.ativa === null ? null : timerOf(timers, timers.ativa)
  const rodando = activeState?.rodando ?? false

  useEffect(() => {
    if (!rodando) return undefined
    const id = setInterval(() => checkRef.current({ notify: true }), TICK_MS)
    return () => clearInterval(id)
  }, [rodando])

  useEffect(() => {
    saveTimers(storage, timers)
  }, [storage, timers])

  useOtherTab(storage, 'pomodoro', (value) => {
    const instant = Date.now()
    setNow(instant)
    applyTimers(normalizeTimers(value, instant))
  })

  const titulo = activeState?.rodando ? tabTitle(remaining(activeState, now), activeState.periodo) : null

  useEffect(() => {
    if (titulo !== null) {
      originalTitle.current ??= document.title
      document.title = titulo
    } else if (originalTitle.current !== null) {
      document.title = originalTitle.current
      originalTitle.current = null
    }
  }, [titulo])

  useEffect(
    () => () => {
      if (originalTitle.current !== null) document.title = originalTitle.current
    },
    [],
  )

  const value = useMemo<TimersValue>(() => {
    const atInstant = (change: (current: Timers, instant: number) => Timers) => {
      const instant = Date.now()
      setNow(instant)
      applyTimers(change(timersRef.current, instant))
    }
    return {
      timers,
      listenToNotices,
      start: (id) => {
        notices.prepareOnGesture()
        const state = timerOf(timersRef.current, id, minutesOf(id))
        if (notStarted(state)) {
          announce()
          notices.play(state.periodo === 'foco' ? 'foco' : 'rest')
        }
        atInstant((current, instant) => startTimer(current, id, instant, minutesOf(id)))
      },
      pause: (id) => atInstant((current, instant) => changeTimer(current, id, (state) => pause(state, instant))),
      reset: (id) => applyTimers(resetTimer(timersRef.current, id)),
      skip: (id) => {
        const { timers: newItem, focusCompleted, minutos } = skipTimer(timersRef.current, id, minutesOf(id))
        applyTimers(newItem)
        if (focusCompleted) countFocus(id, Date.now(), minutos)
      },
      keep: (id) => keepTimer(timersRef.current, id, Date.now()),
      restore: (id, kept) => applyTimers(restoreTimer(timersRef.current, id, kept)),
      backToFocus: (id) => applyTimers(changeTimer(timersRef.current, id, backToFocus)),
      endSession: (id) => applyTimers(changeTimer(resetTimer(timersRef.current, id), id, () => initialState())),
    }
  }, [timers, notices, announce, listenToNotices, applyTimers, countFocus, minutesOf])

  return (
    <TimersContext.Provider value={value}>
      <ClockContext.Provider value={now}>{children}</ClockContext.Provider>
    </TimersContext.Provider>
  )
}
