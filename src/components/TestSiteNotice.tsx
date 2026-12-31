import { useLanguage } from '../language/languageContext'

type Props = { testSite?: boolean }

export default function TestSiteNotice({ testSite = import.meta.env.VITE_TEST_SITE === 'true' }: Props) {
  const { t } = useLanguage()
  if (!testSite) return null

  return (
    <p role="note" className="bg-painel px-4 py-1 text-center text-xs text-painel-texto">
      {t.settings.testSite}
    </p>
  )
}
