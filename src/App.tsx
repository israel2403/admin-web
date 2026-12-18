import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { authenticated, isAdmin, nonAdminMessage, sessionRequest, signedOut } from './app/auth'
import { api } from './app/api'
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

function Shell({ signOut }: { signOut: () => Promise<void> }) {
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
        <button className="button secondary" onClick={() => { dispatch(dismissToast()); void signOut().finally(() => navigate('/acceso')) }}>Cerrar sesión</button>
      </header>
      <main><Suspense fallback={<p role="status">Cargando…</p>}><Outlet /></Suspense></main>
    </div>
    {toast && <div className={`toast ${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
      {toast.message}<button className="button icon-button" aria-label="Cerrar aviso" onClick={() => dispatch(dismissToast())}>×</button>
    </div>}
  </div>
}

function SignIn() {
  const dispatch = useAppDispatch()
  const message = useAppSelector((state) => state.auth.message)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const email = String(fields.get('email') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    form.reset()
    setError('')
    setBusy(true)
    try {
      const tokens = await sessionRequest('', { email, password })
      if (!tokens || !isAdmin(tokens.accessToken)) {
        if (tokens) await sessionRequest('/current', { refreshToken: tokens.refreshToken }, tokens.accessToken).catch(() => null)
        setError(nonAdminMessage)
        return
      }
      dispatch(authenticated(tokens))
      const state: unknown = location.state
      const from = typeof state === 'object' && state !== null && 'from' in state ? state.from : null
      navigate(typeof from === 'string' && /^\/(estadisticas|especialistas|usuarios)(\/|$)/.test(from) ? from : '/estadisticas', { replace: true })
    } catch { setError('No se pudo iniciar sesión. Revisa tus credenciales.') }
    finally { setBusy(false) }
  }
  return <main className="login"><section className="card login-card"><Brand /><h1>Acceso de administración</h1>
    <form className="form-fields" onSubmit={submit}>
      <label>Correo electrónico<input name="email" type="email" autoComplete="username" required /></label>
      <label>Contraseña<input name="password" type="password" autoComplete="current-password" required /></label>
      {(error || message) && <p role="alert">{error || message}</p>}
      <button className="button primary" disabled={busy}>{busy ? 'Ingresando…' : 'Iniciar sesión'}</button>
    </form>
  </section></main>
}

export function AppRoutes() {
  const tokens = useAppSelector((state) => state.auth.tokens)
  const location = useLocation()
  const dispatch = useAppDispatch()
  async function signOut() {
    dispatch(signedOut(''))
    dispatch(api.util.resetApiState())
    if (tokens) await sessionRequest('/current', { refreshToken: tokens.refreshToken }, tokens.accessToken).catch(() => null)
  }
  return <Routes>
    <Route path="/acceso" element={tokens ? <Navigate to="/estadisticas" replace /> : <SignIn />} />
    <Route element={tokens ? <Shell signOut={signOut} /> :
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
