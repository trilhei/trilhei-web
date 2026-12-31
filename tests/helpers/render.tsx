import { render as renderBase } from '@testing-library/react'
import type { RenderOptions } from '@testing-library/react'
import type { ReactNode } from 'react'
import { WithLanguage } from './WithLanguage'
import type { Language } from '@/language/languages'

type Options = Omit<RenderOptions, 'queries'> & { language?: Language }

// O mesmo `render` da Testing Library, com os textos do idioma em volta
export function render(ui: ReactNode, { language, wrapper: Wrapper, ...options }: Options = {}) {
  return renderBase(ui, {
    ...options,
    wrapper: ({ children }) => (
      <WithLanguage language={language}>{Wrapper ? <Wrapper>{children}</Wrapper> : children}</WithLanguage>
    ),
  })
}
