import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { PencilIcon, TrashIcon } from 'lucide-react'
import Button from '../components/Button'
import PageHeader from '../components/PageHeader'
import { FOLHA } from '../components/folha'
import EdicaoDasEtapas from '../components/goals/EdicaoDasEtapas'
import FormularioDaMeta from '../components/goals/FormularioDaMeta'
import ModulosDaMeta from '../components/goals/ModulosDaMeta'
import { contar, dataCurta, previsao, progresso } from '../components/goals/rotulos'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { useMetas } from '../metas/metasContexto'
import { countDone, stepsOf } from '../goals/model'
import { nextStep, paceSummary, paceText } from '../goals/pace'
import { useAcoesComDesfazer } from '../tasks/desfazerContexto'
import { useTasks } from '../tasks/TasksContext'

function Resumo({ goal, today }) {
  const { tasks } = useTasks()
  const { pause, complete, reopen, trazerMaisUma } = useMetas()
  const etapas = stepsOf(goal)
  const doneItems = countDone(etapas)
  const resumo = paceSummary(goal, today)
  const concluida = goal.concluidaEm !== null
  const tudoFeito = doneItems === etapas.length

  return (
    <div className={`${FOLHA} space-y-4 p-4 sm:p-5`}>
      {etapas.length > 0 && (
        <div className="space-y-2">
          <p className="font-semibold">{progresso(etapas)}</p>
          <div
            role="progressbar"
            aria-label="Goal progress"
            aria-valuemin={0}
            aria-valuenow={doneItems}
            aria-valuemax={etapas.length}
            className="h-1.5 overflow-hidden rounded-full bg-apagado"
          >
            <div
              className="h-full rounded-full bg-folha motion-safe:transition-all"
              style={{ width: `${(doneItems / etapas.length) * 100}%` }}
            />
          </div>
        </div>
      )}
      <div className="text-sm text-tinta-fraca">
        {etapas.length > 0 && !concluida && <p>{paceText(goal.ritmo)}</p>}
        <p>{previsao(goal, today) + (resumo ? `, ${contar(resumo.inWeek, 'step')} this week` : '')}</p>
        {!concluida && goal.fimDoPeriodo < today && (
          <p className="mt-2 text-tinta">
            This goal ended on {dataCurta(goal.fimDoPeriodo, today)}. Edit it to choose a new period, complete it, or
            delete it.
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {concluida && <Button onClick={() => reopen(goal.id)}>Reopen goal</Button>}
        {!concluida && tudoFeito && (
          <Button variante="principal" onClick={() => complete(goal.id)}>
            Complete goal
          </Button>
        )}
        {!concluida && !tudoFeito && (
          <>
            <Button disabled={nextStep(goal, tasks, today) === undefined} onClick={() => trazerMaisUma(goal)}>
              One more step
            </Button>
            {goal.ritmo !== null && (
              <Button onClick={() => pause(goal.id, !goal.pausada)}>{goal.pausada ? 'Resume' : 'Pause'}</Button>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function Detalhes({ goal }) {
  const { metas, editar, excluir, devolver } = useMetas()
  const { oferecerDesfazer } = useAcoesComDesfazer()
  const navigate = useNavigate()
  const today = localDay(useNow())
  const [editando, setEditando] = useState(false)
  const [editandoEtapas, setEditandoEtapas] = useState(false)
  const semEtapas = stepsOf(goal).length === 0

  function apagar() {
    const index = metas.indexOf(goal)
    oferecerDesfazer('Goal deleted', () => devolver(goal, index))
    navigate('/goals')
    excluir(goal.id)
  }

  return (
    <>
      <PageHeader
        voltarPara="/goals"
        action={
          !editando && (
            <Button
              variante="discreto"
              className="-mr-2 px-0 hover:bg-apagado"
              aria-label="Edit goal"
              title="Edit goal"
              onClick={() => setEditando(true)}
            >
              <PencilIcon className="h-5 w-5" aria-hidden="true" />
            </Button>
          )
        }
      >
        {goal.nome}
      </PageHeader>

      {editando ? (
        <FormularioDaMeta
          goal={goal}
          today={today}
          onSalvar={(dados) => {
            editar(goal.id, dados)
            setEditando(false)
          }}
          onCancelar={() => setEditando(false)}
        />
      ) : (
        <Resumo goal={goal} today={today} />
      )}

      {editandoEtapas ? <EdicaoDasEtapas goal={goal} /> : <ModulosDaMeta goal={goal} today={today} />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variante="discreto" className="-ml-3" onClick={() => setEditandoEtapas(!editandoEtapas)}>
          {editandoEtapas ? 'Finish editing' : semEtapas ? 'Break into steps' : 'Edit steps'}
        </Button>
        <Button variante="perigo" className="-mr-3" onClick={apagar}>
          <TrashIcon className="h-5 w-5" aria-hidden="true" />
          Delete goal
        </Button>
      </div>
    </>
  )
}

export default function GoalPage() {
  const { id } = useParams()
  const { metas } = useMetas()
  const navigate = useNavigate()
  const goal = metas.find((other) => other.id === id)

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        {goal ? (
          <Detalhes key={goal.id} goal={goal} />
        ) : (
          <>
            <PageHeader voltarPara="/goals">Goal not found</PageHeader>
            <Button variante="principal" className="w-full" onClick={() => navigate('/goals')}>
              Back to goals
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
