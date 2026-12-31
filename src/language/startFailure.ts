import type { Language } from './languages'

// Aparece quando os outros textos ou uma tela sob demanda não puderam ser baixados, por isso vai junto com o app
export const START_FAILURE: Record<Language, { message: string; reload: string }> = {
  en: { message: 'The app could not load. Check your connection and try again.', reload: 'Try again' },
  pt: { message: 'O app não carregou. Confira a internet e tente de novo.', reload: 'Tentar de novo' },
}
