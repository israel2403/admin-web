import { api } from '../../app/api'
import { readCodeList, readList } from '../../app/jsonapi'
import type { Document, Resource } from '../../app/jsonapi'
import type { List, Summary } from '../../app/contracts'

type Category = { label: string; contributions: number; validatedTakes: number }
type Variant = { label: string; contributions: number; contributors: number; specialists: number }
type Week = { weekStart: string; received: number; validated: number }
type Workload = { name: string; contributors: number; reviewedTakes: number; pendingReviews: number }

export const analyticsApi = api.injectEndpoints({
  endpoints: (build) => ({
    summary: build.query<Summary, void>({
      query: () => 'analytics/summary',
      transformResponse: (response: Document<Resource<Summary>>) => response.data.attributes,
      providesTags: ['Analytics'],
    }),
    byCategory: build.query<List<Category & { code: string }>, void>({
      query: () => 'analytics/by-category',
      transformResponse: (response: Document<Resource<Category>[]>) => readCodeList(response),
      providesTags: ['Analytics'],
    }),
    byVariant: build.query<List<Variant & { code: string }>, void>({
      query: () => 'analytics/by-variant',
      transformResponse: (response: Document<Resource<Variant>[]>) => readCodeList(response),
      providesTags: ['Analytics'],
    }),
    weekly: build.query<List<Week>, number>({
      query: (weeks) => ({ url: 'analytics/weekly', params: { 'filter[weeks]': weeks } }),
      transformResponse: (response: Document<Resource<Week>[]>) => readList(response, (item) => item.attributes),
      providesTags: ['Analytics'],
    }),
    bySpecialist: build.query<List<Workload & { id: string }>, void>({
      query: () => 'analytics/by-specialist',
      transformResponse: (response: Document<Resource<Workload>[]>) =>
        readList(response, (item) => ({ ...item.attributes, id: item.id })),
      providesTags: ['Analytics'],
    }),
  }),
})
export const { useSummaryQuery, useByCategoryQuery, useByVariantQuery, useWeeklyQuery, useBySpecialistQuery } = analyticsApi
