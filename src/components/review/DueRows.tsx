import { GraduationCapIcon, TextCursorInputIcon } from 'lucide-react'
import ReviewRow from './ReviewRow'
import { DAILY_BLANKS, DAILY_REVIEW, countBlanks, countCards } from './labels'

type Props = { cards: number; blanks: number }

export default function DueRows({ cards, blanks }: Props) {
  return (
    <>
      {cards > 0 && (
        <ReviewRow icon={GraduationCapIcon} address={DAILY_REVIEW}>
          Review {countCards(cards)}
        </ReviewRow>
      )}
      {blanks > 0 && (
        <ReviewRow icon={TextCursorInputIcon} address={DAILY_BLANKS}>
          Fill in {countBlanks(blanks)}
        </ReviewRow>
      )}
    </>
  )
}
