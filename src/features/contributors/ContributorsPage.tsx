import { Fragment, useState } from 'react'
import { useCatalogQuery } from '../../app/api'
import { useAppDispatch, useAppSelector } from '../../app/store'
import type { Contributor, Specialist } from '../../app/contracts'
import { Avatar, KPIs, PageTitle, QueryState, StatusBadge, StatusFilter, VariantFilter, VariantTag } from '../../components/common'
import { count, formatDate } from '../../components/format'
import { useSummaryQuery } from '../analytics/analytics.api'
import { Phones } from '../phones/Phones'
import { useSpecialistsQuery } from '../specialists/specialists.api'
import { ContributorForm } from './ContributorForm'
import { useAssignSpecialistMutation, useContributorsQuery, useUnassignSpecialistMutation } from './contributors.api'
import { eligibleSpecialists, selectContributorFilters } from './contributors.selectors'
import { changeContributorFilters, clearContributorFilters } from './contributors.slice'

function SpecialistSelector({ contributor, specialists, unavailable }: {
  contributor: Contributor; specialists: Specialist[]; unavailable: boolean
}) {
  const [assign, assignment] = useAssignSpecialistMutation()
  const [remove, removal] = useUnassignSpecialistMutation()
  const available = eligibleSpecialists(specialists, contributor.variantCode)
  const current = contributor.specialistId ?? ''
  const busy = assignment.isLoading || removal.isLoading
  return <select className="row-select" aria-label={`Especialista de ${contributor.alias}`} value={current} disabled={unavailable || busy}
    onChange={(event) => {
      const specialistId = event.target.value
      if (specialistId) void assign({ id: contributor.id, specialistId })
      else if (current) void remove(contributor.id)
    }}>
    <option value="">Sin especialista</option>
    {current && !available.some((item) => item.id === current) &&
      <option value={current} disabled>{contributor.specialistName ?? 'Asignación actual'}</option>}
    {available.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
  </select>
}

export function ContributorsPage() {
  const filters = useAppSelector((state) => state.contributorFilters)
  const query = useAppSelector(selectContributorFilters)
  const dispatch = useAppDispatch()
  const list = useContributorsQuery(query)
  const catalog = useCatalogQuery()
  const specialists = useSpecialistsQuery({})
  const summary = useSummaryQuery()
  const [creating, setCreating] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const rows = list.currentData?.data ?? []
  const choices = specialists.data?.data ?? []
  const update = (change: Partial<typeof filters>) => dispatch(changeContributorFilters(change))
  return <>
    <PageTitle title="Directorio de usuarios" description="Registra colaboradores y consulta o cambia el especialista que revisa sus donaciones."
      action={<button className="button primary" onClick={() => setCreating(true)}>＋ Registrar usuario</button>} />
    <QueryState loading={summary.isLoading} error={summary.error} retry={summary.refetch}>
      {summary.data && <KPIs values={[
        { label: 'Colaboradores', value: summary.data.contributors, icon: '◎' },
        { label: 'Colaboradores activos', value: summary.data.activeContributors, tone: 'positive', icon: '✓' },
        { label: 'Sin especialista', value: summary.data.unassignedContributors, tone: 'warning', icon: '○' },
        { label: 'Donaciones', value: summary.data.contributions, icon: '▤' },
      ]} />}
    </QueryState>
    <section className="card table-card" aria-label="Directorio de colaboradores">
      <div className="toolbar">
        <label className="search">Buscar usuario<input type="search" placeholder="Nombre, alias, correo o comunidad" value={filters.search}
          onChange={(event) => update({ search: event.target.value })} /></label>
        <VariantFilter value={filters.variant} variants={catalog.data?.variants} onChange={(variant) => update({ variant })} />
        <label>Especialista<select value={filters.specialistId} onChange={(event) => update({ specialistId: event.target.value })}>
          <option value="">Todos los especialistas</option>
          {choices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <StatusFilter value={filters.status} onChange={(status) => update({ status })} />
        <label className="check toggle"><input type="checkbox" checked={filters.unassigned}
          onChange={(event) => update({ unassigned: event.target.checked })} />Sin especialista</label>
        <button className="button text-button" onClick={() => dispatch(clearContributorFilters())}>Restablecer filtros</button>
      </div>
      {catalog.error && <QueryState error={catalog.error} retry={catalog.refetch}>{null}</QueryState>}
      {specialists.error && <QueryState error={specialists.error} retry={specialists.refetch}>{null}</QueryState>}
      <QueryState loading={list.isFetching && !list.currentData} error={list.error} retry={list.refetch} empty={!rows.length}>
        <div className="table-scroll"><table>
          <thead><tr><th>Identidad</th><th>Comunidad</th><th>Variante</th><th>Especialista</th><th>Donaciones</th>
            <th>Tomas validadas</th><th>Registro</th></tr></thead>
          <tbody>{rows.map((item) => <Fragment key={item.id}><tr>
            <td><div className="person"><Avatar name={item.name} /><div><strong>{item.name}</strong><small>{item.alias}</small>
              <StatusBadge status={item.status} />
              <button className="button text-button" aria-expanded={expanded === item.id} aria-label={`Teléfonos de ${item.name}`}
                onClick={() => setExpanded(expanded === item.id ? null : item.id)}>Teléfonos</button></div></div></td>
            <td>{item.community}</td><td><VariantTag code={item.variantCode} variants={catalog.data?.variants} /></td>
            <td><SpecialistSelector contributor={item} specialists={choices} unavailable={!specialists.data} /></td>
            <td className="number">{count.format(item.contributions)}</td><td className="number">{count.format(item.validatedTakes)}</td>
            <td className="date">{formatDate(item.createdAt)}</td>
          </tr>
          {expanded === item.id && <tr><td colSpan={7}><Phones userId={item.id} /></td></tr>}
          </Fragment>)}</tbody>
        </table></div>
        <p className="table-footer">{count.format(rows.length)} colaboradores</p>
      </QueryState>
    </section>
    {creating && <ContributorForm onClose={() => setCreating(false)} />}
  </>
}
