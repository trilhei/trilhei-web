import PageHeader from '../components/PageHeader'
import { useLanguage } from '../language/languageContext'

export default function AboutPage() {
  const { t } = useLanguage()
  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader>{t.settings.about}</PageHeader>
        <div className="space-y-4 rounded-2xl bg-cartao p-5">
          <p>{t.settings.purpose}</p>
          <ol className="space-y-3">
            {t.settings.stages.map(([title, text], index) => (
              <li key={title} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-destaque text-xs font-semibold text-sobre"
                >
                  {index + 1}
                </span>
                <p className="text-sm text-tinta-fraca">
                  <strong className="block text-tinta">{title}</strong>
                  {text}
                </p>
              </li>
            ))}
          </ol>
          <p className="border-t border-apagado pt-4 text-sm text-tinta-fraca">{t.settings.aboutData}</p>
          <p className="text-sm text-tinta-fraca">{t.settings.aboutInstall}</p>
        </div>
      </div>
    </div>
  )
}
