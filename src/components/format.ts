import type { Status } from '../app/contracts'

export const count = new Intl.NumberFormat('es-MX')
export const date = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeZone: 'America/Mexico_City' })
export function formatDate(value: string) { return date.format(new Date(value)) }
export const statusNames: Record<Status, string> = { ACTIVE: 'Activo', INVITED: 'Invitación pendiente', INACTIVE: 'Inactivo' }

export const validEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
