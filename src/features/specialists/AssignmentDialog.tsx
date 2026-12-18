import { useState } from 'react'
import type { FormEvent } from 'react'
import { errorMessage } from '../../app/api'
import { errorDetails } from '../../app/jsonapi'
import type { SpecialistDetail, Variant } from '../../app/contracts'
import { FormError, FormFooter, Modal, QueryState, VariantTag } from '../../components/common'
import { useContributorsQuery } from '../contributors/contributors.api'
import { useAssignContributorsMutation } from './specialists.api'

export function AssignmentDialog({ specialist, variants, onClose }: {
  specialist: SpecialistDetail; variants?: Variant[]; onClose: () => void
}) {
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<{ id: string; name: string }[]>([])
  const [error, setError] = useState('')
  const list = useContributorsQuery({ unassigned: true, search: search.trim() })
  const [assign, result] = useAssignContributorsMutation()
  const eligible = list.currentData?.data.filter((item) => !item.specialistId && (!item.variantCode || specialist.variantCodes.includes(item.variantCode))) ?? []
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selected.length) return
    setError('')
    try {
      await assign({ id: specialist.id, contributorIds: selected.map((item) => item.id) }).unwrap()
      onClose()
    } catch (failure) {
      const details = errorDetails(failure)
      setError(details.map(({ detail, pointer }) => {
        const index = /^\/data\/(\d+)$/.exec(pointer ?? '')?.[1]
        const name = index === undefined ? undefined : selected[Number(index)]?.name
        return name ? `${name}: ${detail}` : detail
      }).join('\n') || errorMessage(failure))
    }
  }
  return <Modal title="Asignar colaboradores" onClose={onClose}>
    <form onSubmit={submit}>
      <div className="form-fields">
        <p>Selecciona usuarios sin especialista en las variantes de {specialist.name}.</p>
        <label>Buscar colaboradores<input type="search" placeholder="Nombre, alias o comunidad" autoFocus value={search}
          onChange={(event) => setSearch(event.target.value)} /></label>
        <QueryState loading={list.isFetching && !list.currentData} error={list.error} retry={list.refetch} empty={!eligible.length}>
          <fieldset className="candidate-list"><legend>Colaboradores disponibles</legend>
            {eligible.map((item) => <label className="candidate check" key={item.id}>
              <input type="checkbox" checked={selected.some(({ id }) => id === item.id)} onChange={(event) =>
                setSelected(event.target.checked ? [...selected, { id: item.id, name: item.name }] : selected.filter(({ id }) => id !== item.id))} />
              <span><strong>{item.name}</strong><small>{item.alias} · {item.community}</small></span>
              <VariantTag code={item.variantCode} variants={variants} />
            </label>)}
          </fieldset>
        </QueryState>
        <p className="muted" role="status">{selected.length} seleccionados</p>
        <FormError message={error} />
      </div>
      <FormFooter onClose={onClose} busy={result.isLoading} disabled={!selected.length} submit="Asignar seleccionados" />
    </form>
  </Modal>
}
