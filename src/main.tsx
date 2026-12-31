import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { routes } from './router'
import { AppProviders } from './AppProviders'
import { LanguageProvider } from './language/LanguageProvider'
import { loadTexts } from './language/storage'

const router = createBrowserRouter(routes)

// Sempre em inglês até a escolha do idioma chegar ao menu, para a tela não misturar os dois
void loadTexts('en').then((t) =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <LanguageProvider initial={{ language: 'en', t }}>
        <AppProviders>
          <RouterProvider router={router} />
        </AppProviders>
      </LanguageProvider>
    </StrictMode>,
  ),
)
