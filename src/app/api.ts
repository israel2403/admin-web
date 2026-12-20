import { createApi, fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query/react'
import { refreshed, isAdmin, nonAdminMessage, sessionRequest, signedOut, type Tokens } from './auth'
import type { Catalog } from './contracts'
import { errorDetails, JSON_API, readCodeList } from './jsonapi'
import type { Document, Resource } from './jsonapi'

type VariantAttributes = { label: string; region: string | null }
type CategoryAttributes = { label: string }

const rawQuery = fetchBaseQuery({
  baseUrl: '/api/v1/admin',
  jsonContentType: JSON_API,
  isJsonContentType: (headers) => headers.get('content-type')?.split(';')[0].trim().toLowerCase() === JSON_API,
  prepareHeaders: (headers, context) => {
    headers.set('Accept', JSON_API)
    const tokens = (context.getState() as { auth: { tokens: Tokens | null } }).auth.tokens
    if (tokens) headers.set('Authorization', 'Bearer ' + tokens.accessToken)
    return headers
  },
})

// Concurrent queries share refresh for the same refresh token, which identity rotates on use.
const refreshes = new Map<string, Promise<Tokens | null>>()
export const authorizedQuery: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, context, options) => {
  const authState = () => (context.getState() as { auth: { tokens: Tokens | null; generation: number } }).auth
  const generation = authState().generation
  const current = () => authState().generation === generation ? authState().tokens : null
  const original = current()
  let result = await rawQuery(args, context, options)
  if (result.error?.status !== 401 || !original) return result
  if (current()?.refreshToken === original.refreshToken) {
    let refresh = refreshes.get(original.refreshToken)
    if (!refresh) {
      refresh = sessionRequest('/refresh', { refreshToken: original.refreshToken }).catch(() => null)
      refreshes.set(original.refreshToken, refresh)
    }
    const tokens = await refresh
    refreshes.delete(original.refreshToken)
    if (current()?.refreshToken === original.refreshToken) {
      if (tokens && isAdmin(tokens.accessToken)) context.dispatch(refreshed(tokens))
      else context.dispatch(signedOut(tokens ? nonAdminMessage : 'Tu sesión ha expirado.'))
    }
  }
  const renewed = current()
  if (renewed && renewed.refreshToken !== original.refreshToken) {
    result = await rawQuery(args, context, options)
    if (result.error?.status === 401 && current()?.refreshToken === renewed.refreshToken) {
      context.dispatch(signedOut('Tu sesión ha expirado.'))
    }
  }
  if (!authState().tokens) context.dispatch(api.util.resetApiState())
  return result
}

export const api = createApi({
  baseQuery: authorizedQuery,
  tagTypes: ['Phone', 'Specialist', 'Contributor', 'Analytics'],
  endpoints: (build) => ({
    catalog: build.query<Catalog, void>({
      async queryFn(_arg, _queryApi, _options, baseQuery) {
        const [variants, categories] = await Promise.all([baseQuery('variants'), baseQuery('categories')])
        if (variants.error) return { error: variants.error }
        if (categories.error) return { error: categories.error }
        return { data: {
          variants: readCodeList(variants.data as Document<Resource<VariantAttributes>[]>).data,
          categories: readCodeList(categories.data as Document<Resource<CategoryAttributes>[]>).data,
        } }
      },
    }),
  }),
})

export const { useCatalogQuery } = api
export const assignmentTags = ['Specialist', 'Contributor', 'Analytics'] as const

export function params(filters: Record<string, string | boolean>) {
  return Object.fromEntries(Object.entries(filters).flatMap(([key, value]) => {
    const cleaned = typeof value === 'string' ? value.trim() : value
    return cleaned ? [[`filter[${key === 'specialistId' ? 'specialist' : key}]`, cleaned]] : []
  }))
}

export function errorMessage(error: unknown, fallback = 'No se pudo completar la solicitud. Intenta de nuevo.') {
  return errorDetails(error).map((item) => item.detail).join('\n') || fallback
}

export const isNotFound = (error: unknown) =>
  typeof error === 'object' && error !== null && 'status' in error && error.status === 404
