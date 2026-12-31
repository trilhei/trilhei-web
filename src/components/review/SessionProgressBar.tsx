import { useLanguage } from '../../language/languageContext'

type Props = { doneCount: number; total: number }

export default function SessionProgressBar({ doneCount, total }: Props) {
  const { t } = useLanguage()
  return (
    <div>
      <p className="text-sm text-tinta-fraca">{t.sessions.progress(doneCount, total)}</p>
      <span aria-hidden="true" className="mt-1 block h-1.5 overflow-hidden rounded-full bg-apagado">
        <span className="block h-full bg-folha transition-all" style={{ width: `${(doneCount / total) * 100}%` }} />
      </span>
    </div>
  )
}
