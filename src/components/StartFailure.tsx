import { START_FAILURE } from '../language/startFailure'
import Button from './Button'
import type { Language } from '../language/languages'

type Props = { language: Language; onRetry?: () => void }

export default function StartFailure({ language, onRetry = () => window.location.reload() }: Props) {
  const { message, reload } = START_FAILURE[language]

  return (
    <main role="alert" className="mx-auto max-w-md space-y-4 p-6 text-center">
      <p>{message}</p>
      <Button variant="primary" onClick={onRetry}>
        {reload}
      </Button>
    </main>
  )
}
