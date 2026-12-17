import { lazy, Suspense, useState } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { useAppDispatch, useAppSelector } from './app/store'
import { ContributorsPage } from './features/contributors/ContributorsPage'
import { SpecialistPage } from './features/specialists/SpecialistPage'
import { SpecialistsPage } from './features/specialists/SpecialistsPage'
import { dismissToast } from './features/ui/toast.slice'

const AnalyticsPage = lazy(() => import('./features/analytics/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))

const navigation = [
  { path: '/estadisticas', label: 'Estadísticas', icon: '▥' },
  { path: '/especialistas', label: 'Especialistas', icon: '◇' },
  { path: '/usuarios', label: 'Usuarios', icon: '◎' },
]

function Brand() {
  return <div className="brand"><span className="brand-mark" aria-hidden="true">▲</span>
    <span><strong>Tepetl</strong><small>Administración del corpus</small></span></div>
}

function Shell({ signOut }: { signOut: () => void }) {
  const path = useLocation().pathname
  const active = navigation.find((item) => path.startsWith(item.path))
  const dispatch = useAppDispatch()
  const toast = useAppSelector((state) => state.toast.current)
  const navigate = useNavigate()
  return <div className="shell">
    <aside className="sidebar">
      <Brand />
      <nav aria-label="Navegación principal">{navigation.map(({ path, label, icon }) =>
        <NavLink to={path} key={path}><span aria-hidden="true">{icon}</span>{label}</NavLink>,
      )}</nav>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="breadcrumb">Administración{active && <> <span aria-hidden="true">›</span> <strong>{active.label}</strong></>}</div>
        <button className="button secondary" onClick={() => { dispatch(dismissToast()); signOut(); navigate('/acceso') }}>Cerrar sesión</button>
      </header>
      <main><Suspense fallback={<p role="status">Cargando…</p>}><Outlet /></Suspense></main>
    </div>
    {toast && <div className={`toast ${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
      {toast.message}<button className="button icon-button" aria-label="Cerrar aviso" onClick={() => dispatch(dismissToast())}>×</button>
    </div>}
  </div>
}

export function AppRoutes() {
  // Demo navigation only. Real administrator authentication will be enforced by the API.
  const [signedIn, setSignedIn] = useState(() => sessionStorage.getItem('tepetl-admin-demo') === '1')
  const location = useLocation()
  const navigate = useNavigate()
  function updateSession(active: boolean) {
    if (active) sessionStorage.setItem('tepetl-admin-demo', '1')
    else sessionStorage.removeItem('tepetl-admin-demo')
    setSignedIn(active)
  }
  return <Routes>
    <Route path="/acceso" element={signedIn ? <Navigate to="/estadisticas" replace /> : <main className="login">
      <section className="card login-card"><Brand /><h1>Acceso de administración</h1>
        <p>Acceso de demostración para gestionar el corpus.</p>
        <button className="button primary" onClick={() => {
          const state: unknown = location.state
          const from = typeof state === 'object' && state !== null && 'from' in state ? state.from : null
          updateSession(true)
          navigate(typeof from === 'string' && /^\/(estadisticas|especialistas|usuarios)(\/|$)/.test(from)
            ? from : '/estadisticas', { replace: true })
        }}>Entrar al panel</button>
      </section>
    </main>} />
    <Route element={signedIn ? <Shell signOut={() => updateSession(false)} /> :
      <Navigate to="/acceso" replace state={{ from: location.pathname }} />}>
      <Route index element={<Navigate to="/estadisticas" replace />} />
      <Route path="/estadisticas" element={<AnalyticsPage />} />
      <Route path="/especialistas" element={<SpecialistsPage />} />
      <Route path="/especialistas/:id" element={<SpecialistPage />} />
      <Route path="/usuarios" element={<ContributorsPage />} />
      <Route path="*" element={<><h1>Página no encontrada</h1><Link to="/estadisticas">Volver a estadísticas</Link></>} />
    </Route>
  </Routes>
}
