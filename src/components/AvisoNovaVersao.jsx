import { useEffect, useState } from 'react'
import { aplicarVersao, vigiarVersao } from '../pwa/atualizacao'

const doNavegador = import.meta.env.PROD ? navigator.serviceWorker : undefined

export default function AvisoNovaVersao({ container = doNavegador, recarregar = () => window.location.reload() }) {
  const [record, setRegistro] = useState(null)

  useEffect(() => (container ? vigiarVersao(container, setRegistro) : undefined), [container])

  return (
    <div role="status">
      {record && (
        <p className="flex items-center justify-center gap-4 bg-painel px-4 py-2 text-sm text-painel-texto">
          A new version of the app is available.
          <button
            type="button"
            onClick={() => aplicarVersao(container, record, recarregar)}
            className="min-h-10 rounded-xl bg-painel-texto px-4 font-semibold text-painel transition-colors hover:bg-painel-fraco focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-painel-texto"
          >
            Update
          </button>
        </p>
      )}
    </div>
  )
}
