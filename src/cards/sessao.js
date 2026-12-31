import { situacao } from './revisao'

const MINIMO_PARA_EQUILIBRAR = 10

// Ler quatro alternativas, ou lembrar sem opções, leva mais tempo que julgar uma frase
export const segundosPorCartao = (formato) => (formato === 'verdadeiro-falso' ? 15 : 30)

const inteiroAte = (limit, sorteio) => Math.floor(sorteio() * limit)

function embaralhar(list, sorteio) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = inteiroAte(i + 1, sorteio)
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export const nivelDe = (cartao, niveis) => niveis[cartao.id] ?? cartao.nivel

export function filtrar(cartoes, { assunto, tema, nivel, escondidos, niveis }) {
  return cartoes.filter(
    (cartao) =>
      !escondidos.includes(cartao.assunto) &&
      (assunto === null || cartao.assunto === assunto) &&
      (tema === null || cartao.tema === tema) &&
      (nivel === null || nivelDe(cartao, niveis) === nivel),
  )
}

const temAfirmacao = (certa) => (alternativa) => alternativa.certa === certa && alternativa.afirmacao !== ''

// Verdadeiro ou falso pede uma frase escrita para ele. Uma alternativa solta não é uma afirmação
export function serveEm(formato, { tipo, alternativas }) {
  if (formato === 'flashcards') return true
  if (formato === 'verdadeiro-falso') return [true, false].every((certa) => alternativas.some(temAfirmacao(certa)))
  return tipo === 'alternativas'
}

export function cartoesDoDia(cartoes, { revisoes, escondidos, today }) {
  return cartoes.filter(
    ({ id, assunto }) => !escondidos.includes(assunto) && situacao(revisoes[id], today) === 'vencido',
  )
}

// Diz, para cada posição da sessão, se a afirmação mostrada será a verdadeira
function sortearVerdadeiras(total, sorteio) {
  if (total < MINIMO_PARA_EQUILIBRAR) return Array.from({ length: total }, () => sorteio() < 0.5)
  const minimo = Math.ceil(total * 0.4)
  const maximo = Math.floor(total * 0.6)
  const quantas = minimo + inteiroAte(maximo - minimo + 1, sorteio)
  return embaralhar(
    Array.from({ length: total }, (_, i) => i < quantas),
    sorteio,
  )
}

function afirmacaoMostrada({ alternativas }, verdadeira, sorteio) {
  const serve = temAfirmacao(verdadeira)
  const indices = alternativas.map((_, i) => i).filter((i) => serve(alternativas[i]))
  return indices[inteiroAte(indices.length, sorteio)]
}

export function montarSessao({ cartoes, revisoes, formato, quantidade, today, sorteio, prioridade = () => 0 }) {
  const usaveis = cartoes.filter((cartao) => serveEm(formato, cartao))
  const group = (nome) =>
    embaralhar(
      usaveis.filter(({ id }) => situacao(revisoes[id], today) === nome),
      sorteio,
    )
  // A ordenação mantém o sorteio entre cartões de mesma prioridade. Os vencidos não esperam por nível
  const porPrioridade = (list) => list.toSorted((a, b) => prioridade(a) - prioridade(b))
  const ordenados = [...group('vencido'), ...porPrioridade(group('new')), ...porPrioridade(group('treino'))]
  const chosenItems = quantidade === 0 ? ordenados : ordenados.slice(0, quantidade)
  const verdadeiras = formato === 'verdadeiro-falso' ? sortearVerdadeiras(chosenItems.length, sorteio) : []

  return {
    deFora: cartoes.length - usaveis.length,
    items: chosenItems.map((cartao, i) => ({
      cartao,
      treino: situacao(revisoes[cartao.id], today) === 'treino',
      ordem: embaralhar(
        cartao.alternativas.map((_, index) => index),
        sorteio,
      ),
      mostrada: formato === 'verdadeiro-falso' ? afirmacaoMostrada(cartao, verdadeiras[i], sorteio) : null,
    })),
  }
}
