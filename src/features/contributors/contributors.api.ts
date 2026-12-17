import { api, assignmentTags, params } from '../../app/api'
import { createDocument, identifier, readContributor, readContributors, relationshipDocument } from '../../app/jsonapi'
import type { ContributorResource, Document, Identifier } from '../../app/jsonapi'
import type { Contributor, ContributorFilters, List, NewContributor } from '../../app/contracts'

export const contributorsApi = api.injectEndpoints({
  endpoints: (build) => ({
    contributors: build.query<List<Contributor>, Partial<ContributorFilters>>({
      query: (filters) => ({ url: 'contributors', params: { ...params(filters), include: 'specialist' } }),
      transformResponse: readContributors, providesTags: ['Contributor'],
    }),
    createContributor: build.mutation<Contributor, NewContributor>({
      query: (body) => ({ url: 'contributors', method: 'POST', body: createDocument('contributors', body) }),
      transformResponse: (response: Document<ContributorResource>) => readContributor(response.data),
      invalidatesTags: (_result, error) => error ? [] : ['Contributor', 'Analytics'],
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
  useContributorsQuery, useCreateContributorMutation, useAssignSpecialistMutation, useUnassignSpecialistMutation,
} = contributorsApi
