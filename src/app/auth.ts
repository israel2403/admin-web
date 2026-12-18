import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { createDocument, JSON_API } from './jsonapi'

export interface Tokens { accessToken: string; refreshToken: string }
interface AuthState { tokens: Tokens | null; message: string; generation: number }
const initialState: AuthState = { tokens: null, message: '', generation: 0 }

const slice = createSlice({
  name: 'auth', initialState,
  reducers: {
    authenticated(state, action: PayloadAction<Tokens>) { state.tokens = action.payload; state.message = ''; state.generation++ },
    refreshed(state, action: PayloadAction<Tokens>) { state.tokens = action.payload },
    signedOut(state, action: PayloadAction<string>) { state.tokens = null; state.message = action.payload; state.generation++ },
  },
})
export const auth = slice.reducer
export const { authenticated, refreshed, signedOut } = slice.actions
export const nonAdminMessage = 'Esta cuenta no tiene permisos de administración'

export function isAdmin(token: string): boolean {
  try {
    const payload: unknown = JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/')))
    return typeof payload === 'object' && payload !== null && 'roles' in payload &&
      Array.isArray(payload.roles) && payload.roles.includes('ADMIN')
  } catch { return false }
}

export async function sessionRequest(path: string, attributes: Record<string, string>, accessToken?: string): Promise<Tokens | null> {
  const response = await fetch('/api/v1/sessions' + path, {
    method: path === '/current' ? 'DELETE' : 'POST',
    headers: { Accept: JSON_API, 'Content-Type': JSON_API, ...(accessToken && { Authorization: 'Bearer ' + accessToken }) },
    body: JSON.stringify(createDocument('sessions', attributes)),
  })
  if (!response.ok) throw new Error('No se pudo iniciar o renovar la sesión.')
  if (path === '/current') return null
  const document = await response.json() as { data?: { attributes?: Partial<Tokens> } }
  const tokens = document.data?.attributes
  if (typeof tokens?.accessToken !== 'string' || typeof tokens.refreshToken !== 'string') throw new Error('Sesión inválida.')
  return { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }
}
