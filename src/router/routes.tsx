import { Suspense } from 'react'
import { useRoutes } from 'react-router-dom'
import { routes } from './routes.config'

export function AppRouter() {
  const element = useRoutes(routes)

  return (
    <Suspense
      fallback={<div className="flex min-h-screen items-center justify-center text-slate-500">Loading...</div>}
    >
      {element}
    </Suspense>
  )
}
