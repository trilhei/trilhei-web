import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './router'
import { AppProviders } from './AppProviders'
import StartFailure from './components/StartFailure'
import { LanguageProvider } from './language/LanguageProvider'
import { optionOf } from './language/languages'
import { loadLanguage, loadTexts } from './language/storage'
import { registerServiceWorker } from './pwa/update'
import type { Texts } from './language/en'

const language = loadLanguage(window.localStorage, navigator.language)
// A tela de falha também precisa dele, e ela aparece sem o LanguageProvider
document.documentElement.lang = optionOf(language).lang
const root = createRoot(document.getElementById('root')!)

const showApp = (t: Texts) =>
  root.render(
    <StrictMode>
      <LanguageProvider initial={{ language, t }}>
        <AppProviders>
          <RouterProvider router={createBrowserRouter(routes)} />
        </AppProviders>
      </LanguageProvider>
    </StrictMode>,
  )

// Não espera os textos: se eles falharem, a versão que corrige ainda chega ao aparelho
if (import.meta.env.PROD && navigator.serviceWorker) registerServiceWorker(navigator.serviceWorker)

// Na primeira visita ainda não há nada guardado no aparelho, e a internet pode cair entre um arquivo e outro
loadTexts(language).then(showApp, (error) => {
  console.error('Could not load the texts of the app.', error)
  root.render(<StartFailure language={language} />)
})
