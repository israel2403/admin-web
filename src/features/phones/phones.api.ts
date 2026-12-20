import { api } from '../../app/api'
import type { Document, Resource } from '../../app/jsonapi'

export type Phone = Resource<{
  name: string
  status: 'ACTIVE' | 'INACTIVE' | 'RELEASED'
  lastSeenAt: string | null
  pendingUploads: number
  releasedAt: string | null
  releaseReason: 'SIGNED_OUT' | 'RELEASE_CODE' | 'ADMIN' | 'REPLACED' | null
  uploadsUntil: string | null
}>
type Release = { userId: string; id: string; releaseNote: string; keepUploads: boolean }

const phonesApi = api.injectEndpoints({
  endpoints: (build) => ({
    phones: build.query<Document<Phone[]>, string>({
      query: (id) => `users/${id}/phones`,
      providesTags: (_, __, id) => [{ type: 'Phone', id }],
    }),
    releasePhone: build.mutation<Document<Phone>, Release>({
      query: ({ id, releaseNote, keepUploads }) => ({
        url: `phones/${id}`, method: 'PATCH',
        body: { data: { type: 'devices', id, attributes: { status: 'RELEASED', releaseNote, keepUploads } } },
      }),
      invalidatesTags: (_, error, { userId }) => !error || error.status === 409 ? [{ type: 'Phone', id: userId }] : [],
    }),
  }),
})

export const { usePhonesQuery, useReleasePhoneMutation } = phonesApi
