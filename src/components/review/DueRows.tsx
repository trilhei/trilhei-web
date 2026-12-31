import { GraduationCapIcon, TextCursorInputIcon } from 'lucide-react'
import { useLanguage } from '../../language/languageContext'
import ReviewRow from './ReviewRow'
import { DAILY_BLANKS, DAILY_REVIEW } from './labels'

type Props = { cards: number; blanks: number }

export default function DueRows({ cards, blanks }: Props) {
  const { t } = useLanguage()
  return (
    <>
      {cards > 0 && (
        <ReviewRow icon={GraduationCapIcon} address={DAILY_REVIEW}>
          {t.review.reviewCards(cards)}
        </ReviewRow>
      )}
      {blanks > 0 && (
        <ReviewRow icon={TextCursorInputIcon} address={DAILY_BLANKS}>
          {t.review.fillInBlanks(blanks)}
        </ReviewRow>
      )}
    </>
  )
}
