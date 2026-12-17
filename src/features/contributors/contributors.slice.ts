import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { ContributorFilters } from '../../app/contracts'

const initialState: ContributorFilters = { search: '', variant: '', status: '', specialistId: '', unassigned: false }
const slice = createSlice({
  name: 'contributorFilters', initialState,
  reducers: {
    changeContributorFilters: (state, action: PayloadAction<Partial<ContributorFilters>>) => {
      Object.assign(state, action.payload)
      if (action.payload.unassigned) state.specialistId = ''
      if (action.payload.specialistId) state.unassigned = false
    },
    clearContributorFilters: () => initialState,
  },
})
export const { changeContributorFilters, clearContributorFilters } = slice.actions
export const contributorFilters = slice.reducer
