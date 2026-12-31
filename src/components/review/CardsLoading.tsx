import Button from '../Button'
import { SHEET } from '../sheet'
import { useLanguage } from '../../language/languageContext'

type Props = { failed: boolean; onRetry: () => void; what?: 'cards' | 'exercises' }

export default function CardsLoading({ failed, onRetry, what = 'cards' }: Props) {
  const { t } = useLanguage()
  if (!failed) return <p className="px-1 text-tinta-fraca">{t.review.loading[what]}</p>
  return (
    <div className={`${SHEET} space-y-3 p-4 sm:p-5`}>
      <p role="alert">{t.review.loadFailed[what]}</p>
      <Button variant="primary" onClick={onRetry}>
        {t.review.tryAgain}
      </Button>
    </div>
  )
}
