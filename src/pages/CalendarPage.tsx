import PageHeader from '../components/PageHeader'
import Calendar from '../components/goals/Calendar'
import { useNow } from '../hooks/useNow'
import { useLanguage } from '../language/languageContext'
import { localDay } from '../lib/dates'
import { useGoals } from '../goals/goalsContext'

export default function CalendarPage() {
  const { t } = useLanguage()
  const { goals } = useGoals()

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader backTo="/goals">{t.goals.calendar}</PageHeader>
        <Calendar goals={goals} today={localDay(useNow())} />
      </div>
    </div>
  )
}
