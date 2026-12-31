import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './router'
import { AppProviders } from './AppProviders'
import StartFailure from './components/StartFailure'
import { LanguageProvider } from './language/LanguageProvider'
import { loadTexts } from './language/storage'
import { registerServiceWorker } from './pwa/update'
import type { Texts } from './language/en'
import type { Language } from './language/languages'

// Sempre em inglês até a escolha do idioma chegar ao menu, para a tela não misturar os dois
const language: Language = 'en'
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
