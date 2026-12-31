import PageHeader from '../components/PageHeader'
import Calendario from '../components/goals/Calendario'
import { useNow } from '../hooks/useNow'
import { localDay } from '../lib/dates'
import { useMetas } from '../metas/metasContexto'

export default function CalendarPage() {
  const { metas } = useMetas()

  return (
    <div className="min-h-screen px-4 py-5 sm:px-6">
      <div className="mx-auto w-full max-w-[500px] space-y-4">
        <PageHeader voltarPara="/goals">Calendar</PageHeader>
        <Calendario metas={metas} today={localDay(useNow())} />
      </div>
    </div>
  )
}
