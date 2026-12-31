import { useLoad } from '../hooks/useLoad'
import { useLanguage } from '../language/languageContext'
import AppBar from './AppBar'
import StartFailure from './StartFailure'
import type { ComponentType } from 'react'

type Props = { load: () => Promise<{ default: ComponentType }>; reload?: () => void }

// Baixa a tela quando a pessoa entra nela. O service worker guarda todas em segundo plano, para abrirem sem internet
export default function PageOnDemand({ load, reload = () => window.location.reload() }: Props) {
  const { language } = useLanguage()
  const { value, failed } = useLoad(load, 'Could not load the page.')
  if (value !== null) return <value.default />

  // Recarregar também resolve uma aba aberta antes de uma versão nova, em que o nome do arquivo já mudou. Sem resposta do
  // servidor, recarregar trocaria o app aberto pela página de erro do navegador
  async function tryAgain() {
    const answered = await fetch('/', { method: 'HEAD' }).then(
      (answer) => answer.ok,
      () => false,
    )
    if (answered) reload()
  }

  return (
    <div aria-busy={!failed} className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <AppBar />
        {failed && <StartFailure language={language} onRetry={() => void tryAgain()} />}
      </div>
    </div>
  )
}
