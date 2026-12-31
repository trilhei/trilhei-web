import { CheckIcon, XIcon } from 'lucide-react'
import TextWithCode from './TextWithCode'
import { inOrder } from '../../cards/session'
import { useLanguage } from '../../language/languageContext'
import type { Card, CardOption } from '../../cards/model'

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
        {reason === '' ? (
          <p className="text-tinta-fraca">{t.sessions.noExplanation}</p>
        ) : (
          <p lang="pt-BR" className="break-words text-tinta-fraca">
            <TextWithCode text={reason} />
          </p>
        )}
        {chosen && <p className="mt-1 font-medium">{t.sessions.yourAnswer}</p>}
      </div>
    </li>
  )
}

type ExplanationsProps = { card: Card; order?: number[] | undefined; chosen?: number | null }

export default function Explanations({ card, order, chosen = null }: ExplanationsProps) {
  const { t } = useLanguage()
  if (card.type === 'open') {
    return (
      <p lang="pt-BR" data-testid="resposta" className="break-words rounded-xl bg-fundo p-4">
        <TextWithCode text={card.answer} />
      </p>
    )
  }
  const correct = card.options.findIndex((option) => option.correct)
  const indexes = order ?? [correct, ...card.options.map((_, i) => i).filter((i) => i !== correct)]
  return (
    <ul aria-label={t.sessions.why} className="divide-y divide-apagado border-y border-apagado">
      {inOrder(card, indexes).map(({ option, index }) => (
        <Option key={index} option={option} chosen={index === chosen} />
      ))}
    </ul>
  )
}
