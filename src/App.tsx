import { lazy, Suspense, useEffect } from 'react'
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useNavigate } from 'react-router-dom'
import { getToken, MODE } from './lib/api.ts'
import { Arena } from './student/Arena.tsx'
import { Join } from './student/Join.tsx'
import { Play } from './student/Play.tsx'
import { Records } from './student/Records.tsx'
import { Scan } from './student/Scan.tsx'
import { Loading, Toasts } from './ui/kit.tsx'

const Teacher = lazy(() => import('./teacher/Teacher.tsx'))

function Shell() {
  const nav = useNavigate()
  useEffect(() => { const f = () => nav('/'); window.addEventListener('eq-logout', f); return () => window.removeEventListener('eq-logout', f) }, [nav])
  return <><Suspense fallback={<Loading />}><Outlet /></Suspense><Toasts /></>
}
const Need = () => (getToken() ? <Outlet /> : <Navigate to="/" replace />)

const router = createBrowserRouter([
  { element: <Shell />, children: [
    { path: '/', element: <Join /> },
    { path: '/cp/:qr', element: <Scan /> },
    { element: <Need />, children: [
      { path: '/arena', element: <Arena /> },
      { path: '/main/:game', element: <Play /> },
      { path: '/rekod', element: <Records /> },
    ] },
    { path: '/guru/*', element: <Teacher /> },
    { path: '*', element: <Navigate to="/" replace /> },
  ] },
])

export function App() {
  if (MODE === 'unset') return (
    <main className="mx-auto max-w-xl p-8"><h1 className="mb-3 text-3xl">Supabase belum disambungkan</h1>
      <p>Tetapkan <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_KEY</code> dalam tetapan hosting, kemudian bina semula website. Rujuk README.md.</p></main>
  )
  return <RouterProvider router={router} />
}
