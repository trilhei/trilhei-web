import { useLanguage } from '../language/languageContext'
import { useNewVersion } from '../pwa/useNewVersion'

const fromBrowser = import.meta.env.PROD ? navigator.serviceWorker : undefined

type Props = { container?: ServiceWorkerContainer; reload?: () => void }

export default function NewVersionNotice({ container = fromBrowser, reload = () => window.location.reload() }: Props) {
  const { t } = useLanguage()
  const update = useNewVersion(container, reload)

  return (
    <div role="status">
      {update && (
        <p className="flex items-center justify-center gap-4 bg-painel px-4 py-2 text-sm text-painel-texto">
          {t.settings.newVersion}
          <button
            type="button"
            onClick={update}
            className="min-h-10 rounded-xl bg-painel-texto px-4 font-semibold text-painel transition-colors hover:bg-painel-fraco focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto"
          >
            {t.settings.update}
          </button>
        </p>
      )}
    </div>
  )
}
