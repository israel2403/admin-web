export type Status = 'ACTIVE' | 'INVITED' | 'INACTIVE'
export type Gender = 'F' | 'M' | 'X' | 'NA'
export type Variant = { code: string; label: string; region: string | null }
export type Catalog = { variants: Variant[]; categories: { code: string; label: string }[] }
export type List<T> = { data: T[] }

export type NewSpecialist = { password: string; name: string; email: string; institution: string; variantCodes: string[] }
export type Specialist = Omit<NewSpecialist, 'password'> & {
  id: string; status: Status; contributorCount: number; pendingReviews: number; reviewedTakes: number; createdAt: string
}
export type NewContributor = {
  password: string; name: string; email: string; community: string; variantCode: string; ageYears?: number; gender?: Gender
}
export type Contributor = Omit<NewContributor, 'ageYears' | 'gender' | 'password'> & {
  id: string; alias: string; ageYears: number | null; gender: Gender | null; status: Status;
  specialistId: string | null; specialistName: string | null; contributions: number; validatedTakes: number; createdAt: string
}
export type SpecialistDetail = Specialist & { contributors: Contributor[] }
export type Summary = {
  contributors: number; activeContributors: number; specialists: number; activeSpecialists: number;
  unassignedContributors: number; contributions: number; takes: number; validatedTakes: number;
  rejectedTakes: number; correctionsRequested: number; pendingReview: number
}
export type SpecialistFilters = { search: string; variant: string; status: Status | '' }
export type ContributorFilters = SpecialistFilters & { specialistId: string; unassigned: boolean }
