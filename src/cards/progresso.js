import { PASSOS, situacao } from './revisao'

const ATE_APRENDENDO = 3
const ATE_FIRMANDO = 15

function etapaDe(registro) {
  if (registro === undefined) return 'novos'
  const dias = PASSOS[registro.passo]
  if (dias <= ATE_APRENDENDO) return 'aprendendo'
  return dias <= ATE_FIRMANDO ? 'firmando' : 'dominados'
}

const somar = (records, campo) => records.reduce((total, registro) => total + registro[campo], 0)

function resumir(nome, cartoes, revisoes, today) {
  const records = cartoes.map(({ id }) => revisoes[id])
  const respondidos = records.filter(Boolean)
  const vezes = somar(respondidos, 'vezes')
  const futuras = respondidos.map(({ proxima }) => proxima).filter((day) => day > today)
  const etapas = { novos: 0, aprendendo: 0, firmando: 0, dominados: 0 }
  for (const registro of records) etapas[etapaDe(registro)]++
  return {
    nome,
    paraHoje: respondidos.filter((registro) => situacao(registro, today) === 'vencido').length,
    proxima: futuras.toSorted()[0] ?? null,
    acerto: vezes === 0 ? null : (vezes - somar(respondidos, 'erros')) / vezes,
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
