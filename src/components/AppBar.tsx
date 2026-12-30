import { NavLink } from 'react-router-dom'
import { BarChart3Icon, GraduationCapIcon, ListChecksIcon, TargetIcon } from 'lucide-react'
import SettingsMenu from './SettingsMenu'

const SECTIONS = [
  { path: '/', name: 'Tasks', Icon: ListChecksIcon },
  { path: '/goals', name: 'Goals', Icon: TargetIcon },
  { path: '/review', name: 'Review', Icon: GraduationCapIcon },
  { path: '/summary', name: 'Summary', Icon: BarChart3Icon },
]

const SECTION =
  'flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-tinta'

export default function AppBar() {
  return (
    <div className="flex items-center gap-3">
      <nav aria-label="Main" className="flex flex-1 rounded-xl bg-cartao p-1">
        {SECTIONS.map(({ path, name, Icon }) => (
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
