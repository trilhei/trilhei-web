import { NavLink } from 'react-router-dom'
import { BarChart3Icon, GraduationCapIcon, ListChecksIcon, TargetIcon } from 'lucide-react'
import SettingsMenu from './SettingsMenu'
import { useLanguage } from '../language/languageContext'

const SECTION =
  'flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tinta'

export default function AppBar() {
  const { t } = useLanguage()
  const sections = [
    { path: '/', name: t.settings.tasks, Icon: ListChecksIcon },
    { path: '/goals', name: t.common.goals, Icon: TargetIcon },
    { path: '/review', name: t.common.review, Icon: GraduationCapIcon },
    { path: '/summary', name: t.settings.summary, Icon: BarChart3Icon },
  ]

  return (
    <div className="flex items-center gap-3">
      <nav aria-label={t.settings.main} className="flex flex-1 rounded-xl bg-cartao p-1">
        {sections.map(({ path, name, Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            className={({ isActive }) =>
              `${SECTION} ${isActive ? 'bg-destaque text-sobre' : 'text-tinta-fraca hover:bg-fundo'}`
            }
          >
            <Icon className="hidden h-4 w-4 shrink-0 min-[430px]:block" aria-hidden="true" />
            {name}
          </NavLink>
        ))}
      </nav>
      <SettingsMenu />
    </div>
  )
}
