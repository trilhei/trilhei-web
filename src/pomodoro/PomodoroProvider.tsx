import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createFocus } from '../focuses/focuses'
import { REVIEW } from '../focuses/reviewFocus'
import { clearOldFocuses, recordFocus } from '../focuses/storage'
import { useOtherTab } from '../hooks/useOtherTab'
import { useLanguage } from '../language/languageContext'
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
  const { t } = useLanguage()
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
    (id: string, instant: number, minutes: FocusMinutes) => {
      const focus = createFocus({ taskId: id, title: itemOf(id)?.title ?? '', instant, minutes })
      withLock(() => {
        if (recordFocus(storage, focus)) incrementPomodoro(id)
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

  // O som pode sair de outra aba. Por isso todas são avisadas, e a que toca o ruído abaixa o volume
  const announce = useCallback(() => listeners.current.forEach((listener) => listener()), [])

  const checkLastStretch = useCallback(
    (instant: number, notify: boolean) => {
      const { active } = timersRef.current
      if (active === null) return
      const state = timerOf(timersRef.current, active)
      if (stretchNotified.current === state.endsAt || !inLastStretch(state, instant)) return
      stretchNotified.current = state.endsAt
      if (!notify) return
      announce()
      notices.play('stretch', state.endsAt)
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
      if (event.focusCompleted) countFocus(event.id, event.endsAt, event.minutes)
      if (!notify) return
      announce()
      const { completedFocuses } = timerOf(newItem, event.id)
      const message = noticeMessage(event.ended, event.next, minutesOf(event.id), completedFocuses, t)
      notices.notify(message, event.endsAt)
    },
    [notices, announce, checkLastStretch, applyTimers, countFocus, minutesOf, t],
  )

  const checkRef = useRef(check)
  useEffect(() => {
    checkRef.current = check
  }, [check])

  useEffect(() => {
    const openItems = tasks.filter((task) => !task.completed).map((task) => task.id)
    const newItem = keepOnly(timersRef.current, [...openItems, REVIEW.id])
    if (newItem !== timersRef.current) applyTimers(newItem)
  }, [tasks, applyTimers])

  useEffect(() => {
    checkRef.current({ notify: false })
  }, [])

  useEffect(() => {
    clearOldFocuses(storage, Date.now())
  }, [storage])

  const activeState = timers.active === null ? null : timerOf(timers, timers.active)
  const running = activeState?.running ?? false

  useEffect(() => {
    if (!running) return undefined
    const id = setInterval(() => checkRef.current({ notify: true }), TICK_MS)
    return () => clearInterval(id)
  }, [running])

  useEffect(() => {
    saveTimers(storage, timers)
  }, [storage, timers])

  useOtherTab(storage, 'pomodoro', (value) => {
    const instant = Date.now()
    setNow(instant)
    applyTimers(normalizeTimers(value, instant))
  })

  const title = activeState?.running ? tabTitle(remaining(activeState, now), activeState.period, t) : null

  useEffect(() => {
    if (title !== null) {
      originalTitle.current ??= document.title
      document.title = title
    } else if (originalTitle.current !== null) {
      document.title = originalTitle.current
      originalTitle.current = null
    }
  }, [title])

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
          notices.play(state.period === 'focus' ? 'focus' : 'rest')
        }
        atInstant((current, instant) => startTimer(current, id, instant, minutesOf(id)))
      },
      pause: (id) => atInstant((current, instant) => changeTimer(current, id, (state) => pause(state, instant))),
      reset: (id) => applyTimers(resetTimer(timersRef.current, id)),
      skip: (id) => {
        const { timers: newItem, focusCompleted, minutes } = skipTimer(timersRef.current, id, minutesOf(id))
        applyTimers(newItem)
        if (focusCompleted) countFocus(id, Date.now(), minutes)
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
