import { useLanguage } from '../../language/languageContext'
import type { Card } from '../../cards/model'

type Props = { source: NonNullable<Card['source']> }

export default function SourceLink({ source: { title, url } }: Props) {
  const { t } = useLanguage()
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="min-w-0 break-words underline underline-offset-2 hover:text-tinta focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
    >
      {t.sessions.source} <span lang="pt-BR">{title}</span>
    </a>
  )
}
