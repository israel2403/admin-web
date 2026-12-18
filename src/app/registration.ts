import { useState } from 'react'
import { useStore } from 'react-redux'
import { api, authorizedQuery } from './api'
import { createDocument } from './jsonapi'
import type { NewContributor, NewSpecialist } from './contracts'
import type { store as appStore } from './store'

// Registration credentials stay in the request closure, outside Redux actions and caches.
export function useRegistration(type: 'specialists' | 'contributors') {
  const store = useStore<typeof appStore>()
  const [busy, setBusy] = useState(false)
  async function register(attributes: NewContributor | NewSpecialist) {
    const controller = new AbortController()
    setBusy(true)
    try {
      const result = await authorizedQuery({ url: type, method: 'POST', body: createDocument(type, attributes) }, {
        signal: controller.signal, abort: () => controller.abort(), dispatch: store.dispatch,
        getState: store.getState, extra: undefined, endpoint: 'registration', type: 'mutation',
      }, {})
      if (result.error) throw result.error
      store.dispatch(api.util.invalidateTags([type === 'specialists' ? 'Specialist' : 'Contributor', 'Analytics']))
    } finally { setBusy(false) }
  }
  return { register, busy }
}
