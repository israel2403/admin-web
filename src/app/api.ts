import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import type { Catalog } from './contracts'
import { errorDetails, JSON_API, readCodeList } from './jsonapi'
import type { Document, Resource } from './jsonapi'

type VariantAttributes = { label: string; region: string | null }
type CategoryAttributes = { label: string }

export const api = createApi({
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/v1',
    jsonContentType: JSON_API,
    isJsonContentType: (headers) => headers.get('content-type')?.split(';')[0].trim().toLowerCase() === JSON_API,
    prepareHeaders: (headers) => { headers.set('Accept', JSON_API); return headers },
  }),
  tagTypes: ['Specialist', 'Contributor', 'Analytics'],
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
