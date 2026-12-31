import PageOnDemand from './components/PageOnDemand'
import AboutPage from './pages/AboutPage'
import CalendarPage from './pages/CalendarPage'
import GoalPage from './pages/GoalPage'
import GoalsPage from './pages/GoalsPage'
import HomePage from './pages/HomePage'
import SummaryPage from './pages/SummaryPage'
import TaskPage from './pages/TaskPage'
import type { RouteObject } from 'react-router-dom'

// A `key` separa as telas: sem ela, passar de uma para outra mostraria a que já estava baixada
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
    element: <PageOnDemand key="cards" load={() => import('./pages/CardsPage')} />,
  },
  {
    path: '/review/path/:pathId',
    element: <PageOnDemand key="path" load={() => import('./pages/PathPage')} />,
  },
  {
    path: '/review/:topic?',
    element: <PageOnDemand key="review" load={() => import('./pages/ReviewPage')} />,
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
