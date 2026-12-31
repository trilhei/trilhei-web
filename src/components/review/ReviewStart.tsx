import Button from '../Button'
import InlineOptions from '../InlineOptions'
import { SHEET } from '../sheet'
import introduction from '../../cards/introduction.json'
import { LEVELS as CARD_LEVELS } from '../../cards/model'
import { topicName } from '../../cards/catalog'
import { currentLevel } from '../../cards/level'
import { status } from '../../cards/schedule'
import { filterCards, secondsPerCard, fitsFormat } from '../../cards/session'
import Progress from './Progress'
import TextWithCode from './TextWithCode'
import { LEVEL_NAMES, countCards } from './labels'
import type { Card, ReviewPreferences } from '../../cards/model'
import type { CardReviews } from '../../cards/schedule'
import type { InlineOption, InlineOptionsProps } from '../InlineOptions'
import type { ReactNode } from 'react'
import type { CardFormat, CardLevel } from '../../cards/model'

// What the app says about each topic, and about each theme of it
const introductions: Record<string, { texto: string; temas: Record<string, string> }> = introduction

const ALL = ''
const LEVELS: InlineOption<CardLevel | ''>[] = [
  { value: ALL, label: 'For you' },
  ...CARD_LEVELS.map((value) => ({ value, label: LEVEL_NAMES[value] })),
]
const FORMATS: InlineOption<CardFormat>[] = [
  { value: 'flashcards', label: 'Flashcards' },
  { value: 'alternativas', label: 'Multiple choice' },
  { value: 'verdadeiro-falso', label: 'True or false' },
]
const COUNTS: InlineOption<ReviewPreferences['quantidade']>[] = [
  ...([10, 20, 30] as const).map((value) => ({ value, label: value, description: `${value} cards` })),
  { value: 0, label: 'All', description: 'All cards' },
]
const TIME = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
]

type Theme = { value: string | null; nome: string; total: number; language?: string }

// What the session is made of. The format here is one that fits the chosen cards
export type SessionCards = { cartoes: Card[]; formato: CardFormat }

type ThemesProps = { cartoes: Card[]; value: string | null; onChange: (tema: string | null) => void }

