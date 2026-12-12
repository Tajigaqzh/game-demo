import { lazy } from 'react'
import type { RouteObject } from 'react-router-dom'

const Home = lazy(() => import('../pages/homePage'))
export const routes: RouteObject[] = [
  { path: '/', element: <Home /> },
]
