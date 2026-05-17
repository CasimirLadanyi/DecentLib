# DecentLib

DecentLib is a decentralized neighborhood library platform monorepo.

## Monorepo structure

```text
/apps
  /web        -> MVP web application (catalog + ISBN registration + search)
  /mobile     -> Mobile app placeholder for phase 2

/services
  /api        -> Backend API placeholder
  /database   -> Database schema and migration placeholder
  /auth       -> Authentication service placeholder

/packages
  /shared-ui
  /shared-types
  /utils
```

## MVP scope (phase 1)

- Trust-based, no-account mode
- Register books by ISBN lookup (with manual fallback)
- Camera-based ISBN scan (when browser supports BarcodeDetector)
- Searchable shared community catalog
- Responsive modern web UI

## Run the MVP web app

```bash
npm install
npm run dev:web
```

## Run tests

```bash
npm run test --workspace @decentlib/utils
```
