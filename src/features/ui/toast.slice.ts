import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export type Toast = { message: string; kind: 'success' | 'error' }
const slice = createSlice({
  name: 'toast', initialState: { current: null as Toast | null },
  reducers: {
    showToast: (state, action: PayloadAction<Toast>) => { state.current = action.payload },
    dismissToast: (state) => { state.current = null },
  },
})
export const { showToast, dismissToast } = slice.actions
export const toast = slice.reducer
