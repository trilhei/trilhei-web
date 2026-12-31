import Button from '../Button'
import { SHEET } from '../sheet'

type Props = { failed: boolean; onRetry: () => void }

export default function CardsLoading({ failed, onRetry }: Props) {
  if (!failed) return <p className="px-1 text-tinta-fraca">Loading cards</p>
  return (
    <div className={`${SHEET} space-y-3 p-4 sm:p-5`}>
      <p role="alert">Could not load the cards.</p>
      <Button variant="primary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
