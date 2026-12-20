import { useEffect, useRef, useState, type FormEvent } from 'react'
import { FormError, FormFooter, Modal, QueryState, StatusBadge } from '../../components/common'
import { usePhonesQuery, useReleasePhoneMutation, type Phone } from './phones.api'

const reasons = { SIGNED_OUT: 'Cerró sesión', RELEASE_CODE: 'Código de liberación', ADMIN: 'Liberado por un administrador', REPLACED: 'Reemplazado por otro teléfono' }
const dateTime = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/Mexico_City' })
const format = (value: string) => dateTime.format(new Date(value))

function UploadDeadline({ until }: { until: string }) {
  const deadline = Date.parse(until)
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    if (!(deadline > now)) return
    // Browser timers are limited to a signed 32-bit delay.
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(deadline - Date.now(), 2_147_483_647))
    return () => window.clearTimeout(timer)
  }, [deadline, now])
  return deadline > now ? <p>Puede enviar grabaciones pendientes hasta {format(until)}</p> : null
}

export function Phones({ userId }: { userId: string }) {
  const query = usePhonesQuery(userId, { refetchOnMountOrArgChange: true })
  const [selected, setSelected] = useState<Phone>()
  const [message, setMessage] = useState('')
  const phones = query.currentData?.data ?? []
  return <section className="card table-card" aria-label="Teléfonos">
    <div className="card-heading"><h2>Teléfonos</h2></div>
    {message && <p className="notice" role="status">{message}</p>}
    <QueryState loading={query.isFetching && !query.currentData} error={query.isError} retry={query.refetch} empty={!phones.length}>
      {phones.map((phone) => {
        const { name, status, lastSeenAt, pendingUploads, releasedAt, releaseReason, uploadsUntil } = phone.attributes
        return <div className="phone-row" key={phone.id}>
          <div>
            <strong>{name}</strong> {status === 'RELEASED' ? <span className="status">Liberado</span> : <StatusBadge status={status} />}
            <p>Último contacto: {lastSeenAt ? format(lastSeenAt) : 'Sin contacto'}</p>
            <p>{pendingUploads} {pendingUploads === 1 ? 'grabación sin enviar' : 'grabaciones sin enviar'}</p>
            {status === 'RELEASED' && <>
              <p>{releaseReason && reasons[releaseReason]}{releasedAt && ' · ' + format(releasedAt)}</p>
              {uploadsUntil && <UploadDeadline key={uploadsUntil} until={uploadsUntil} />}
            </>}
          </div>
          {status === 'ACTIVE' && <button className="button secondary danger" disabled={query.isFetching}
            onClick={() => { setMessage(''); setSelected(phone) }}>Liberar teléfono</button>}
        </div>
      })}
    </QueryState>
    {selected && <ReleaseDialog phone={selected} userId={userId} onClose={() => setSelected(undefined)}
      onResult={(text) => { setSelected(undefined); setMessage(text) }} />}
  </section>
}

function ReleaseDialog({ phone, userId, onClose, onResult }: {
  phone: Phone; userId: string; onClose: () => void; onResult: (text: string) => void
}) {
  const [note, setNote] = useState('')
  const [stolen, setStolen] = useState(false)
  const [release, result] = useReleasePhoneMutation()
  const input = useRef<HTMLTextAreaElement>(null)
  useEffect(() => { input.current?.focus() }, [])
  const length = Array.from(note.trim()).length
  const invalid = length < 3 || length > 500
  const close = () => { if (!result.isLoading) onClose() }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (invalid || result.isLoading) return
    const response = await release({ userId, id: phone.id, releaseNote: note.trim(), keepUploads: !stolen })
    if (!response.error) onResult('Teléfono liberado.')
    else if ('status' in response.error && response.error.status === 409) onResult('Este teléfono ya estaba liberado.')
  }

  return <Modal title="Liberar teléfono" onClose={close}>
    <form onSubmit={submit}>
      <div className="form-fields">
        <strong>{phone.attributes.name}</strong>
        <p aria-live="polite">{stolen
          ? 'La persona podrá iniciar sesión en otro teléfono. Lo que quede guardado en este teléfono ya no se podrá enviar.'
          : 'La persona podrá iniciar sesión en otro teléfono. Las grabaciones que sigan en este teléfono se enviarán cuando tenga conexión.'}</p>
        <label>Motivo<textarea ref={input} required rows={3} placeholder="Teléfono perdido" value={note}
          aria-describedby="note-help" disabled={result.isLoading} onChange={(event) => setNote(event.target.value)} /></label>
        <small id="note-help">De 3 a 500 caracteres ({length}/500)</small>
        <label className="check"><input type="checkbox" checked={stolen} disabled={result.isLoading}
          onChange={(event) => setStolen(event.target.checked)} />El teléfono fue robado (no enviará lo que tenga guardado)</label>
        <FormError message={result.isError ? 'No se pudo liberar el teléfono. Intenta de nuevo.' : ''} />
      </div>
      <FormFooter onClose={close} busy={result.isLoading} disabled={invalid} submit="Liberar" />
    </form>
  </Modal>
}
