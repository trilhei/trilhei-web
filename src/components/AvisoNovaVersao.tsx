import { useEffect, useState } from 'react'
import { applyVersion, watchVersion } from '../pwa/update'

const doNavegador = import.meta.env.PROD ? navigator.serviceWorker : undefined

type Props = { container?: ServiceWorkerContainer; reload?: () => void }

export default function NewVersionNotice({ container = doNavegador, reload = () => window.location.reload() }: Props) {
  const [record, setRegistro] = useState<ServiceWorkerRegistration | null>(null)

  useEffect(() => (container ? watchVersion(container, setRegistro) : undefined), [container])

  return (
    <div role="status">
      {container && record && (
        <p className="flex items-center justify-center gap-4 bg-painel px-4 py-2 text-sm text-painel-texto">
          A new version of the app is available.
          <button
            type="button"
            onClick={() => applyVersion(container, record, reload)}
            className="min-h-10 rounded-xl bg-painel-texto px-4 font-semibold text-painel transition-colors hover:bg-painel-fraco focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto"
          >
            Update
          </button>
        </p>
      )}
    </div>
  )
}
