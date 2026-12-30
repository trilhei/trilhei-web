import { useState } from 'react'
import Button from '../Button'
import Input from '../Input'
import { FOLHA } from '../folha'
import { readList } from '../../goals/stepList'
import { GOAL_LIMITS, SUGGESTED_PACE, fimDoPeriodo, normalizePace } from '../../goals/model'
import CampoDeEtapas from './CampoDeEtapas'
import EscolhaDoPeriodo from './EscolhaDoPeriodo'
import EscolhaDoRitmo from './EscolhaDoRitmo'

const SEM_RITMO = { ...SUGGESTED_PACE, porDia: 0 }

const mesmoRitmo = (a, b) => JSON.stringify(a) === JSON.stringify(b)

export default function FormularioDaMeta({ goal = null, today, onSalvar, onCancelar }) {
  const [nome, setNome] = useState(goal?.nome ?? '')
  const [{ periodo, end }, setPeriodo] = useState({
    periodo: goal?.periodo ?? 'mes',
    end: goal?.fimDoPeriodo ?? fimDoPeriodo('mes', false, today),
  })
  const [ritmo, setRitmo] = useState(goal === null ? SUGGESTED_PACE : (goal.ritmo ?? SEM_RITMO))
  const [texto, setTexto] = useState('')
  const [error, setErro] = useState('')
  const list = readList(texto)

  function salvar(event) {
    event.preventDefault()
    if (nome.trim() === '') {
      setErro('Enter a goal name.')
      return
    }
    if (list.erros.length > 0) return
    const next = end === fimDoPeriodo(periodo, true, today)
    const escolhido = normalizePace(ritmo)
    if (goal === null) {
      onSalvar({ nome, periodo, next, modulos: list.modulos, ritmo: list.etapas > 0 ? escolhido : null })
      return
    }
    const mudouPeriodo = periodo !== goal.periodo || end !== goal.fimDoPeriodo
    onSalvar({
      nome,
      periodo: mudouPeriodo ? { periodo, next } : undefined,
      ritmo: mesmoRitmo(escolhido, goal.ritmo) ? undefined : escolhido,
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

      {goal === null && <CampoDeEtapas label="Steps" value={texto} list={list} onChange={setTexto} />}
      {(goal !== null || list.etapas > 0) && <EscolhaDoRitmo {...ritmo} onChange={setRitmo} />}

      <div className="flex justify-end gap-2">
        <Button onClick={onCancelar}>Cancel</Button>
        <Button type="submit" variante="principal">
          Save
        </Button>
      </div>
    </form>
  )
}
