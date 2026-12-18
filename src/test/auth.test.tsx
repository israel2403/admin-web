import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '../App'
import { api } from '../app/api'
import { authenticated } from '../app/auth'
import { makeStore } from '../app/store'
import { adminToken, failure, json, mockApi } from './fixtures'

const refreshToken = 'fixture-refresh'
const session = (token = adminToken, refresh = refreshToken) => json({ data: {
  type: 'sessions', id: 'fixture', attributes: { accessToken: token, refreshToken: refresh },
} }, 201)

function page() {
  const store = makeStore()
  render(<Provider store={store}><MemoryRouter basename="/admin" initialEntries={['/admin/acceso']}><AppRoutes /></MemoryRouter></Provider>)
  return { store, user: userEvent.setup() }
}
async function enter(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText('Correo electrónico'), 'fixture@example.invalid')
  await user.type(screen.getByLabelText('Contraseña'), 'fixture-password')
  await user.click(screen.getByRole('button', {name:'Iniciar sesión'}))
}

describe('Acceso de administración', () => {
  it('signs in, sends bearer, uses /admin/ links, and signs out', async () => {
    let logout = false
    mockApi(async (request,path) => {
      if (path === '/sessions') {
        expect(await request.json()).toEqual({data:{type:'sessions',attributes:{email:'fixture@example.invalid',password:'fixture-password'}}})
        return session()
      }
      if (path === '/sessions/current') {
        logout = true
        expect(request.method).toBe('DELETE')
        expect(request.headers.get('Authorization')).toBe('Bearer '+adminToken)
        expect(await request.json()).toEqual({data:{type:'sessions',attributes:{refreshToken}}})
        return new Response(null,{status:204})
      }
      expect(request.headers.get('Authorization')).toBe('Bearer '+adminToken)
    })
    const {store,user} = page()
    await enter(user)
    expect(await screen.findByRole('heading',{name:'Panel de administración'})).toBeVisible()
    expect(screen.getByRole('link',{name:'Especialistas'})).toHaveAttribute('href','/admin/especialistas')
    expect(store.getState().auth.tokens).toEqual({accessToken:adminToken,refreshToken})
    expect(sessionStorage.length).toBe(0)
    expect(localStorage.length).toBe(0)
    await user.click(screen.getByRole('button',{name:'Cerrar sesión'}))
    await waitFor(() => expect(logout).toBe(true))
    expect(await screen.findByRole('heading',{name:'Acceso de administración'})).toBeVisible()
    expect(store.getState().auth.tokens).toBeNull()
  })

  it('shows an error after invalid credentials', async () => {
    mockApi(() => json({errors:[failure('INVALID_CREDENTIALS','Login failed',401)]},401))
    const {store,user} = page()
    await enter(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Revisa tus credenciales')
    expect(screen.getByLabelText('Contraseña')).toHaveValue('')
    expect(store.getState().auth.tokens).toBeNull()
  })

  it('rejects a non-admin account with the specified message', async () => {
    const nonAdmin = 'header.'+btoa(JSON.stringify({roles:['SPECIALIST']}))+'.signature'
    mockApi((_request,path) => path === '/sessions' ? session(nonAdmin) : new Response(null,{status:204}))
    const {store,user} = page()
    await enter(user)
    expect(await screen.findByRole('alert')).toHaveTextContent('Esta cuenta no tiene permisos de administración')
    expect(store.getState().auth.tokens).toBeNull()
  })

  it('refreshes once for concurrent 401s, then retries both calls with the rotated token', async () => {
    const renewed = adminToken+'.renewed'
    let refreshes = 0
    let retries = 0
    mockApi((request,path) => {
      if (path === '/sessions/refresh') {
        refreshes++
        return session(renewed,'rotated-fixture')
      }
      if (request.headers.get('Authorization') === 'Bearer '+adminToken) return json({errors:[]},401)
      expect(request.headers.get('Authorization')).toBe('Bearer '+renewed)
      retries++
    })
    const store = makeStore()
    store.dispatch(authenticated({accessToken:adminToken,refreshToken}))
    const result = await store.dispatch(api.endpoints.catalog.initiate()).unwrap()
    expect(result.variants).not.toHaveLength(0)
    expect(refreshes).toBe(1)
    expect(retries).toBe(2)
    expect(store.getState().auth.tokens?.refreshToken).toBe('rotated-fixture')
  })

  it('clears the session when renewal fails', async () => {
    mockApi(() => json({errors:[]},401))
    const store = makeStore()
    store.dispatch(authenticated({accessToken:adminToken,refreshToken}))
    await store.dispatch(api.endpoints.catalog.initiate())
    expect(store.getState().auth.tokens).toBeNull()
  })
})
