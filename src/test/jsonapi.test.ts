import { describe, expect, it } from 'vitest'
import { errorMessage, params } from '../app/api'
import { createDocument, errorDetails, identifier, readContributors, readSpecialistDetail, relationshipDocument } from '../app/jsonapi'
import { contributor, contributorResource, failure, list, specialist, specialistResource } from './fixtures'

describe('JSON:API documents', () => {
  it('resolves contributor names from included specialists, preserving null and unresolved linkage', () => {
    const linked = { ...contributor, specialistId: specialist.id, specialistName: specialist.name }
    const another = { ...linked, id: 'another-fixture' }
    const absent = { ...linked, id: 'absent-fixture', specialistId: 'missing-fixture', specialistName: null }
    const free = { ...contributor, id: 'unassigned-fixture' }
    const doc = list([linked, another, absent, free].map(contributorResource), [specialistResource(specialist)])
    expect(readContributors(doc).data).toEqual([linked, another, absent, free])
  })

  it('uses specialist detail relationship linkage to select included contributors', () => {
    const linked = { ...contributor, specialistId: specialist.id, specialistName: specialist.name }
    const detail = { data: specialistResource(specialist, [linked]), included: [
      contributorResource({ ...contributor, id: 'unrelated-fixture' }), contributorResource(linked),
    ] }
    expect(readSpecialistDetail(detail)).toEqual({ ...specialist, contributors: [linked] })
  })

  it('encodes creation, relationships and bracketed filters', () => {
    expect(createDocument('specialists', { name: 'Fixture' })).toEqual({ data: { type: 'specialists', attributes: { name: 'Fixture' } } })
    expect(relationshipDocument(identifier('specialists', specialist.id))).toEqual({ data: { type: 'specialists', id: specialist.id } })
    expect(relationshipDocument(null)).toEqual({ data: null })
    expect(params({ specialistId: specialist.id, search: '  prueba ', unassigned: true, status: '' })).toEqual({
      'filter[specialist]': specialist.id, 'filter[search]': 'prueba', 'filter[unassigned]': true,
    })
  })

  it('joins multiple details and keeps pointers available to the assignment dialog', () => {
    const error = { status: 409, data: { errors: [
      failure('INVALID_STATE_TRANSITION', 'Primera.', 409, '/data/0'),
      failure('INVALID_STATE_TRANSITION', 'Segunda.', 409, '/data/2'),
    ] } }
    expect(errorMessage(error)).toBe('Primera.\nSegunda.')
    expect(errorDetails(error)).toEqual([{ detail: 'Primera.', pointer: '/data/0' }, { detail: 'Segunda.', pointer: '/data/2' }])
    expect(errorMessage({ status: 'FETCH_ERROR' }, 'Sin conexión')).toBe('Sin conexión')
  })
})
