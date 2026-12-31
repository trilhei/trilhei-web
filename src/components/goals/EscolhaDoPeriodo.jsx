import OpcoesEmLinha from '../OpcoesEmLinha'
import { fimDoPeriodo } from '../../metas/model'
import { dataCurta } from './rotulos'

const PERIODOS = [
  { value: 'semana', rotulo: 'Week' },
  { value: 'mes', rotulo: 'Month' },
  { value: 'ano', rotulo: 'Year' },
]
const NOMES = { semana: 'week', mes: 'month', ano: 'year' }

function opcoesDeFim(periodo, fim, today) {
  const opcoes = [
    [`This ${NOMES[periodo]}`, fimDoPeriodo(periodo, false, today)],
    [`Next ${NOMES[periodo]}`, fimDoPeriodo(periodo, true, today)],
  ].map(([nome, value]) => ({
    value,
    descricao: `${nome}, until ${dataCurta(value, today)}`,
    rotulo: (
      <span>
        {nome}
        <span className="block text-xs font-normal">until {dataCurta(value, today)}</span>
      </span>
    ),
  }))
  // O período que já passou continua à vista, para uma edição do nome não o trocar sem querer
  if (opcoes.some(({ value }) => value === fim)) return opcoes
  const anterior = `Until ${dataCurta(fim, today)}`
  return [{ value: fim, rotulo: anterior, descricao: anterior }, ...opcoes]
}

export default function EscolhaDoPeriodo({ periodo, fim, today, onChange }) {
  return (
    <fieldset className="min-w-0 space-y-2 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Period</legend>
      <OpcoesEmLinha
        nome="periodo"
        opcoes={PERIODOS}
        value={periodo}
        onChange={(novo) => onChange({ periodo: novo, fim: fimDoPeriodo(novo, false, today) })}
      />
      <OpcoesEmLinha
        nome="fim"
        opcoes={opcoesDeFim(periodo, fim, today)}
        value={fim}
        onChange={(novo) => onChange({ periodo, fim: novo })}
      />
    </fieldset>
  )
}
