import PageFailure from './components/PageFailure'
import AboutPage from './pages/AboutPage'
import CalendarPage from './pages/CalendarPage'
import GoalPage from './pages/GoalPage'
import GoalsPage from './pages/GoalsPage'
import HomePage from './pages/HomePage'
import SummaryPage from './pages/SummaryPage'
import TaskPage from './pages/TaskPage'
import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router-dom'

// As telas da revisão são grandes e só são baixadas quando a pessoa entra nelas. O service worker as guarda em segundo
// plano, para abrirem sem internet
export const onDemand = (load: () => Promise<{ default: ComponentType }>) => ({
  lazy: async () => ({ Component: (await load()).default }),
  errorElement: <PageFailure />,
  hydrateFallbackElement: <></>,
})

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <HomePage />,
  },
  {
    path: '/task/:id',
    element: <TaskPage />,
  },
  {
    path: '/goals',
    element: <GoalsPage />,
  },
  {
    path: '/goals/calendar',
    element: <CalendarPage />,
  },
  {
    path: '/goals/:id',
    element: <GoalPage />,
  },
  {
    path: '/cards',
    ...onDemand(() => import('./pages/CardsPage')),
  },
  {
    path: '/review/path/:pathId',
    ...onDemand(() => import('./pages/PathPage')),
  },
  {
    path: '/review/:topic?',
    ...onDemand(() => import('./pages/ReviewPage')),
  },
  {
    path: '/summary',
    element: <SummaryPage />,
  },
  {
    path: '/about',
    element: <AboutPage />,
  },
]
