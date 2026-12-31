import { useLanguage } from '../../language/languageContext'

type Props = { given: string; right: string }

export default function AnswerComparison({ given, right }: Props) {
  const { t } = useLanguage()
  return (
    <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-xl bg-fundo p-4">
      <dt className="text-tinta-fraca">{t.sessions.yourAnswer}</dt>
      <dd className="break-words font-mono">{given}</dd>
      <dt className="text-tinta-fraca">{t.sessions.answer}</dt>
      <dd className="break-words font-mono font-semibold">{right}</dd>
    </dl>
  )
}
