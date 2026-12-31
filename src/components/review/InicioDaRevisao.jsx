import Button from '../Button'
import OpcoesEmLinha from '../OpcoesEmLinha'
import { FOLHA } from '../folha'
import apresentacao from '../../cards/apresentacao.json'
import { nomeDoAssunto } from '../../cards/catalogo'
import { nivelAtual } from '../../cards/nivel'
import { situacao } from '../../cards/revisao'
import { filtrar, segundosPorCartao, serveEm } from '../../cards/sessao'
import Progresso from './Progresso'
import TextoComCodigo from './TextoComCodigo'
import { NOMES_DOS_NIVEIS, contarCartoes } from './rotulos'

const TODOS = ''
const NIVEIS = [
  { value: TODOS, label: 'For you' },
  ...Object.entries(NOMES_DOS_NIVEIS).map(([value, label]) => ({ value, label })),
]
const FORMATOS = [
  { value: 'flashcards', label: 'Flashcards' },
  { value: 'alternativas', label: 'Multiple choice' },
  { value: 'verdadeiro-falso', label: 'True or false' },
]
const QUANTIDADES = [
  ...[10, 20, 30].map((value) => ({ value, label: value, description: `${value} cards` })),
  { value: 0, label: 'All', description: 'All cards' },
]
const TEMPO = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
]

function Temas({ cartoes, value, onChange }) {
  const nomes = [...new Set(cartoes.map(({ tema }) => tema))]
  const temas = [
    { value: null, nome: 'All themes', total: cartoes.length },
    ...nomes.map((nome) => ({
      value: nome,
      nome,
      total: cartoes.filter(({ tema }) => tema === nome).length,
      idioma: 'pt-BR',
    })),
  ]
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Theme</legend>
      <div className="flex flex-wrap gap-2">
        {temas.map(({ value: tema, nome, total, idioma }) => (
          <label key={nome} className="relative max-w-full cursor-pointer">
            <input
              type="radio"
              name="tema"
              aria-label={nome}
              lang={idioma}
              checked={value === tema}
              onChange={() => onChange(tema)}
              className="peer sr-only"
            />
            <span className="flex min-h-10 items-center gap-2 rounded-xl bg-fundo px-3 font-medium transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
              <span lang={idioma}>{nome}</span>
              <span className="tabular-nums opacity-80">{total}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Explicacao({ texto }) {
  if (!texto) return null
  return (
    <p lang="pt-BR" className="text-tinta">
      <TextoComCodigo texto={texto} />
    </p>
  )
}

function Opcoes({ titulo, ajuda, ...props }) {
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">{titulo}</legend>
      <OpcoesEmLinha {...props} />
      {ajuda && <p className="mt-1 text-tinta-fraca">{ajuda}</p>}
    </fieldset>
  )
}

export default function InicioDaRevisao({
  cartoes,
  revisoes,
  bases,
  assunto,
  tema,
  preferencias,
  today,
  onMudar,
  onMudarTema,
  onEsconder,
  onComecar,
}) {
  const { nivel, quantidade, tempo, niveis } = preferencias
  const doAssunto = cartoes.filter((cartao) => cartao.assunto === assunto)

  const chosenItems = filtrar(cartoes, { ...preferencias, assunto, tema })
  const semUso = (value) => chosenItems.length > 0 && !chosenItems.some((cartao) => serveEm(value, cartao))
  const formato = semUso(preferencias.formato) ? 'flashcards' : preferencias.formato
  const daSessao = chosenItems.filter((cartao) => serveEm(formato, cartao))
  const deFora = chosenItems.filter((cartao) => !serveEm(formato, cartao))
  const abertasFora = deFora.filter(({ tipo }) => tipo === 'aberta').length
  const semAfirmacoes = deFora.length - abertasFora
  const paraHoje = daSessao.filter(({ id }) => situacao(revisoes[id], today) === 'vencido').length

  function ajudaDoNivel() {
    if (assunto === null) return 'Follows your past answers in each topic.'
    return `Your level in ${nomeDoAssunto(assunto)}: ${NOMES_DOS_NIVEIS[nivelAtual(doAssunto, revisoes, niveis)]}`
  }

  return (
    <div className={`${FOLHA} space-y-4 p-4 sm:p-5`}>
      {assunto !== null && (
        <>
          <Explicacao texto={apresentacao[assunto]?.texto} />
          <Temas cartoes={doAssunto} value={tema} onChange={onMudarTema} />
          <div aria-live="polite" className="empty:hidden">
            {tema !== null && <Explicacao texto={apresentacao[assunto]?.temas[tema]} />}
            {bases}
          </div>
        </>
      )}
      <Progresso
        cartoes={
          assunto === null ? cartoes.filter((cartao) => !preferencias.escondidos.includes(cartao.assunto)) : doAssunto
        }
        revisoes={revisoes}
        porAssunto={assunto === null}
        today={today}
        onEscolherTema={onMudarTema}
      />
      <Opcoes
        titulo="Level"
        ajuda={nivel === null && ajudaDoNivel()}
        nome="nivel"
        disposicao="grid grid-cols-2 sm:grid-cols-4"
        options={NIVEIS}
        value={nivel ?? TODOS}
        onChange={(newItem) => onMudar({ nivel: newItem || null })}
      />
      <Opcoes
        titulo="Format"
        nome="formato"
        disposicao="grid grid-cols-3"
        options={FORMATOS.map((opcao) => ({ ...opcao, desligada: semUso(opcao.value) }))}
        value={formato}
        onChange={(newItem) => onMudar({ formato: newItem })}
      />
      <Opcoes
        titulo="Cards"
        nome="quantidade"
        options={QUANTIDADES}
        value={quantidade}
        onChange={(newItem) => onMudar({ quantidade: newItem })}
      />
      <Opcoes
        titulo="Time limit"
        ajuda={tempo && `${segundosPorCartao(formato)} seconds per card`}
        nome="tempo"
        options={TEMPO}
        value={tempo ? 'on' : 'off'}
        onChange={(newItem) => onMudar({ tempo: newItem === 'on' })}
      />

      <div aria-live="polite" className="text-sm text-tinta-fraca">
        <p>
          {daSessao.length === 0
            ? 'No cards here yet'
            : `${contarCartoes(daSessao.length)}${paraHoje > 0 ? `, ${paraHoje} to review today` : ''}`}
        </p>
        {abertasFora > 0 && (
          <p>
            {abertasFora === 1
              ? '1 open question only works as a flashcard.'
              : `${abertasFora} open questions only work as flashcards.`}
          </p>
        )}
        {semAfirmacoes > 0 && (
          <p>
            {contarCartoes(semAfirmacoes)} {semAfirmacoes === 1 ? 'has' : 'have'} no true or false version.
          </p>
        )}
      </div>

      <Button
        variante="foco"
        className="w-full"
        disabled={daSessao.length === 0}
        onClick={() => onComecar({ cartoes: chosenItems, formato })}
      >
        Start
      </Button>

      {assunto !== null && onEsconder && (
        <Button variante="discreto" className="w-full text-sm" onClick={onEsconder}>
          Hide this topic
        </Button>
      )}
    </div>
  )
}
