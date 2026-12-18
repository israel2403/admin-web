import { configureStore } from '@reduxjs/toolkit'
import { useDispatch, useSelector } from 'react-redux'
import { api } from './api'
import { auth } from './auth'
import { makeListeners } from './listeners'
import { specialistFilters } from '../features/specialists/specialists.slice'
import { contributorFilters } from '../features/contributors/contributors.slice'
import { toast } from '../features/ui/toast.slice'

export function makeStore() {
  return configureStore({
    devTools: false,
    reducer: { auth, [api.reducerPath]: api.reducer, specialistFilters, contributorFilters, toast },
    middleware: (defaults) => defaults().prepend(makeListeners().middleware).concat(api.middleware),
  })
}
export const store = makeStore()
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
