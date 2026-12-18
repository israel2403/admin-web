import { api, assignmentTags, params } from '../../app/api'
import { identifier, readContributors, relationshipDocument } from '../../app/jsonapi'
import type { Document, Identifier } from '../../app/jsonapi'
import type { Contributor, ContributorFilters, List } from '../../app/contracts'

export const contributorsApi = api.injectEndpoints({
  endpoints: (build) => ({
    contributors: build.query<List<Contributor>, Partial<ContributorFilters>>({
      query: (filters) => ({ url: 'contributors', params: { ...params(filters), include: 'specialist' } }),
      transformResponse: readContributors, providesTags: ['Contributor'],
    }),
    assignSpecialist: build.mutation<Document<Identifier>, { id: string; specialistId: string }>({
      query: ({ id, specialistId }) => ({
        url: `contributors/${id}/relationships/specialist`, method: 'PATCH',
        body: relationshipDocument(identifier('specialists', specialistId)),
      }),
      invalidatesTags: (_result, error) => error ? [] : assignmentTags,
    }),
    unassignSpecialist: build.mutation<Document<null>, string>({
      query: (id) => ({
        url: `contributors/${id}/relationships/specialist`, method: 'PATCH', body: relationshipDocument(null),
      }),
      invalidatesTags: (_result, error) => error ? [] : assignmentTags,
    }),
  }),
})
export const {
  useContributorsQuery, useAssignSpecialistMutation, useUnassignSpecialistMutation,
} = contributorsApi
