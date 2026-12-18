# admin-web

Administration console for the Náhuatl–Spanish corpus (Tepetl). The administrator reviews
statistics, registers specialists and contributors, and assigns each contributor to one
specialist. The API is [admin-api](https://github.com/israel2403/admin-api).

## Screens

| Route | Purpose |
|---|---|
| `/estadisticas` | Totals, takes received vs validated per week, recordings by variant and category, specialist workload |
| `/especialistas` | Specialist list, search and filters, "Agregar especialista" |
| `/especialistas/:id` | Profile, assigned contributors, "Asignar colaboradores" (unassigned contributors of the specialist's variants) |
| `/usuarios` | Contributor directory, "Registrar usuario", specialist selector per row |

Sign-in uses identity-service and requires the ADMIN role. Routes in this table are relative to /admin/.

## Stack

React 19, Vite 8, TypeScript, Redux Toolkit 2 with RTK Query, React Router 8, Recharts 3,
Vitest with Testing Library. Plus Jakarta Sans is served locally (SIL OFL, `public/fonts`).

### Redux Toolkit as the NgRx equivalent

| NgRx | Here |
|---|---|
| Store | `configureStore` in `src/app/store.ts`, with typed `useAppDispatch` / `useAppSelector` |
| Reducers and actions | `createSlice` (filters per screen, toasts) |
| Selectors | `createSelector` (e.g. active specialists that serve a variant) |
| Effects | `createListenerMiddleware` in `src/app/listeners.ts` (toast after assign, reassign or unassign) |
| Data service | RTK Query (`src/app/api.ts`, each feature adds endpoints with `injectEndpoints`) |

Mutations invalidate the `Specialist`, `Contributor` and `Analytics` tags, so lists and
charts refresh after an assignment.

## API contract

RTK Query sends JSON:API 1.1 requests to `/api/v1/admin` with
`Accept: application/vnd.api+json` and the same Content-Type for writes.
`src/app/jsonapi.ts` translates resources into the screen view models, resolves
specialist names and assigned contributors from `included`, and reads error details.

The catalog uses `GET /variants` and `GET /categories`. Lists use bracketed
filters (such as `filter[search]` and `filter[specialist]`).
The contributor list requests `include=specialist`, and the specialist profile
requests `include=contributors`. Registrations send a typed resource document.
Assignments use `PATCH /contributors/:id/relationships/specialist` and bulk
assignments use `POST /specialists/:id/relationships/contributors`. A null
relationship unassigns the contributor. Bulk errors use pointers to identify
which selected contributor failed.

## Development

```sh
npm ci
npm run dev        # http://localhost:5173/admin/, admin API is proxied to http://127.0.0.1:3000
npm run lint && npm test && npm run build
```

Run admin-api locally (`npm run start:dev`) for real data; the tests mock HTTP.

## Container and CI

- `Dockerfile` runs lint, tests and the build, then serves `dist/` with unprivileged nginx on
  port 8080. nginx forwards `/api/v1/admin/` to `API_UPSTREAM` (resolved per request) and sets
  CSP and other security headers on every response. `/healthz` is the probe.
- Pull requests run `.github/workflows/checks.yml`.
- Jenkins (`Jenkinsfile`, multibranch job `admin-web-ci`) builds every branch: Trivy source scan,
  image build, Trivy image scan and `ci/smoke-test.sh`. On `main` it pushes
  `israelhf24/admin-web:sha-<commit>-build-<n>` and starts `staging/admin-web-promote`
  (`Jenkinsfile.staging`), which deploys the digest to the `admin-staging` namespace and rolls
  back if the rollout fails.

## Open the staging console

admin-web runs in the `admin-staging` namespace on rocky with no public route until the
ADMIN login exists. From a workstation, in two terminals:

```sh
ssh -N -L 127.0.0.1:8088:127.0.0.1:8088 rocky
ssh rocky 'sudo -n /usr/local/bin/k3s kubectl -n admin-staging port-forward svc/admin-web 8088:80'
```

Then open `http://127.0.0.1:8088/`.

## Administration sign-in

The SPA is served at `/admin/`, with the API mounted at `/api/v1/admin`.
Configure nginx with `API_UPSTREAM` (admin-api origin) and
`IDENTITY_UPSTREAM` (identity-service origin). Vite proxies the session paths
to `IDENTITY_UPSTREAM` (default localhost:8080) in development.

An identity account with the ADMIN role is required. Tokens are held in
memory; reloading the page requires signing in again. Sign-out revokes the
refresh session and clears the local application state.
