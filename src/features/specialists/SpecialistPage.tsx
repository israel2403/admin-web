import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { isNotFound, useCatalogQuery } from '../../app/api'
import { Avatar, KPIs, PageTitle, QueryState, StatusBadge, VariantTag } from '../../components/common'
import { count, formatDate } from '../../components/format'
import { useUnassignSpecialistMutation } from '../contributors/contributors.api'
import { AssignmentDialog } from './AssignmentDialog'
import { Phones } from '../phones/Phones'
import { useSpecialistQuery } from './specialists.api'

export function SpecialistPage() {
  const { id = '' } = useParams()
  const query = useSpecialistQuery(id, { skip: !id })
  const { data: catalog } = useCatalogQuery()
  const [removing, removal] = useUnassignSpecialistMutation()
  const [assigning, setAssigning] = useState(false)
  const item = query.currentData
  if (isNotFound(query.error)) return <><h1>Especialista no encontrado</h1><Link to="/especialistas">Volver a especialistas</Link></>
  return <QueryState loading={query.isFetching && !item} error={query.error} retry={query.refetch}>
    {item && <>
      <Link className="back-link" to="/especialistas">← Especialistas</Link>
      <section className="card profile" aria-label="Ficha del especialista">
        <div className="person profile-person"><Avatar name={item.name} /><PageTitle title={item.name} description={item.institution} /></div>
        <StatusBadge status={item.status} />
        <dl className="profile-info">
          <div><dt>Correo institucional</dt><dd>{item.email}</dd></div>
          <div><dt>Fecha de registro</dt><dd>{formatDate(item.createdAt)}</dd></div>
          <div><dt>Variantes asignadas</dt><dd className="tags">{item.variantCodes.map((code) =>
            <VariantTag key={code} code={code} variants={catalog?.variants} />,
          )}</dd></div>
        </dl>
      </section>
      <KPIs values={[
        { label: 'Colaboradores asignados', value: item.contributorCount, icon: '◎' },
        { label: 'Pendientes de revisión', value: item.pendingReviews, tone: 'warning', icon: '◷' },
        { label: 'Tomas revisadas', value: item.reviewedTakes, tone: 'positive', icon: '✓' },
      ]} />
      <section className="card table-card" aria-labelledby="assigned-title">
        <div className="card-heading"><h2 id="assigned-title">Colaboradores asignados</h2>
          <button className="button primary" onClick={() => setAssigning(true)} disabled={item.status !== 'ACTIVE'}>＋ Asignar colaboradores</button>
        </div>
        {item.status !== 'ACTIVE' && <p className="notice">Solo los especialistas activos pueden recibir colaboradores.</p>}
        <QueryState empty={!item.contributors.length}>
          <div className="table-scroll"><table>
            <thead><tr><th>Colaborador</th><th>Comunidad</th><th>Variante</th><th>Estado</th><th>Donaciones</th><th>Acciones</th></tr></thead>
            <tbody>{item.contributors.map((contributor) => <tr key={contributor.id}>
              <td><strong>{contributor.name}</strong><small>{contributor.alias}</small></td>
              <td>{contributor.community}</td><td><VariantTag code={contributor.variantCode} variants={catalog?.variants} /></td>
              <td><StatusBadge status={contributor.status} /></td><td className="number">{count.format(contributor.contributions)}</td>
              <td><button className="button text-button danger" aria-label={`Quitar a ${contributor.name}`}
                disabled={removal.isLoading} onClick={() => { void removing(contributor.id) }}>Quitar</button></td>
            </tr>)}</tbody>
          </table></div>
        </QueryState>
      </section>
      <Phones key={item.id} userId={item.id} />
      {assigning && <AssignmentDialog specialist={item} variants={catalog?.variants} onClose={() => setAssigning(false)} />}
    </>}
  </QueryState>
}
