import { useState } from 'react'
import { Link } from 'react-router'
import { useCatalogQuery } from '../../app/api'
import { useAppDispatch, useAppSelector } from '../../app/store'
import { Avatar, KPIs, PageTitle, QueryState, StatusBadge, StatusFilter, VariantTag } from '../../components/common'
import { count } from '../../components/format'
import { useSummaryQuery } from '../analytics/analytics.api'
import { useSpecialistsQuery } from './specialists.api'
import { selectSpecialistFilters } from './specialists.selectors'
import { changeSpecialistFilters, clearSpecialistFilters } from './specialists.slice'
import { SpecialistForm } from './SpecialistForm'

export function SpecialistsPage() {
  const filters = useAppSelector((state) => state.specialistFilters)
  const query = useAppSelector(selectSpecialistFilters)
  const dispatch = useAppDispatch()
  const list = useSpecialistsQuery(query)
  const summary = useSummaryQuery()
  const catalog = useCatalogQuery()
  const [creating, setCreating] = useState(false)
  const rows = list.currentData?.data ?? []
  const variants = catalog.data?.variants
  return <>
    <PageTitle title="Gestión de especialistas lingüísticos" description="Consulta la carga de revisión y gestiona la asignación de colaboradores."
      action={<button className="button primary" onClick={() => setCreating(true)}>＋ Agregar especialista</button>} />
    <QueryState loading={summary.isLoading} error={summary.error} retry={summary.refetch}>
      {summary.data && <KPIs values={[
        { label: 'Especialistas', value: summary.data.specialists, icon: '◎' },
        { label: 'Especialistas activos', value: summary.data.activeSpecialists, tone: 'positive', icon: '✓' },
        { label: 'Pendientes de revisión', value: summary.data.pendingReview, tone: 'warning', icon: '◷' },
        { label: 'Tomas validadas', value: summary.data.validatedTakes, icon: '✓' },
      ]} />}
    </QueryState>
    <section className="card table-card" aria-label="Directorio de especialistas">
      <div className="toolbar">
        <label className="search">Buscar especialista<input type="search" placeholder="Nombre, correo o institución" value={filters.search}
          onChange={(event) => dispatch(changeSpecialistFilters({ search: event.target.value }))} /></label>
        <StatusFilter value={filters.status} onChange={(status) => dispatch(changeSpecialistFilters({ status }))} />
        <button className="button text-button" onClick={() => dispatch(clearSpecialistFilters())}>Restablecer filtros</button>
        <div className="chips" role="group" aria-label="Filtrar por variante">
          {[{ code: '', label: 'Todas las variantes' }, ...variants ?? []].map(({ code, label }) =>
            <button key={code} type="button" className="chip" aria-pressed={filters.variant === code}
              onClick={() => dispatch(changeSpecialistFilters({ variant: code }))}>{label}</button>,
          )}
        </div>
        {catalog.error && <QueryState error={catalog.error} retry={catalog.refetch}>{null}</QueryState>}
      </div>
      <QueryState loading={list.isFetching && !list.currentData} error={list.error} retry={list.refetch} empty={!rows.length}>
        <div className="table-scroll"><table>
          <thead><tr><th>Especialista</th><th>Correo institucional</th><th>Estado</th><th>Variantes asignadas</th>
            <th>Colaboradores</th><th>Pendientes</th><th>Revisadas</th></tr></thead>
          <tbody>{rows.map((item) => <tr key={item.id}>
            <td><div className="person"><Avatar name={item.name} /><div>
              <Link className="person-link" to={`/especialistas/${item.id}`}>{item.name}</Link><small>{item.institution}</small>
            </div></div></td>
            <td>{item.email}</td><td><StatusBadge status={item.status} /></td>
            <td><div className="tags">{item.variantCodes.map((code) => <VariantTag key={code} code={code} variants={variants} />)}</div></td>
            <td className="number">{count.format(item.contributorCount)}</td>
            <td className="number">{count.format(item.pendingReviews)}</td><td className="number">{count.format(item.reviewedTakes)}</td>
          </tr>)}</tbody>
        </table></div>
        <p className="table-footer">{count.format(rows.length)} especialistas</p>
      </QueryState>
    </section>
    {creating && <SpecialistForm onClose={() => setCreating(false)} />}
  </>
}
