import Button from '../Button'
import { SHEET } from '../sheet'

type Props = { failed: boolean; onRetry: () => void; what?: string }

export default function CardsLoading({ failed, onRetry, what = 'cards' }: Props) {
  if (!failed) return <p className="px-1 text-tinta-fraca">Loading {what}</p>
  return (
    <div className={`${SHEET} space-y-3 p-4 sm:p-5`}>
      <p role="alert">Could not load the {what}.</p>
      <Button variant="primary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}
