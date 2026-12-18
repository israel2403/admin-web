import { api, assignmentTags, params } from '../../app/api'
import { identifier, readList, readSpecialist, readSpecialistDetail, relationshipDocument } from '../../app/jsonapi'
import type { Document, SpecialistResource } from '../../app/jsonapi'
import type { List, Specialist, SpecialistDetail, SpecialistFilters } from '../../app/contracts'

export const specialistsApi = api.injectEndpoints({
  endpoints: (build) => ({
    specialists: build.query<List<Specialist>, Partial<SpecialistFilters>>({
      query: (filters) => ({ url: 'specialists', params: params(filters) }),
      transformResponse: (response: Document<SpecialistResource[]>) => readList(response, readSpecialist),
      providesTags: ['Specialist'],
    }),
    specialist: build.query<SpecialistDetail, string>({
      query: (id) => ({ url: `specialists/${id}`, params: { include: 'contributors' } }),
      transformResponse: readSpecialistDetail, providesTags: ['Specialist', 'Contributor'],
    }),
    assignContributors: build.mutation<null, { id: string; contributorIds: string[] }>({
      query: ({ id, contributorIds }) => ({
        url: `specialists/${id}/relationships/contributors`, method: 'POST',
        body: relationshipDocument(contributorIds.map((id) => identifier('contributors', id))),
      }),
      invalidatesTags: (_result, error) => error ? [] : assignmentTags,
    }),
  }),
})
export const { useSpecialistsQuery, useSpecialistQuery, useAssignContributorsMutation } = specialistsApi
