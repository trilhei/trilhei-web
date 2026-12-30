import { etapasDe, fimDaSemana, addDays } from './model'
import { prever } from './ritmo'

export function montarMes(metas, mes, today) {
  const porDia = new Map()
  const anotar = (day, tipo, item) => {
    if (!porDia.has(day)) porDia.set(day, { feitas: [], previstas: [] })
    porDia.get(day)[tipo].push(item)
  }

  for (const meta of metas) {
    const plannedDays = prever(meta, today)
    for (const { id, titulo, feitaEm } of etapasDe(meta)) {
      const item = { id, titulo, meta: meta.nome }
      if (feitaEm !== null) anotar(feitaEm, 'feitas', item)
      else if (plannedDays.has(id)) anotar(plannedDays.get(id), 'previstas', item)
    }
  }

  const semanas = []
  let day = addDays(fimDaSemana(`${mes}-01`), -6)
  do {
    semanas.push(
      Array.from({ length: 7 }, (_, indice) => {
        const atual = addDays(day, indice)
        return { day: atual, doMes: atual.startsWith(mes), ...(porDia.get(atual) ?? { feitas: [], previstas: [] }) }
      }),
    )
    day = addDays(day, 7)
  } while (day.startsWith(mes))
  return semanas
}
