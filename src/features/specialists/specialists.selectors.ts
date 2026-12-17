import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../app/store'

export const selectSpecialistFilters = createSelector(
  [(state: RootState) => state.specialistFilters],
  (filters) => ({ ...filters, search: filters.search.trim() }),
)
