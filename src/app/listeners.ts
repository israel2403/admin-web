import { createListenerMiddleware, isAnyOf } from '@reduxjs/toolkit'
import { contributorsApi } from '../features/contributors/contributors.api'
import { specialistsApi } from '../features/specialists/specialists.api'
import { showToast } from '../features/ui/toast.slice'
import { errorMessage } from './api'

export function makeListeners() {
  const listener = createListenerMiddleware()
  const { assignSpecialist, unassignSpecialist } = contributorsApi.endpoints
  const { assignContributors } = specialistsApi.endpoints
  listener.startListening({
    matcher: isAnyOf(assignSpecialist.matchFulfilled, assignContributors.matchFulfilled, unassignSpecialist.matchFulfilled),
    effect: (action, { dispatch }) => {
      dispatch(showToast({
        kind: 'success',
        message: unassignSpecialist.matchFulfilled(action) ? 'Se quitó la asignación.' : 'Se guardó la asignación.',
      }))
    },
  })
  const assignmentFailed = isAnyOf(assignSpecialist.matchRejected, assignContributors.matchRejected, unassignSpecialist.matchRejected)
  listener.startListening({
    matcher: assignmentFailed,
    effect: (action, { dispatch }) => {
      if (assignmentFailed(action) && !action.meta.aborted) {
        dispatch(showToast({ kind: 'error', message: errorMessage(action.payload) }))
      }
    },
  })
  return listener
}
