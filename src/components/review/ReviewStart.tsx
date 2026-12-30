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
const introductions: Record<string, { text: string; themes: Record<string, string> }> = introduction

const ALL = ''
const LEVELS: InlineOption<CardLevel | ''>[] = [
  { value: ALL, label: 'For you' },
  ...CARD_LEVELS.map((value) => ({ value, label: LEVEL_NAMES[value] })),
]
const FORMATS: InlineOption<CardFormat>[] = [
  { value: 'flashcards', label: 'Flashcards' },
  { value: 'multiple-choice', label: 'Multiple choice' },
  { value: 'true-false', label: 'True or false' },
]
const COUNTS: InlineOption<ReviewPreferences['count']>[] = [
  ...([10, 20, 30] as const).map((value) => ({ value, label: value, description: `${value} cards` })),
  { value: 0, label: 'All', description: 'All cards' },
]
const TIME = [
  { value: 'off', label: 'Off' },
  { value: 'on', label: 'On' },
]

type Theme = { value: string | null; name: string; total: number; language?: string }

// What the session is made of. The format here is one that fits the chosen cards
export type SessionCards = { cards: Card[]; format: CardFormat }

type ThemesProps = { cards: Card[]; value: string | null; onChange: (theme: string | null) => void }

function Themes({ cards, value, onChange }: ThemesProps) {
  const names = [...new Set(cards.map(({ theme }) => theme))]
  const themes: Theme[] = [
    { value: null, name: 'All themes', total: cards.length },
    ...names.map((name) => ({
      value: name,
      name,
      total: cards.filter(({ theme }) => theme === name).length,
      language: 'pt-BR',
    })),
  ]
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">Theme</legend>
      <div className="flex flex-wrap gap-2">
        {themes.map(({ value: theme, name, total, language }) => (
          <label key={name} className="relative max-w-full cursor-pointer">
            <input
              type="radio"
              name="theme"
              aria-label={name}
              lang={language}
              checked={value === theme}
              onChange={() => onChange(theme)}
              className="peer sr-only"
            />
            <span className="flex min-h-10 items-center gap-2 rounded-xl bg-fundo px-3 font-medium transition-colors hover:bg-apagado peer-checked:bg-destaque peer-checked:text-sobre peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-tinta">
              <span lang={language}>{name}</span>
              <span className="tabular-nums opacity-80">{total}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

type ParagraphProps = { text: string | undefined }

function Paragraph({ text }: ParagraphProps) {
  if (!text) return null
  return (
    <p lang="pt-BR" className="text-tinta">
      <TextWithCode text={text} />
    </p>
  )
}

type OptionsProps<T> = InlineOptionsProps<T> & { title: string; help?: ReactNode }

function Options<T extends string | number>({ title, help, ...props }: OptionsProps<T>) {
  return (
    <fieldset className="min-w-0 text-sm">
      <legend className="mb-1 font-medium text-tinta-fraca">{title}</legend>
      <InlineOptions {...props} />
      {help && <p className="mt-1 text-tinta-fraca">{help}</p>}
    </fieldset>
  )
}

type ReviewStartProps = {
  cards: Card[]
  cardReviews: CardReviews
  basics: ReactNode
  topic: string | null
  theme: string | null
  preferences: ReviewPreferences
  today: string
  onPreferencesChange: (part: Partial<ReviewPreferences>) => void
  onThemeChange: (theme: string | null) => void
  onHide?: (() => void) | undefined
  onStart: (choice: SessionCards) => void
}

export default function ReviewStart({
  cards,
  cardReviews,
  basics,
  topic,
  theme,
  preferences,
  today,
  onPreferencesChange,
  onThemeChange,
  onHide,
  onStart,
}: ReviewStartProps) {
  const { level, count, timed, levels } = preferences
  const ofTopic = cards.filter((card) => card.topic === topic)

  const chosenItems = filterCards(cards, { ...preferences, topic, theme })
  const isUnused = (value: CardFormat) => chosenItems.length > 0 && !chosenItems.some((card) => fitsFormat(value, card))
  const format = isUnused(preferences.format) ? 'flashcards' : preferences.format
  const ofSession = chosenItems.filter((card) => fitsFormat(format, card))
  const leftOut = chosenItems.filter((card) => !fitsFormat(format, card))
  const openLeftOut = leftOut.filter(({ type }) => type === 'open').length
  const withoutStatements = leftOut.length - openLeftOut
  const forToday = ofSession.filter(({ id }) => status(cardReviews[id], today) === 'due').length

  function levelHelp() {
    if (topic === null) return 'Follows your past answers in each topic.'
    return `Your level in ${topicName(topic)}: ${LEVEL_NAMES[currentLevel(ofTopic, cardReviews, levels)]}`
  }

  return (
    <div className={`${SHEET} space-y-4 p-4 sm:p-5`}>
      {topic !== null && (
        <>
          <Paragraph text={introductions[topic]?.text} />
          <Themes cards={ofTopic} value={theme} onChange={onThemeChange} />
          <div aria-live="polite" className="empty:hidden">
            {theme !== null && <Paragraph text={introductions[topic]?.themes[theme]} />}
            {basics}
          </div>
        </>
      )}
      <Progress
        cards={topic === null ? cards.filter((card) => !preferences.hidden.includes(card.topic)) : ofTopic}
        cardReviews={cardReviews}
        byTopic={topic === null}
        today={today}
        onChooseTheme={onThemeChange}
      />
      <Options
        title="Level"
        help={level === null && levelHelp()}
        name="level"
        layout="grid grid-cols-2 sm:grid-cols-4"
        options={LEVELS}
        value={level ?? ALL}
        onChange={(newItem) => onPreferencesChange({ level: newItem || null })}
      />
      <Options
        title="Format"
        name="format"
        layout="grid grid-cols-3"
        options={FORMATS.map((option) => ({ ...option, disabled: isUnused(option.value) }))}
        value={format}
        onChange={(newItem) => onPreferencesChange({ format: newItem })}
      />
      <Options
        title="Cards"
        name="count"
        options={COUNTS}
        value={count}
        onChange={(newItem) => onPreferencesChange({ count: newItem })}
      />
      <Options
        title="Time limit"
        help={timed && `${secondsPerCard(format)} seconds per card`}
        name="timed"
        options={TIME}
        value={timed ? 'on' : 'off'}
        onChange={(newItem) => onPreferencesChange({ timed: newItem === 'on' })}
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
        variant="focus"
        className="w-full"
        disabled={ofSession.length === 0}
        onClick={() => onStart({ cards: chosenItems, format })}
      >
        Start
      </Button>

      {topic !== null && onHide && (
        <Button variant="subtle" className="w-full text-sm" onClick={onHide}>
          Hide this topic
        </Button>
      )}
    </div>
  )
}
