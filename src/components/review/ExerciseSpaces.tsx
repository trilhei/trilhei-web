import { useLanguage } from '../../language/languageContext'
import type { Exercise } from '../../exercises/model'

type Props = { exercise: Exercise; filled: string[] }

export default function ExerciseSpaces({ exercise: { pieces }, filled }: Props) {
  const { t } = useLanguage()
  return pieces.map((_, index) => {
    const piece = filled[index]
    return piece === undefined ? (
      <span key={index} className="inline-block h-9 w-20 rounded-lg border-2 border-dashed border-borda">
        <span className="sr-only">{t.sessions.emptySpace(index + 1, pieces.length)}</span>
      </span>
    ) : (
      <span
        key={index}
        className="inline-flex min-h-9 min-w-0 items-center break-all rounded-lg bg-cartao px-2 font-semibold"
      >
        {piece}
      </span>
    )
  })
}
