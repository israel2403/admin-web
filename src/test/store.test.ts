import { describe, expect, it } from 'vitest'
import { makeStore } from '../app/store'
import { contributorsApi } from '../features/contributors/contributors.api'
import { eligibleSpecialists, selectContributorFilters } from '../features/contributors/contributors.selectors'
import { changeContributorFilters, clearContributorFilters } from '../features/contributors/contributors.slice'
import { selectSpecialistFilters } from '../features/specialists/specialists.selectors'
import { changeSpecialistFilters, clearSpecialistFilters } from '../features/specialists/specialists.slice'
import { contributor, failure, json, mockApi, specialist } from './fixtures'

describe('Filtros y asignaciones', () => {
  it('mantiene los filtros, normaliza la búsqueda y permite restablecerlos', () => {
    const store = makeStore()
    store.dispatch(changeSpecialistFilters({ search: '  prueba ', status: 'ACTIVE' }))
    expect(selectSpecialistFilters(store.getState())).toEqual({ search: 'prueba', variant: '', status: 'ACTIVE' })
    store.dispatch(clearSpecialistFilters())
    expect(selectSpecialistFilters(store.getState()).search).toBe('')
    store.dispatch(changeContributorFilters({ specialistId: specialist.id, search: ' prueba ' }))
    store.dispatch(changeContributorFilters({ unassigned: true }))
    expect(selectContributorFilters(store.getState())).toMatchObject({ specialistId: '', unassigned: true, search: 'prueba' })
    store.dispatch(changeContributorFilters({ specialistId: specialist.id }))
    expect(selectContributorFilters(store.getState()).unassigned).toBe(false)
    store.dispatch(clearContributorFilters())
    expect(selectContributorFilters(store.getState()).specialistId).toBe('')
  })

  it('solo ofrece especialistas activos de la variante indicada', () => {
    const inactive = { ...specialist, status: 'INVITED' as const }
    expect(eligibleSpecialists([inactive, specialist], 'zongolica-ver')).toEqual([specialist])
    expect(eligibleSpecialists([specialist], 'huasteca-hgo')).toEqual([])
  })

  it('publica avisos para asignaciones correctas y fallidas y para quitar una asignación', async () => {
    const fetchMock = mockApi(async (request) => request.method === 'PATCH' ? json(await request.json()) : undefined)
    const store = makeStore()
    await store.dispatch(contributorsApi.endpoints.assignSpecialist.initiate({ id: contributor.id, specialistId: specialist.id }))
    expect(store.getState().toast.current).toEqual({ kind: 'success', message: 'Se guardó la asignación.' })
    await store.dispatch(contributorsApi.endpoints.unassignSpecialist.initiate(contributor.id))
    expect(store.getState().toast.current).toEqual({ kind: 'success', message: 'Se quitó la asignación.' })
    fetchMock.mockResolvedValueOnce(json({
      errors: [failure('INVALID_STATE_TRANSITION', 'Conflicto de prueba.', 409)],
    }, 409))
    await store.dispatch(contributorsApi.endpoints.assignSpecialist.initiate({ id: contributor.id, specialistId: specialist.id }))
    expect(store.getState().toast.current).toEqual({ kind: 'error', message: 'Conflicto de prueba.' })
  })
})
