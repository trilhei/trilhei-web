import { useState } from 'react'
import Button from '../Button'
import Input from '../Input'
import { FOLHA } from '../folha'
import { readList } from '../../goals/stepList'
import { GOAL_LIMITS, SUGGESTED_PACE, fimDoPeriodo, normalizePace } from '../../goals/model'
import CampoDeEtapas from './CampoDeEtapas'
import EscolhaDoPeriodo from './EscolhaDoPeriodo'
import EscolhaDoRitmo from './EscolhaDoRitmo'
import type { GoalChanges } from '../../goals/goalsContext'
import type { Goal } from '../../goals/model'
import type { GoalDraft, GoalPeriod, Pace } from '../../goals/model'
import type { SyntheticEvent } from 'react'

const SEM_RITMO = { ...SUGGESTED_PACE, porDia: 0 }

const mesmoRitmo = (a: Pace | null, b: Pace | null) => JSON.stringify(a) === JSON.stringify(b)

// Without a goal, the form creates one. With it, the form says what changed
type Props = { today: string; onCancelar: () => void } & (
  { goal?: undefined; onSalvar: (goal: GoalDraft) => void } | { goal: Goal; onSalvar: (changes: GoalChanges) => void }
)

export default function FormularioDaMeta({ today, onCancelar, ...mode }: Props) {
  const { goal } = mode
  const [nome, setNome] = useState(goal?.nome ?? '')
  const [{ periodo, end }, setPeriodo] = useState<{ periodo: GoalPeriod; end: string }>({
    periodo: goal?.periodo ?? 'mes',
    end: goal?.fimDoPeriodo ?? fimDoPeriodo('mes', false, today),
  })
  const [ritmo, setRitmo] = useState(goal === undefined ? SUGGESTED_PACE : (goal.ritmo ?? SEM_RITMO))
  const [texto, setTexto] = useState('')
  const [error, setErro] = useState('')
  const list = readList(texto)

  function salvar(event: SyntheticEvent) {
    event.preventDefault()
    if (nome.trim() === '') {
      setErro('Enter a goal name.')
      return
    }
    if (list.erros.length > 0) return
    const next = end === fimDoPeriodo(periodo, true, today)
    const escolhido = normalizePace(ritmo)
    if (mode.goal === undefined) {
      mode.onSalvar({ nome, periodo, next, modulos: list.modulos, ritmo: list.etapas > 0 ? escolhido : null })
      return
    }
    const mudouPeriodo = periodo !== mode.goal.periodo || end !== mode.goal.fimDoPeriodo
    mode.onSalvar({
      nome,
      periodo: mudouPeriodo ? { periodo, next } : undefined,
      ritmo: mesmoRitmo(escolhido, mode.goal.ritmo) ? undefined : escolhido,
    })
  }

  return (
    <form onSubmit={salvar} className={`${FOLHA} space-y-4 p-4 sm:p-5`}>
      <div>
        <label className="block text-sm font-medium text-tinta-fraca">
          Name
          <Input
            type="text"
            autoFocus
            maxLength={GOAL_LIMITS.nome}
            className="mt-1 text-base font-normal"
            value={nome}
            onChange={(event) => {
              setNome(event.target.value)
              if (error) setErro('')
            }}
          />
        </label>
        {error && (
          <p role="alert" className="mt-1 text-sm text-tomate-escuro">
            {error}
          </p>
        )}
      </div>

      <EscolhaDoPeriodo periodo={periodo} end={end} today={today} onChange={setPeriodo} />

      {goal === undefined && <CampoDeEtapas label="Steps" value={texto} list={list} onChange={setTexto} />}
      {(goal !== undefined || list.etapas > 0) && <EscolhaDoRitmo {...ritmo} onChange={setRitmo} />}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancelar}>Cancel</Button>
        <Button type="submit" variante="principal">
          Save
        </Button>
      </div>
    </form>
  )
}
