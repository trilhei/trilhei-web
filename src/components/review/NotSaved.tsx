import { useLanguage } from '../../language/languageContext'

export default function NotSaved() {
  const { t } = useLanguage()
  return (
    <p role="alert" className="rounded-xl bg-tomate-fundo p-3 text-sm text-tomate-escuro">
      {t.sessions.notSaved}
    </p>
  )
}
