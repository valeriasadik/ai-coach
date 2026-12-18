import { Navigate, type RouteObject } from 'react-router'
import { WeighInsPage } from '../features/weigh-ins/WeighInsPage'
import { AppShell } from './AppShell'
import { CoachRoute } from './CoachRoute'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/weigh-ins" replace /> },
      { path: 'weigh-ins', element: <WeighInsPage /> },
      { path: 'coach', element: <CoachRoute /> },
      { path: '*', element: <Navigate to="/weigh-ins" replace /> },
    ],
  },
]
