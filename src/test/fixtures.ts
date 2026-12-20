import { expect, vi } from 'vitest'
import type { Catalog, Contributor, Specialist, Summary } from '../app/contracts'

export const catalog: Catalog = {
  variants: [
    { code: 'zongolica-ver', label: 'Zongolica', region: 'Veracruz' },
    { code: 'huasteca-hgo', label: 'Huasteca', region: 'Hidalgo' },
  ],
  categories: [{ code: 'naturaleza', label: 'Naturaleza' }],
}
export const specialist: Specialist = {
  id: 'c1268c48-b41d-4be9-bafe-d694fefa7315', name: 'Especialista de prueba', email: 'specialist@example.invalid',
  institution: 'Institución de prueba', variantCodes: ['zongolica-ver'], status: 'ACTIVE',
  contributorCount: 1, pendingReviews: 3, reviewedTakes: 8, createdAt: '2026-12-01T12:00:00Z',
}
export const contributor: Contributor = {
  id: 'e8e2665b-17fe-4f44-a367-13f9f5328897', alias: 'COL-ZON-108', name: 'Colaborador de prueba',
  email: 'contributor@example.invalid', variantCode: 'zongolica-ver', community: 'Comunidad de prueba', ageYears: null,
  gender: null, status: 'ACTIVE', specialistId: null, specialistName: null,
  contributions: 6, validatedTakes: 8, createdAt: '2026-12-01T12:00:00Z',
}
export const summary: Summary = {
  contributors: 10, activeContributors: 8, specialists: 2, activeSpecialists: 1, unassignedContributors: 7,
  contributions: 42, takes: 126, validatedTakes: 40, rejectedTakes: 15, correctionsRequested: 3, pendingReview: 71,
}

const mediaType = 'application/vnd.api+json'
export function resource<A>(type: string, id: string, attributes: A) {
  return { type, id, attributes }
}
export function specialistResource(item: Specialist, contributors?: Contributor[]) {
  const { id, ...attributes } = item
  return { ...resource('specialists', id, attributes), relationships: {
    contributors: { links: { related: '/api/v1/admin/contributors' }, ...(contributors && {
      data: contributors.map((person) => ({ type: 'contributors', id: person.id })),
    }) },
  } }
}
export function contributorResource(item: Contributor) {
  const { id, specialistId, specialistName: _name, ...attributes } = item
  return { ...resource('contributors', id, attributes), relationships: {
    specialist: { data: specialistId ? { type: 'specialists', id: specialistId } : null },
  } }
}
export function list<T>(data: T[], included?: { type: string; id: string; attributes: unknown }[]) {
  return { data, meta: { total: data.length }, links: { self: '/api/v1/admin/fixture' }, ...(included && { included }) }
}
export function failure(code: string, detail: string, status: number, pointer?: string) {
  return { status: String(status), code, title: code, detail, ...(pointer && { source: { pointer } }) }
}
export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { 'Content-Type': mediaType } })
}
export function mockApi(override?: (request: Request, path: string) => Response | undefined | Promise<Response | undefined>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const request = input instanceof Request ? input : new Request(input, init)
    expect(request.headers.get('accept')).toBe(mediaType)
    if (request.method !== 'GET') expect(request.headers.get('content-type')).toBe(mediaType)
    const url = new URL(request.url)
    const path = url.pathname.replace(/^\/api\/v1(?:\/admin)?/, '')
    const custom = await override?.(request, path)
    if (custom) return custom
    if (request.method !== 'GET') throw new Error(`Unexpected test request ${request.method} ${path}`)
    switch (path) {
      case '/variants': return json(list(catalog.variants.map(({ code, ...attributes }) => resource('variants', code, attributes))))
      case '/categories': return json(list(catalog.categories.map(({ code, ...attributes }) => resource('categories', code, attributes))))
      case `/users/${specialist.id}/phones`: return json(list([]))
      case '/specialists': return json(list([specialistResource(specialist)]))
      case `/specialists/${specialist.id}`:
        expect(url.searchParams.get('include')).toBe('contributors')
        return json({ data: specialistResource(specialist, []), included: [] })
      case '/contributors':
        expect(url.searchParams.get('include')).toBe('specialist')
        return json(list([contributorResource(contributor)], []))
      case '/analytics/summary': return json({ data: resource('analytics-summaries', 'current', summary) })
      case '/analytics/by-category': return json(list([resource('category-stats', 'naturaleza', { label: 'Naturaleza', contributions: 42, validatedTakes: 40 })]))
      case '/analytics/by-variant': return json(list([resource('variant-stats', 'zongolica-ver', { label: 'Zongolica', contributions: 42, contributors: 10, specialists: 1 })]))
      case '/analytics/weekly':
        expect(url.searchParams.get('filter[weeks]')).toBe('8')
        return json(list([resource('weekly-stats', '2026-12-14', { weekStart: '2026-12-14T06:00:00Z', received: 42, validated: 40 })]))
      case '/analytics/by-specialist': return json(list([{
        ...resource('specialist-workloads', specialist.id, { name: specialist.name, contributors: 1, reviewedTakes: 8, pendingReviews: 3 }),
        relationships: { specialist: { data: { type: 'specialists', id: specialist.id } } },
      }]))
      default: return json({ errors: [failure('RESOURCE_NOT_FOUND', 'No encontrado', 404)] }, 404)
    }
  })
}

export const adminToken = 'header.' + btoa(JSON.stringify({ roles: ['ADMIN'] })) + '.signature'
