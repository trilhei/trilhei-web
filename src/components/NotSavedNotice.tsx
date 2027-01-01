import { useGoals } from '../goals/goalsContext'
import { useLanguage } from '../language/languageContext'
import { useTasks } from '../tasks/TasksContext'

export default function NotSavedNotice() {
  const tasks = useTasks()
  const goals = useGoals()
  const { t } = useLanguage()
  if (!tasks.notSaved && !goals.notSaved) return null

  return (
    <p
      data-not-saved
      role="alert"
      className="sticky top-0 z-40 bg-tomate-escuro px-4 py-2 text-center text-sm font-medium text-sobre"
    >
      {t.settings.notSaved}
    </p>
  )
}
