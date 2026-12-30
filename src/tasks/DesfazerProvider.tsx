import { useEffect, useState } from 'react'
import PerguntaDeRevisao from '../components/PerguntaDeRevisao'
import { yearIfDifferent, localDay, monthAndDay, addDays } from '../lib/dates'
import { useTimers } from '../pomodoro/usePomodoro'
import { DesfazerContext } from './desfazerContexto'
import { inSection } from './planning'
import { reviewOptions } from './review'
import { useTasks } from './TasksContext'
import type { ReactNode } from 'react'
import type { ReviewInterval } from '../cards/schedule'
import type { DaySection, Neighbors } from './planning'

const TEMPO_PARA_DESFAZER_MS = 8_000

function quandoSera(dias: number) {
  if (dias === 1) return 'tomorrow'
  const today = localDay(Date.now())
  const day = addDays(today, dias)
  return `${monthAndDay(day)}${yearIfDifferent(day, today)}`
}

export function DesfazerProvider({ children }: { children: ReactNode }) {
  const {
    tasks,
    getTask,
    removeTask,
    restoreTask,
    planTask,
    unplanTask,
    addReview,
    estudoConcluido,
    fecharEstudoConcluido,
  } = useTasks()
  const { keep, restore } = useTimers()
  const [aviso, setAviso] = useState<{ texto: string; desfazer: () => void } | null>(null)

  useEffect(() => {
    if (aviso === null) return undefined
    const id = setTimeout(() => setAviso(null), TEMPO_PARA_DESFAZER_MS)
    return () => clearTimeout(id)
  }, [aviso])

  const oferecerDesfazer = (texto: string, desfazer: () => void) => setAviso({ texto, desfazer })

  function excluir(id: string) {
    const index = tasks.findIndex((task) => task.id === id)
    const task = tasks[index]
    if (task === undefined) return
    const timer = keep(id)
    oferecerDesfazer('Task deleted', () => {
      restoreTask(task, index)
      restore(id, timer)
    })
    removeTask(id)
  }

  function plan(id: string, section: DaySection, vizinhos?: Neighbors) {
    const index = tasks.findIndex((task) => task.id === id)
    const task = tasks[index]
    if (task === undefined) return
    const adiada = inSection(task, section, localDay(Date.now())).dueDate !== task.dueDate
    if (adiada) oferecerDesfazer('Moved to tomorrow', () => unplanTask(task, index))
    planTask(id, section, vizinhos)
  }

  const estudada = estudoConcluido === null ? undefined : getTask(estudoConcluido)
  const revisoes = estudada?.iscompleted ? reviewOptions(estudada) : []

  function revisar(dias: ReviewInterval) {
    if (estudada === undefined) return
    const id = addReview(estudada.id, dias)
    fecharEstudoConcluido()
    oferecerDesfazer(`Review set for ${quandoSera(dias)}`, () => removeTask(id))
  }

  function desfazer() {
    aviso?.desfazer()
    setAviso(null)
  }

  return (
    <DesfazerContext.Provider value={{ excluir, plan, oferecerDesfazer }}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-3 top-3 z-30 flex flex-col items-center gap-2">
        {aviso && (
          <div className="pointer-events-auto flex items-center gap-4 rounded-2xl bg-painel py-2 pl-4 pr-2 text-sm text-painel-texto shadow-xl">
            <span>{aviso.texto}</span>
            <button
              type="button"
              onClick={desfazer}
              className="min-h-10 rounded-xl bg-painel-texto px-4 font-semibold text-painel transition-colors hover:bg-painel-fraco focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto"
            >
              Undo
            </button>
          </div>
        )}
        {estudada !== undefined && revisoes.length > 0 && (
          <PerguntaDeRevisao
            key={estudada.id}
            options={revisoes}
            onEscolher={revisar}
            onFechar={fecharEstudoConcluido}
          />
        )}
      </div>
    </DesfazerContext.Provider>
  )
}
