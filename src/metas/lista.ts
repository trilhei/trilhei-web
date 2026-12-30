import { LIMITES_DA_META } from './model'

type ReadModule = { nome: string; etapas: string[] }

const MODULO = /^#+\s*/
const MARCADOR = /^(?:[-*•]\s+|\d+[.)]\s+)?(?:\[[ xX]?\]\s+)?/

export function lerLista(texto: string, jaExistem = 0) {
  const modulos: ReadModule[] = []
  const erros: string[] = []
  let etapas = 0

  texto.split('\n').forEach((bruta, indice) => {
    const linha = bruta.trim()
    const ehModulo = MODULO.test(linha)
    const conteudo = linha.replace(ehModulo ? MODULO : MARCADOR, '').trim()
    if (conteudo === '') return
    if (conteudo.length > LIMITES_DA_META.titulo) {
      erros.push(`Line ${indice + 1} is longer than ${LIMITES_DA_META.titulo} characters.`)
      return
    }
    if (ehModulo) {
      modulos.push({ nome: conteudo, etapas: [] })
      return
    }
    const aberto = modulos.at(-1)
    if (aberto === undefined) modulos.push({ nome: '', etapas: [conteudo] })
    else aberto.etapas.push(conteudo)
    etapas += 1
  })

  const total = etapas + jaExistem
  if (total > LIMITES_DA_META.etapas) {
    const quem = jaExistem > 0 ? 'The goal would have' : 'The list has'
    erros.push(`${quem} ${total} steps. The limit is ${LIMITES_DA_META.etapas}.`)
  }
  return { modulos, etapas, erros }
}
