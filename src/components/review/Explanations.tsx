import { CheckIcon, XIcon } from 'lucide-react'
import TextWithCode from './TextWithCode'
import { compareStatements } from '../../cards/difference'
import { inOrder } from '../../cards/session'
import { useLanguage } from '../../language/languageContext'
import type { Card, CardOption } from '../../cards/model'

function Reason({ text, className = '' }: { text: string; className?: string }) {
  const { t } = useLanguage()
  if (text === '') return <p className={className}>{t.sessions.noExplanation}</p>
  return (
    <p lang="pt-BR" className={`break-words ${className}`}>
      <TextWithCode text={text} />
    </p>
  )
}

type OptionProps = { option: CardOption; chosen: boolean }

function Option({ option: { text, correct, reason }, chosen }: OptionProps) {
  const { t } = useLanguage()
  const Icon = correct ? CheckIcon : XIcon
  return (
    <li className="flex gap-3 py-3">
      <span className={correct ? 'text-folha' : 'text-tomate'}>
        <Icon className="h-5 w-5" aria-hidden="true" />
        <span className="sr-only">{correct ? t.sessions.right : t.sessions.wrong}</span>
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p lang="pt-BR" className={`break-words ${correct ? 'font-semibold' : 'font-medium'}`}>
          <TextWithCode text={text} />
        </p>
        <Reason text={reason} className="text-tinta-fraca" />
        {chosen && <p className="mt-1 font-medium">{t.sessions.yourAnswer}</p>}
      </div>
    </li>
  )
}

export function FlashcardAnswer({ card }: { card: Card }) {
  const right = card.options.find(({ correct }) => correct)
  return (
    <div data-testid="resposta" className="space-y-1 rounded-xl bg-fundo p-4">
      <p lang="pt-BR" className={`break-words ${right ? 'font-semibold' : ''}`}>
        <TextWithCode text={right ? right.text : card.answer} />
      </p>
      {right && <Reason text={right.reason} />}
    </div>
  )
}

// Só a frase julgada é explicada. A pergunta e as alternativas são da múltipla escolha
export function StatementExplanation({ card, shown }: { card: Card; shown: CardOption }) {
  const { t } = useLanguage()
  const trueOne = card.options.find(({ correct, statement }) => correct && statement !== '')
  return (
    <div className="space-y-3">
      <Reason text={shown.reason} />
      {!shown.correct && trueOne && (
        <div className="border-t border-apagado pt-3">
          <p className="text-sm text-tinta-fraca">{t.sessions.whatIsTrue}</p>
          <p lang="pt-BR" className="break-words">
            {compareStatements(shown.statement, trueOne.statement).map(({ text, changed }, position) => {
              const part = <TextWithCode key={position} text={text} />
              return changed ? <strong key={position}>{part}</strong> : part
            })}
          </p>
        </div>
      )}
    </div>
  )
}

type OptionReasonsProps = { card: Card; order: number[]; chosen: number | null }

export function OptionReasons({ card, order, chosen }: OptionReasonsProps) {
  const { t } = useLanguage()
  return (
    <ul aria-label={t.sessions.why} className="divide-y divide-apagado border-y border-apagado">
      {inOrder(card, order).map(({ option, index }) => (
        <Option key={index} option={option} chosen={index === chosen} />
      ))}
    </ul>
  )
}
