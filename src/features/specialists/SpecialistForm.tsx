import { useState } from 'react'
import type { FormEvent } from 'react'
import { errorMessage, useCatalogQuery } from '../../app/api'
import { FormError, FormFooter, Modal, QueryState } from '../../components/common'
import { validEmail } from '../../components/format'
import { useRegistration } from '../../app/registration'

export function SpecialistForm({ onClose }: { onClose: () => void }) {
  const catalog = useCatalogQuery()
  const { register, busy } = useRegistration('specialists')
  const [selected, setSelected] = useState<string[]>([])
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const institution = String(form.get('institution') ?? '').trim()
    const password = String(form.get('password') ?? '')
    setError('')
    if (name.length < 3 || name.length > 120) return setError('El nombre debe tener entre 3 y 120 caracteres.')
    if (!validEmail(email)) return setError('Ingresa un correo electrónico válido.')
    if (!institution) return setError('Ingresa la institución.')
    if (!selected.length || selected.some((code) => !catalog.data?.variants.some((variant) => variant.code === code))) {
      return setError('Selecciona al menos una variante del catálogo.')
    }
    if (!password) return setError('Ingresa una contraseña.')
    const passwordField = event.currentTarget.elements.namedItem('password') as HTMLInputElement
    passwordField.value = ''
    try {
      await register({ name, email, password, institution, variantCodes: selected })
      onClose()
    } catch (failure) { setError(errorMessage(failure)) }
  }
  return <Modal title="Agregar especialista" onClose={onClose}>
    <form noValidate onSubmit={submit}>
      <div className="form-fields">
        <label>Nombre completo<input name="name" autoFocus required minLength={3} maxLength={120} /></label>
        <label>Correo institucional<input name="email" type="email" required /></label>
        <label>Contraseña<input name="password" type="password" autoComplete="new-password" required /></label>
        <label>Institución<input name="institution" required /></label>
        <fieldset><legend>Variantes asignadas</legend>
          <QueryState loading={catalog.isLoading} error={catalog.error} retry={catalog.refetch} empty={!catalog.data?.variants.length}>
            <div className="checkbox-grid">{catalog.data?.variants.map(({ code, label }) =>
              <label key={code} className="check"><input type="checkbox" checked={selected.includes(code)}
                onChange={(event) => setSelected(event.target.checked ? [...selected, code] : selected.filter((item) => item !== code))} />
              {label}</label>,
            )}</div>
          </QueryState>
        </fieldset>
        <FormError message={error} />
      </div>
      <FormFooter onClose={onClose} busy={busy} submit="Registrar especialista" />
    </form>
  </Modal>
}
