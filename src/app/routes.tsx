import { Navigate, type RouteObject } from 'react-router'
import { DataPage } from '../features/backup/DataPage'
import { MeasurementsPage } from '../features/measurements/MeasurementsPage'
import { WeighInsPage } from '../features/weigh-ins/WeighInsPage'
import { ExercisePage } from '../features/workouts/ExercisePage'
import { LoggedWorkoutPage } from '../features/workouts/LoggedWorkoutPage'
import { WorkoutPage } from '../features/workouts/WorkoutPage'
import { WorkoutsPage } from '../features/workouts/WorkoutsPage'
import { AppShell } from './AppShell'
import { CoachRoute } from './CoachRoute'
import { StyleGuideRoute } from './StyleGuideRoute'

export const routes: RouteObject[] = [
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/weigh-ins" replace /> },
      { path: 'weigh-ins', element: <WeighInsPage /> },
      { path: 'measurements', element: <MeasurementsPage /> },
      { path: 'workouts', element: <WorkoutsPage /> },
      { path: 'workouts/:workoutId', element: <WorkoutPage /> },
      { path: 'workouts/sessions/:date', element: <LoggedWorkoutPage /> },
      { path: 'workouts/exercises/:exerciseId', element: <ExercisePage /> },
      { path: 'coach', element: <CoachRoute /> },
      { path: 'data', element: <DataPage /> },
      // Development only: the condition is replaced at build time, so the page is not in the production bundle.
      ...(import.meta.env.DEV ? [{ path: 'styleguide', element: <StyleGuideRoute /> }] : []),
      { path: '*', element: <Navigate to="/weigh-ins" replace /> },
    ],
  },
]
