import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import type { SpecialistFilters } from '../../app/contracts'

const initialState: SpecialistFilters = { search: '', variant: '', status: '' }
const slice = createSlice({
  name: 'specialistFilters', initialState,
  reducers: {
    changeSpecialistFilters: (state, action: PayloadAction<Partial<SpecialistFilters>>) => Object.assign(state, action.payload),
    clearSpecialistFilters: () => initialState,
  },
})
export const { changeSpecialistFilters, clearSpecialistFilters } = slice.actions
export const specialistFilters = slice.reducer
