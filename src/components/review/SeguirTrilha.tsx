import { useEffect, useRef, useState } from 'react'
import Button from '../Button'
import { FOLHA } from '../folha'
import EscolhaDoPeriodo from '../goals/EscolhaDoPeriodo'
import EscolhaDoRitmo from '../goals/EscolhaDoRitmo'
import { conceptStatus } from '../../cards/paths'
import { SUGGESTED_PACE, fimDoPeriodo, normalizePace } from '../../goals/model'
import { NOMES_DAS_SITUACOES } from './rotulos'
import type { Card } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { GoalDraft } from '../../goals/model'
import type { Path } from '../../cards/paths'
import type { GoalPeriod } from '../../goals/model'
import type { SyntheticEvent } from 'react'

type Props = {
  path: Path
  cartoes: Card[]
  revisoes: CardReviews
  today: string
  onSalvar: (goal: GoalDraft) => void
  onCancelar: () => void
}

export default function SeguirTrilha({ path, cartoes, revisoes, today, onSalvar, onCancelar }: Props) {
  const conceitos = path.conceitos.map((concept) => ({
    ...concept,
    status: conceptStatus(concept, cartoes, revisoes),
  }))
  const [{ periodo, end }, setPeriodo] = useState<{ periodo: GoalPeriod; end: string }>({
    periodo: 'mes',
    end: fimDoPeriodo('mes', false, today),
  })
  const [ritmo, setRitmo] = useState(SUGGESTED_PACE)
  const [marcados, setMarcados] = useState(() =>
    conceitos.filter(({ status }) => status !== 'firme').map(({ id }) => id),
  )
  const [error, setErro] = useState('')
  const formulario = useRef<HTMLFormElement>(null)

  // O botão que abriu o formulário sai da tela, e sem isto o teclado voltaria ao começo da página
  useEffect(() => formulario.current?.focus(), [])

  function alternar(id: string) {
    setMarcados(marcados.includes(id) ? marcados.filter((other) => other !== id) : [...marcados, id])
    setErro('')
  }

  function salvar(event: SyntheticEvent) {
    event.preventDefault()
    const chosenItems = conceitos.filter(({ id }) => marcados.includes(id))
    if (chosenItems.length === 0) {
      setErro('Choose at least one topic.')
      return
    }
    onSalvar({
      nome: path.nome,
      trilhaId: path.id,
      periodo,
      next: end === fimDoPeriodo(periodo, true, today),
      ritmo: normalizePace(ritmo),
      modulos: [{ nome: '', etapas: chosenItems.map(({ id, tema }) => ({ titulo: tema, conceitoId: id })) }],
    })
  }

  return (
    <form
      ref={formulario}
      tabIndex={-1}
      aria-label="Follow this path"
      onSubmit={salvar}
      className={`${FOLHA} space-y-4 p-4 outline-none sm:p-5`}
    >
      <EscolhaDoPeriodo periodo={periodo} end={end} today={today} onChange={setPeriodo} />

      <fieldset className="min-w-0">
        <legend className="mb-1 text-sm font-medium text-tinta-fraca">Topics</legend>
        {conceitos.map(({ id, tema, status }) => (
          <label key={id} className="flex min-h-11 cursor-pointer items-center gap-3 py-1">
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-folha"
              checked={marcados.includes(id)}
              onChange={() => alternar(id)}
            />
            <span lang="pt-BR" className="min-w-0 flex-1 break-words">
              {tema}
            </span>
            {status !== 'new' && (
              <span className="shrink-0 text-sm text-tinta-fraca">{NOMES_DAS_SITUACOES[status]}</span>
            )}
          </label>
        ))}
        {error && (
          <p role="alert" className="mt-1 text-sm text-tomate-escuro">
            {error}
          </p>
        )}
      </fieldset>

      <EscolhaDoRitmo {...ritmo} onChange={setRitmo} />

      <div className="flex justify-end gap-2">
        <Button onClick={onCancelar}>Cancel</Button>
        <Button type="submit" variante="principal">
          Save
        </Button>
      </div>
    </form>
  )
}
