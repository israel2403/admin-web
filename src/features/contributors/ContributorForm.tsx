import { useState } from 'react'
import type { FormEvent } from 'react'
import { errorMessage, useCatalogQuery } from '../../app/api'
import type { Gender } from '../../app/contracts'
import { FormError, FormFooter, Modal, QueryState } from '../../components/common'
import { validEmail } from '../../components/format'
import { useRegistration } from '../../app/registration'

const genders: Record<Gender, string> = { F: 'Femenino', M: 'Masculino', X: 'Otro', NA: 'Prefiero no responder' }

export function ContributorForm({ onClose }: { onClose: () => void }) {
  const catalog = useCatalogQuery()
  const { register, busy } = useRegistration('contributors')
  const [error, setError] = useState('')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const read = (field: string) => String(form.get(field) ?? '').trim()
    const name = read('name')
    const email = read('email')
    const community = read('community')
    const variantCode = read('variantCode')
    const age = read('ageYears')
    const ageYears = age ? Number(age) : undefined
    const gender = read('gender') as Gender | ''
    const password = String(form.get('password') ?? '')
    setError('')
    if (!name) return setError('Ingresa el nombre.')
    if (!validEmail(email)) return setError('Ingresa un correo electrónico válido.')
    if (!community) return setError('Ingresa la comunidad.')
    if (!catalog.data?.variants.some(({code}) => code === variantCode)) return setError('Selecciona una variante del catálogo.')
    if (ageYears !== undefined && (!Number.isInteger(ageYears) || ageYears < 0 || ageYears > 120)) {
      return setError('La edad debe ser un número entero entre 0 y 120.')
    }
    if (!password) return setError('Ingresa una contraseña.')
    const passwordField = event.currentTarget.elements.namedItem('password') as HTMLInputElement
    passwordField.value = ''
    try {
      await register({ name, email, password, community, variantCode, ageYears, gender: gender || undefined })
      onClose()
    } catch (failure) { setError(errorMessage(failure)) }
  }
  return <Modal title="Registrar usuario" onClose={onClose}>
    <form noValidate onSubmit={submit}>
      <div className="form-fields">
        <label>Nombre completo<input name="name" required autoFocus /></label>
        <label>Correo electrónico<input name="email" type="email" required /></label>
        <label>Contraseña<input name="password" type="password" autoComplete="new-password" required /></label>
        <label>Comunidad<input name="community" required /></label>
        <QueryState loading={catalog.isLoading} error={catalog.error} retry={catalog.refetch} empty={!catalog.data?.variants.length}>
          <label>Variante<select name="variantCode" defaultValue="" required><option value="">Selecciona una variante</option>
            {catalog.data?.variants.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
          </select></label>
        </QueryState>
        <div className="form-row">
          <label>Edad (opcional)<input name="ageYears" type="number" min={0} max={120} step={1} /></label>
          <label>Género (opcional)<select name="gender" defaultValue=""><option value="">Sin indicar</option>
            {Object.entries(genders).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
          </select></label>
        </div>
        <FormError message={error} />
      </div>
      <FormFooter onClose={onClose} busy={busy} submit="Guardar usuario" />
    </form>
  </Modal>
}
