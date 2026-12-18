import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import type { Status, Variant } from '../app/contracts'
import { count, statusNames } from './format'
import { errorMessage } from '../app/api'

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status status-${status.toLowerCase()}`}>{statusNames[status]}</span>
}

export function VariantTag({ code, variants }: { code: string; variants?: Variant[] }) {
  return <span className="variant-tag">{variants?.find((item) => item.code === code)?.label ?? (code || 'Sin variante registrada')}</span>
}

export function StatusFilter({ value, onChange }: { value: Status | ''; onChange: (value: Status | '') => void }) {
  return <label>Estado<select value={value} onChange={(event) => onChange(event.target.value as Status | '')}>
    <option value="">Todos los estados</option>
    {Object.entries(statusNames).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
  </select></label>
}

export function VariantFilter({ value, onChange, variants }: {
  value: string; onChange: (value: string) => void; variants?: Variant[]
}) {
  return <label>Variante<select value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">Todas las variantes</option>
    {variants?.map((variant) => <option key={variant.code} value={variant.code}>{variant.label}</option>)}
  </select></label>
}

export function PageTitle({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-title"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>
}

export function KPIs({ values }: {
  values: { label: string; value: number; note?: string; tone?: 'positive' | 'warning' | 'danger'; icon?: string }[]
}) {
  return <dl className="kpis">{values.map(({ label, value, note, tone, icon }) =>
    <div key={label} className={`kpi ${tone ?? ''}`}>
      <dt>{label}</dt><dd>{count.format(value)}</dd>
      {note && <div className="kpi-note">{note}</div>}{icon && <span className="kpi-icon" aria-hidden="true">{icon}</span>}
    </div>,
  )}</dl>
}

export function QueryState({ loading, error, empty, retry, children }: {
  loading?: boolean; error?: unknown; empty?: boolean; retry?: () => void; children: ReactNode
}) {
  if (loading) return <p className="notice" role="status">Cargando…</p>
  if (error) return <div className="notice error" role="alert">{errorMessage(error, 'No se pudieron cargar los datos.')}
    {retry && <button className="button secondary" onClick={retry}>Reintentar</button>}</div>
  if (empty) return <p className="notice">No hay resultados.</p>
  return children
}

export function Avatar({ name }: { name: string }) {
  // Skip academic titles ("Dra.", "Mtro.", "Lic.") so "Dra. Lucía Cuauhtle" shows "LC".
  const words = name.trim().split(/\s+/).filter((word) => !word.endsWith('.'))
  const initials = (words.length ? words : [name]).slice(0, 2).map((word) => word[0]?.toUpperCase()).join('')
  return <span className="avatar" aria-hidden="true">{initials}</span>
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const element = dialog.current
    const trigger = document.activeElement
    element?.showModal()
    return () => {
      if (element?.open) element.close()
      if (trigger instanceof HTMLElement) trigger.focus()
    }
  }, [])
  return <dialog ref={dialog} aria-labelledby={titleId} onCancel={(event) => { event.preventDefault(); onClose() }}>
    <div className="dialog-heading"><h2 id={titleId}>{title}</h2><button type="button" className="button secondary icon-button"
      aria-label="Cerrar diálogo" onClick={onClose}>×</button></div>
    {children}
  </dialog>
}

export function FormFooter({ onClose, busy, disabled, submit }: {
  onClose: () => void; busy: boolean; disabled?: boolean; submit: string
}) {
  return <div className="dialog-footer">
    <button className="button secondary" type="button" onClick={onClose}>Cancelar</button>
    <button className="button primary" type="submit" disabled={busy || disabled}>{busy ? 'Guardando…' : submit}</button>
  </div>
}

export function FormError({ message }: { message: string }) {
  return message && <p className="notice error" role="alert">{message}</p>
}
