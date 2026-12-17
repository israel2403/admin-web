import type { Contributor, List, Specialist, SpecialistDetail } from './contracts'

export const JSON_API = 'application/vnd.api+json'

export type Identifier = { type: string; id: string }
type Relationship = { data?: Identifier | Identifier[] | null; links?: { related?: string; self?: string } }

export type Resource<A = unknown> = Identifier & { attributes: A; relationships?: Record<string, Relationship> }
export type Document<D> = {
  data: D
  included?: Resource[]
  meta?: { total: number }
  links?: { self: string }
}

export const identifier = (type: string, id: string): Identifier => ({ type, id })
export const createDocument = <A extends object>(type: string, attributes: A) => ({ data: { type, attributes } })
export const relationshipDocument = (data: Identifier | Identifier[] | null) => ({ data })

export function readList<A, T>(document: Document<Resource<A>[]>, decode: (item: Resource<A>) => T): List<T> {
  return { data: document.data.map(decode) }
}

export function readSpecialist(item: Resource<Omit<Specialist, 'id'>>): Specialist {
  return { ...item.attributes, id: item.id }
}

export type ContributorResource = Resource<Omit<Contributor, 'id' | 'specialistId' | 'specialistName'>>
export type SpecialistResource = Resource<Omit<Specialist, 'id'>>

function linked(item: Resource, relationship: string, type: string): Identifier | null {
  const data = item.relationships?.[relationship]?.data
  return data && !Array.isArray(data) && data.type === type ? data : null
}

function includedNames(included: Resource[] = []) {
  return new Map(included.filter((item) => item.type === 'specialists').flatMap((item) => {
    const attributes = item.attributes
    return typeof attributes === 'object' && attributes !== null && 'name' in attributes && typeof attributes.name === 'string'
      ? [[item.id, attributes.name] as const] : []
  }))
}

export function readContributor(item: ContributorResource, names = new Map<string, string>()): Contributor {
  const specialistId = linked(item, 'specialist', 'specialists')?.id ?? null
  return { ...item.attributes, id: item.id, specialistId, specialistName: specialistId ? names.get(specialistId) ?? null : null }
}

export function readContributors(document: Document<ContributorResource[]>): List<Contributor> {
  const names = includedNames(document.included)
  return readList(document, (item) => readContributor(item, names))
}

export function readSpecialistDetail(document: Document<SpecialistResource>): SpecialistDetail {
  const specialist = readSpecialist(document.data)
  const relationship = document.data.relationships?.contributors?.data
  const linkedIds = Array.isArray(relationship)
    ? relationship.filter((item) => item.type === 'contributors').map((item) => item.id) : []
  // The response contract defines the contributor attributes for included resources of this type.
  const included = new Map((document.included ?? [])
    .filter((item) => item.type === 'contributors')
    .map((item) => [item.id, item as ContributorResource]))
  const names = new Map([[specialist.id, specialist.name]])
  return { ...specialist, contributors: linkedIds.flatMap((id) => {
    const item = included.get(id)
    return item ? [readContributor(item, names)] : []
  }) }
}

export function readCodeList<A extends object>(document: Document<Resource<A>[]>): List<A & { code: string }> {
  return readList(document, (item) => ({ ...item.attributes, code: item.id }))
}

export type ErrorDetail = { detail: string; pointer?: string }

export function errorDetails(error: unknown): ErrorDetail[] {
  if (typeof error !== 'object' || !error || !('data' in error)) return []
  const document = error.data
  if (typeof document !== 'object' || !document || !('errors' in document) || !Array.isArray(document.errors)) return []
  return document.errors.flatMap((item: unknown) => {
    if (typeof item !== 'object' || !item || !('detail' in item) || typeof item.detail !== 'string' || !item.detail) return []
    const source = 'source' in item ? item.source : undefined
    const pointer = typeof source === 'object' && source !== null && 'pointer' in source && typeof source.pointer === 'string'
      ? source.pointer : undefined
    return [{ detail: item.detail, pointer }]
  })
}