function Themes({ cartoes, value, onChange }: ThemesProps) {
  const nomes = [...new Set(cartoes.map(({ tema }) => tema))]
  const temas: Theme[] = [
    { value: null, nome: 'All themes', total: cartoes.length },
    ...nomes.map((nome) => ({
      value: nome,
      nome,
      total: cartoes.filter(({ tema }) => tema === nome).length,
      language: 'pt-BR',
    })),
  ]
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Theme</legend>
      <div className="flex flex-wrap gap-2">
        {temas.map(({ value: tema, nome, total, language }) => (
          <label key={nome} className="relative max-w-full cursor-pointer">
            <input
              type="radio"
              name="tema"
              aria-label={nome}
              lang={language}
              checked={value === tema}
              onChange={() => onChange(tema)}
              className="peer sr-only"
            />
            <span className="flex min-h-10 items-center gap-2 rounded-xl bg-fundo px-3 font-medium transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
              <span lang={language}>{nome}</span>
              <span className="tabular-nums opacity-80">{total}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type ParagraphProps = { texto: string | undefined }

function Paragraph({ texto }: ParagraphProps) {
  if (!texto) return null
  return (
    <p lang="pt-BR" className="text-tinta">
      <TextWithCode texto={texto} />
    </p>
  )
}

type OptionsProps<T> = InlineOptionsProps<T> & { titulo: string; help?: ReactNode }

function Options<T extends string | number>({ titulo, help, ...props }: OptionsProps<T>) {
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">{titulo}</legend>
      <InlineOptions {...props} />
      {help && <p className="mt-1 text-tinta-fraca">{help}</p>}
    </fieldset>
  )
}

type ReviewStartProps = {
  cartoes: Card[]
  revisoes: CardReviews
  basics: ReactNode
  assunto: string | null
  tema: string | null
  preferencias: ReviewPreferences
  today: string
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
  onThemeChange: (tema: string | null) => void
  onHide?: (() => void) | undefined
  onStart: (choice: SessionCards) => void
}

export default function ReviewStart({
  cartoes,
  revisoes,
  basics,
  assunto,
  tema,
  preferencias,
  today,
  onPreferencesChange,
  onThemeChange,
  onHide,
  onStart,
}: ReviewStartProps) {
  const { nivel, quantidade, tempo, niveis } = preferencias
  const ofTopic = cartoes.filter((cartao) => cartao.assunto === assunto)

  const chosenItems = filterCards(cartoes, { ...preferencias, assunto, tema })
  const isUnused = (value: CardFormat) =>
    chosenItems.length > 0 && !chosenItems.some((cartao) => fitsFormat(value, cartao))
  const formato = isUnused(preferencias.formato) ? 'flashcards' : preferencias.formato
  const ofSession = chosenItems.filter((cartao) => fitsFormat(formato, cartao))
  const leftOut = chosenItems.filter((cartao) => !fitsFormat(formato, cartao))
  const openLeftOut = leftOut.filter(({ tipo }) => tipo === 'aberta').length
  const withoutStatements = leftOut.length - openLeftOut
  const forToday = ofSession.filter(({ id }) => status(revisoes[id], today) === 'due').length

  function levelHelp() {
    if (assunto === null) return 'Follows your past answers in each topic.'
    return `Your level in ${topicName(assunto)}: ${LEVEL_NAMES[currentLevel(ofTopic, revisoes, niveis)]}`
  }

  return (
    <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      {assunto !== null && (
        <>
          <Paragraph texto={introductions[assunto]?.texto} />
          <Themes cartoes={ofTopic} value={tema} onChange={onThemeChange} />
          <div aria-live="polite" className="empty:hidden">
            {tema !== null && <Paragraph texto={introductions[assunto]?.temas[tema]} />}
            {basics}
          </div>
        </>
      )}
      <Progress
        cartoes={
          assunto === null ? cartoes.filter((cartao) => !preferencias.escondidos.includes(cartao.assunto)) : ofTopic
        }
        revisoes={revisoes}
        byTopic={assunto === null}
        today={today}
        onChooseTheme={onThemeChange}
      />
      <Options
        titulo="Level"
        help={nivel === null && levelHelp()}
        nome="nivel"
        layout="grid grid-cols-2 sm:grid-cols-4"
        options={LEVELS}
        value={nivel ?? ALL}
        onChange={(newItem) => onPreferencesChange({ nivel: newItem || null })}
      />
      <Options
        titulo="Format"
        nome="formato"
        layout="grid grid-cols-3"
        options={FORMATS.map((option) => ({ ...option, disabled: isUnused(option.value) }))}
        value={formato}
        onChange={(newItem) => onPreferencesChange({ formato: newItem })}
      />
      <Options
        titulo="Cards"
        nome="quantidade"
        options={COUNTS}
        value={quantidade}
        onChange={(newItem) => onPreferencesChange({ quantidade: newItem })}
      />
      <Options
        titulo="Time limit"
        help={tempo && `${secondsPerCard(formato)} seconds per card`}
        nome="tempo"
        options={TIME}
        value={tempo ? 'on' : 'off'}
        onChange={(newItem) => onPreferencesChange({ tempo: newItem === 'on' })}
      />

      <div aria-live="polite" className="text-sm text-tinta-fraca">
        <p>
          {ofSession.length === 0
            ? 'No cards here yet'
            : `${countCards(ofSession.length)}${forToday > 0 ? `, ${forToday} to review today` : ''}`}
        </p>
        {openLeftOut > 0 && (
          <p>
            {openLeftOut === 1
              ? '1 open question only works as a flashcard.'
              : `${openLeftOut} open questions only work as flashcards.`}
          </p>
        )}
        {withoutStatements > 0 && (
          <p>
            {countCards(withoutStatements)} {withoutStatements === 1 ? 'has' : 'have'} no true or false version.
          </p>
        )}
      </div>

      <Button
        variant="foco"
        className="w-full"
        disabled={ofSession.length === 0}
        onClick={() => onStart({ cartoes: chosenItems, formato })}
      >
        Start
      </Button>

      {assunto !== null && onHide && (
        <Button variant="subtle" className="w-full text-sm" onClick={onHide}>
          Hide this topic
        </Button>
      )}
    </div>
  )
}
