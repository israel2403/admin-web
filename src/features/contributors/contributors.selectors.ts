import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'
import type { Specialist } from '../../app/contracts'

export const selectContributorFilters = createSelector(
  [(state: RootState) => state.contributorFilters],
  (filters) => ({ ...filters, search: filters.search.trim() }),
)

export const eligibleSpecialists = createSelector(
  [(specialists: Specialist[]) => specialists, (_: Specialist[], variant: string) => variant],
  (specialists, variant) => specialists.filter((item) => item.status === 'ACTIVE' && (!variant || item.variantCodes.includes(variant))),
)
