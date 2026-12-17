import { useId } from 'react'
import type { ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { KPIs, PageTitle, QueryState } from '../../components/common'
import { count } from '../../components/format'
import { useByCategoryQuery, useBySpecialistQuery, useByVariantQuery, useSummaryQuery, useWeeklyQuery } from './analytics.api'

const palette = ['var(--primary)', 'var(--secondary)', 'var(--secondary-container)', 'var(--surface-dim)']
const weekFormat = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function ChartCard({ title, caption, className = '', children }: {
  title: string; caption: string; className?: string; children: ReactNode
}) {
  const id = useId()
  return <section className={`card chart-card ${className}`} aria-labelledby={id}>
    <h2 id={id}>{title}</h2><p className="muted">{caption}</p>{children}
  </section>
}

// Legend labels use the text color; the light series colors are unreadable as text.
const legendText = (value: string) => <span style={{ color: 'var(--on-surface)' }}>{value}</span>

export function AnalyticsPage() {
  const summary = useSummaryQuery()
  const weeks = useWeeklyQuery(8)
  const variants = useByVariantQuery()
  const categories = useByCategoryQuery()
  const specialists = useBySpecialistQuery()
  const stats = summary.data
  const variantsData = variants.data?.data.map((item, index) => ({ ...item, fill: palette[index % palette.length] })) ?? []
  const allVariants = variantsData.reduce((sum, row) => sum + row.contributions, 0)
  const weeklyData = weeks.data?.data.map((row) => ({ ...row, label: weekFormat.format(new Date(row.weekStart)) }))
  return <>
    <PageTitle title="Panel de administración" description="Supervisión operativa y métricas globales del corpus." />
    <QueryState loading={summary.isLoading} error={summary.error} retry={summary.refetch}>
      {stats && <KPIs values={[
        { label: 'Colaboradores', value: stats.contributors, note: `${count.format(stats.activeContributors)} activos`, icon: '◎' },
        { label: 'Especialistas', value: stats.specialists, note: `${count.format(stats.activeSpecialists)} activos`, icon: '◇' },
        { label: 'Donaciones', value: stats.contributions, note: `${count.format(stats.takes)} tomas recibidas`, icon: '▤' },
        { label: 'Pendientes de revisión', value: stats.pendingReview, tone: 'warning', icon: '◷' },
        { label: 'Tomas validadas', value: stats.validatedTakes, tone: 'positive', icon: '✓' },
        { label: 'Tomas rechazadas', value: stats.rejectedTakes, tone: 'danger', icon: '×' },
        { label: 'Correcciones solicitadas', value: stats.correctionsRequested, tone: 'warning', icon: '↻' },
        { label: 'Sin especialista', value: stats.unassignedContributors, icon: '○' },
      ]} />}
    </QueryState>
    <div className="chart-grid">
      <ChartCard title="Recepción de registros por semana" caption="Tomas recibidas y validadas en las últimas 8 semanas (3 tomas por donación)." className="wide">
        <QueryState loading={weeks.isLoading} error={weeks.error} retry={weeks.refetch} empty={!weeklyData?.length}>
          <ResponsiveContainer width="100%" height={290} initialDimension={{ width: 580, height: 290 }}>
            <BarChart title="Tomas recibidas y validadas por semana" data={weeklyData} margin={{ top: 8, right: 8, left: -22 }}>
              <CartesianGrid vertical={false} stroke="var(--surface-high)" strokeDasharray="3 3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} /><YAxis allowDecimals={false} tickLine={false} axisLine={false} />
              <Tooltip /><Legend formatter={legendText} />
              <Bar dataKey="received" name="Recibidas" fill="var(--secondary-container)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              <Bar dataKey="validated" name="Validadas" fill="var(--primary)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </QueryState>
      </ChartCard>
      <ChartCard title="Variantes declaradas" caption="Distribución de donaciones por variante.">
        <QueryState loading={variants.isLoading} error={variants.error} retry={variants.refetch} empty={!allVariants}>
          <div className="donut">
            <ResponsiveContainer width="100%" height={176} initialDimension={{ width: 300, height: 176 }}>
              <PieChart title="Proporción de donaciones por variante">
                <Pie data={variantsData} dataKey="contributions" nameKey="label" innerRadius="64%" outerRadius="91%"
                  stroke="var(--white)" isAnimationActive={false} /><Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-total"><strong>{count.format(allVariants)}</strong><small>Donaciones</small></div>
          </div>
          <ul className="legend">{variantsData.map((item) => <li key={item.code}>
            <span className="swatch" style={{ backgroundColor: item.fill }} /><span>{item.label}</span><strong>{count.format(item.contributions)}</strong>
          </li>)}</ul>
        </QueryState>
      </ChartCard>
      <ChartCard title="Categorías lingüísticas" caption="Donaciones registradas en cada categoría.">
        <QueryState loading={categories.isLoading} error={categories.error} retry={categories.refetch} empty={!categories.data?.data.length}>
          <ResponsiveContainer width="100%" height={280} initialDimension={{ width: 460, height: 280 }}>
            <BarChart title="Donaciones por categoría lingüística" layout="vertical" data={categories.data?.data} margin={{ right: 20 }}>
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="label" width={117} tickLine={false} axisLine={false} />
              <Tooltip /><Bar dataKey="contributions" name="Donaciones" fill="var(--primary-container)" radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </QueryState>
      </ChartCard>
      <ChartCard title="Carga de especialistas" caption="Tomas revisadas y pendientes de revisión por especialista.">
        <QueryState loading={specialists.isLoading} error={specialists.error} retry={specialists.refetch} empty={!specialists.data?.data.length}>
          <ResponsiveContainer width="100%" height={Math.max(280, (specialists.data?.data.length ?? 0) * 37 + 40)}
            initialDimension={{ width: 460, height: 280 }}>
            <BarChart title="Carga de revisión por especialista" layout="vertical" data={specialists.data?.data} margin={{ right: 20 }}>
              <XAxis type="number" allowDecimals={false} tickLine={false} axisLine={false} />
              <YAxis type="category" dataKey="name" width={158} tickLine={false} axisLine={false} />
              <Tooltip /><Legend formatter={legendText} />
              <Bar dataKey="reviewedTakes" stackId="workload" name="Revisadas" fill="var(--primary)" isAnimationActive={false} />
              <Bar dataKey="pendingReviews" stackId="workload" name="Pendientes" fill="var(--warning-light)" radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </QueryState>
      </ChartCard>
    </div>
  </>
}
