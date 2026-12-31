import { STAGES, situacao } from './revisao'

const ATE_APRENDENDO = 3
const ATE_FIRMANDO = 15

function etapaDe(record) {
  if (record === undefined) return 'newItems'
  const dias = STAGES[record.passo]
  if (dias <= ATE_APRENDENDO) return 'aprendendo'
  return dias <= ATE_FIRMANDO ? 'firmando' : 'dominados'
}

const sumOf = (records, campo) => records.reduce((total, record) => total + record[campo], 0)

function resumir(nome, cartoes, revisoes, today) {
  const records = cartoes.map(({ id }) => revisoes[id])
  const respondidos = records.filter(Boolean)
  const vezes = sumOf(respondidos, 'vezes')
  const futuras = respondidos.map(({ proxima }) => proxima).filter((day) => day > today)
  const etapas = { newItems: 0, aprendendo: 0, firmando: 0, dominados: 0 }
  for (const record of records) etapas[etapaDe(record)]++
  return {
    nome,
    paraHoje: respondidos.filter((record) => situacao(record, today) === 'vencido').length,
    proxima: futuras.toSorted()[0] ?? null,
    acerto: vezes === 0 ? null : (vezes - sumOf(respondidos, 'erros')) / vezes,
    ...etapas,
  }
}

// `chave` é "tema" ou "assunto". O primeiro da lista com cartões para hoje é a sugestão do que rever
export function progressoPor(key, cartoes, revisoes, today) {
  const nomes = [...new Set(cartoes.map((cartao) => cartao[key]))]
  return nomes
    .map((nome) =>
      resumir(
        nome,
        cartoes.filter((cartao) => cartao[key] === nome),
        revisoes,
        today,
      ),
    )
    .sort((a, b) => b.paraHoje - a.paraHoje || (a.paraHoje > 0 ? a.acerto - b.acerto : 0))
}
