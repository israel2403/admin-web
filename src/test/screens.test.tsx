import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Provider } from 'react-redux'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppRoutes } from '../App'
import { authenticated } from '../app/auth'
import { makeStore } from '../app/store'
import { adminToken, contributor, contributorResource, failure, json, list, mockApi, specialist, specialistResource } from './fixtures'

function renderPage(path: string) {
  const store = makeStore()
  store.dispatch(authenticated({ accessToken: adminToken, refreshToken: 'refresh-fixture' }))
  render(<Provider store={store}><MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter></Provider>)
  return userEvent.setup()
}

describe('Pantallas del panel', () => {
  it('muestra las donaciones y los cuatro gráficos, y permite reintentar una consulta', async () => {
    let failures = 0
    mockApi((_request, path) => path === '/analytics/weekly' && failures++ === 0
      ? json({ errors: [failure('UNSUPPORTED_QUERY_PARAMETER', 'No se pudo leer esta semana.', 400)] }, 400) : undefined)
    const user = renderPage('/estadisticas')
    expect(await screen.findByRole('heading', { name: 'Panel de administración' })).toBeVisible()
    const weekly = screen.getByRole('region', { name: 'Recepción de registros por semana' })
    expect(await within(weekly).findByRole('alert')).toHaveTextContent('No se pudo leer esta semana.')
    await user.click(within(weekly).getByRole('button', { name: 'Reintentar' }))
    await waitFor(() => expect(within(weekly).queryByRole('alert')).not.toBeInTheDocument())
    expect(screen.getByRole('region', { name: 'Variantes declaradas' })).toBeVisible()
    expect(screen.getByRole('region', { name: 'Categorías lingüísticas' })).toBeVisible()
    expect(screen.getByRole('region', { name: 'Carga de especialistas' })).toBeVisible()
    expect(await screen.findAllByText('42')).not.toHaveLength(0)
  })

  it('valida y registra un especialista, refresca la lista y devuelve el foco', async () => {
    const bodies: unknown[] = []
    const newName = 'Especialista nueva de prueba'
    mockApi(async (request, path) => {
      if (path !== '/specialists') return undefined
      if (request.method === 'POST') {
        bodies.push(await request.json())
        return json({ data: specialistResource({ ...specialist, name: newName, status: 'INVITED' }) }, 201)
      }
      return bodies.length ? json(list([specialistResource({ ...specialist, name: newName, status: 'INVITED' })])) : undefined
    })
    const user = renderPage('/especialistas')
    expect(await screen.findByRole('link', { name: specialist.name })).toBeVisible()
    const trigger = screen.getByRole('button', { name: /Agregar especialista/ })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog', { name: 'Agregar especialista' })
    await user.click(within(dialog).getByRole('button', { name: 'Registrar especialista' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('entre 3 y 120')
    await user.type(within(dialog).getByLabelText('Nombre completo'), newName)
    await user.type(within(dialog).getByLabelText('Correo institucional'), 'new@example.invalid')
    await user.type(within(dialog).getByLabelText('Contraseña'), 'fixture-password')
    await user.type(within(dialog).getByLabelText('Institución'), 'Institución ficticia')
    await user.click(within(dialog).getByLabelText('Zongolica'))
    await user.click(within(dialog).getByRole('button', { name: 'Registrar especialista' }))
    expect(await screen.findByRole('link', { name: newName })).toBeVisible()
    expect(bodies).toEqual([{ data: { type: 'specialists', attributes: { name: newName, email: 'new@example.invalid', password: 'fixture-password', institution: 'Institución ficticia', variantCodes: ['zongolica-ver'] } } }])
    expect(trigger).toHaveFocus()
  })

  it('conserva la selección al buscar y muestra un conflicto de asignación dentro del diálogo', async () => {
    const second = { ...contributor, id: 'b263f748-e759-4251-a51c-cbd18e2f3aba', name: 'Otro colaborador de prueba' }
    const wrongVariant = { ...contributor, id: 'e7b85e96-bcfd-4beb-a596-091905100487', name: 'Variante excluida', variantCode: 'huasteca-hgo' }
    const submissions: unknown[] = []
    mockApi(async (request, path) => {
      if (path === '/contributors') {
        const filters = new URL(request.url).searchParams
        expect(filters.get('filter[unassigned]')).toBe('true')
        return json(list((filters.get('filter[search]') ? [second] : [contributor, second, wrongVariant]).map(contributorResource), []))
      }
      if (path === `/specialists/${specialist.id}/relationships/contributors`) {
        submissions.push(await request.json())
        return json({ errors: [
          failure('INVALID_STATE_TRANSITION', 'La asignación entró en conflicto.', 409, '/data/0'),
          failure('INVALID_STATE_TRANSITION', 'La variante dejó de estar disponible.', 409, '/data/1'),
        ] }, 409)
      }
    })
    const user = renderPage(`/especialistas/${specialist.id}`)
    expect(await screen.findByRole('heading', { name: specialist.name })).toBeVisible()
    const trigger = screen.getByRole('button', { name: /Asignar colaboradores/ })
    await user.click(trigger)
    const dialog = screen.getByRole('dialog')
    expect(await within(dialog).findByText(contributor.name)).toBeVisible()
    expect(within(dialog).queryByText(wrongVariant.name)).not.toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Asignar seleccionados' })).toBeDisabled()
    await user.click(within(dialog).getByRole('checkbox', { name: new RegExp(contributor.name) }))
    await user.type(within(dialog).getByRole('searchbox'), 'Otro')
    await waitFor(() => expect(within(dialog).queryByText(contributor.name)).not.toBeInTheDocument())
    await user.click(await within(dialog).findByRole('checkbox', { name: new RegExp(second.name) }))
    await user.click(within(dialog).getByRole('button', { name: 'Asignar seleccionados' }))
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('La asignación entró en conflicto.')
    expect(within(dialog).getByRole('alert')).toHaveTextContent(`${contributor.name}: La asignación entró en conflicto.`)
    expect(within(dialog).getByRole('alert')).toHaveTextContent(`${second.name}: La variante dejó de estar disponible.`)
    expect(submissions).toEqual([{ data: [
      { type: 'contributors', id: contributor.id }, { type: 'contributors', id: second.id },
    ] }])
    fireEvent(dialog, new Event('cancel', { cancelable: true }))
    expect(dialog).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('muestra usuarios, valida la edad y envía el formulario de registro', async () => {
    const submissions: unknown[] = []
    mockApi(async (request, path) => {
      if (path === '/contributors' && request.method === 'POST') {
        submissions.push(await request.json())
        return json({ errors: [failure('EMAIL_ALREADY_REGISTERED', 'Ese correo ya está registrado.', 409)] }, 409)
      }
      if (path === '/specialists') return json(list([specialistResource(specialist), specialistResource({
        ...specialist, id: 'd8ad7b40-78f4-4d28-abea-8fcd60bcca56', name: 'Especialista inactivo', status: 'INACTIVE',
      })]))
    })
    const user = renderPage('/usuarios')
    expect(await screen.findByText(contributor.alias)).toBeVisible()
    const selector = screen.getByRole('combobox', { name: `Especialista de ${contributor.alias}` })
    expect(within(selector).getByRole('option', { name: specialist.name })).toBeVisible()
    expect(within(selector).queryByRole('option', { name: 'Especialista inactivo' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Registrar usuario/ }))
    const dialog = screen.getByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nombre completo'), 'Usuario ficticio')
    await user.type(within(dialog).getByLabelText('Correo electrónico'), 'new@example.invalid')
    await user.type(within(dialog).getByLabelText('Contraseña'), 'fixture-password')
    await user.type(within(dialog).getByLabelText('Comunidad'), 'Comunidad ficticia')
    await user.selectOptions(within(dialog).getByLabelText('Variante'), 'zongolica-ver')
    const age = within(dialog).getByLabelText(/Edad/)
    await user.type(age, '121')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar usuario' }))
    expect(within(dialog).getByRole('alert')).toHaveTextContent('entre 0 y 120')
    expect(submissions).toHaveLength(0)
    await user.clear(age)
    await user.type(age, '0')
    await user.selectOptions(within(dialog).getByLabelText(/Género/), 'NA')
    await user.click(within(dialog).getByRole('button', { name: 'Guardar usuario' }))
    expect(await within(dialog).findByText('Ese correo ya está registrado.')).toBeVisible()
    expect(submissions).toEqual([{ data: { type: 'contributors', attributes: {
      name: 'Usuario ficticio', email: 'new@example.invalid', password: 'fixture-password', community: 'Comunidad ficticia',
      variantCode: 'zongolica-ver', ageYears: 0, gender: 'NA',
    } } }])
  })

  it('reasigna un usuario desde la fila y refresca el directorio y los indicadores', async () => {
    let stored = contributor
    let summaryRequests = 0
    mockApi(async (request, path) => {
      if (path === '/analytics/summary') summaryRequests++
      if (path === '/contributors') return json(list([contributorResource(stored)], stored.specialistId ? [specialistResource(specialist)] : []))
      if (path === `/contributors/${contributor.id}/relationships/specialist` && request.method === 'PATCH') {
        expect(await request.json()).toEqual({ data: { type: 'specialists', id: specialist.id } })
        stored = { ...stored, specialistId: specialist.id, specialistName: specialist.name }
        return json({ data: { type: 'specialists', id: specialist.id } })
      }
    })
    const user = renderPage('/usuarios')
    const field = await screen.findByRole('combobox', { name: `Especialista de ${contributor.alias}` })
    await user.selectOptions(field, specialist.id)
    expect(await screen.findByText('Se guardó la asignación.')).toBeVisible()
    await waitFor(() => {
      expect(screen.getByRole('combobox', { name: `Especialista de ${contributor.alias}` })).toHaveValue(specialist.id)
      expect(summaryRequests).toBeGreaterThanOrEqual(2)
    })
  })

  it('ofrece una salida cuando el especialista no existe', async () => {
    mockApi()
    renderPage('/especialistas/404')
    expect(await screen.findByRole('heading', { name: 'Especialista no encontrado' })).toBeVisible()
    expect(screen.getByRole('link', { name: 'Volver a especialistas' })).toHaveAttribute('href', '/especialistas')
  })
})
