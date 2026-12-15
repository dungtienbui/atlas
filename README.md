# Atlas

Personal project – Map-centric discovery platform. The MVP focuses on Vietnam, starting with Ho Chi Minh City.

| Folder | Stack |
| --- | --- |
| `backend/` | Laravel 13 REST API (PHP ≥ 8.3), MySQL |
| `frontend/` | React 19 + TypeScript + Vite 8, Tailwind CSS 4, TanStack Query |
| `docs/api/openapi.yaml` | OpenAPI contract for the API |

## Requirements

- PHP ≥ 8.3 with extensions `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `fileinfo`, `curl`, `bcmath` (and `pdo_sqlite` for the test suite)
- Composer 2
- Node.js ≥ 20.19 (or ≥ 22.12) and npm
- MySQL 8 server running locally

## 1. Database

Create a database and a user for Atlas (change the password):

```sql
CREATE DATABASE atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'atlas'@'localhost' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON atlas.* TO 'atlas'@'localhost';
```

No migrations are needed for the health check. Database migrations are added in a later work item.

## 2. Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# edit .env: set DB_PASSWORD (and DB_* if different)
php artisan serve            # http://localhost:8000
```

Check it:

```bash
curl http://localhost:8000/api/v1/health
# 200 {"data":{"status":"ok","database":"ok"}}
# 503 {"message":"Database unreachable."} when MySQL is not reachable
```

`FRONTEND_URL` in `backend/.env` is the origin allowed by CORS (default `http://localhost:5173`).

## 3. Frontend

```bash
cd frontend
npm install
cp .env.example .env         # VITE_API_BASE_URL=http://localhost:8000/api/v1
npm run dev                  # http://localhost:5173
```

The home page is the Explore map: a full-screen map of Vietnam (React-Leaflet) with a floating panel on desktop and a bottom sheet on mobile. The panel also shows the API and database status from `GET /api/v1/health`.

### Map tiles

Tile URL and attribution come from `frontend/.env` (Architecture Specification v1.0, section 12.1):

| Variable | Purpose |
| --- | --- |
| `VITE_MAP_TILE_URL` | Tile URL template, e.g. `https://{s}.example.com/{z}/{x}/{y}.png` |
| `VITE_MAP_TILE_ATTRIBUTION` | Attribution HTML required by the provider, always shown on the map |

Set both or neither. With neither, the app uses the public OpenStreetMap tiles, which are for local development only. Deployments use CARTO Voyager raster tiles with a CARTO API key (attribution "© OpenStreetMap contributors © CARTO"); never commit the key. Free CARTO usage is 1 million tile requests per month for commercial use.

## Verification commands

| App | Command | What it checks |
| --- | --- | --- |
| backend | `php artisan test` | Feature and unit tests (uses in-memory SQLite) |
| backend | `./vendor/bin/pint --test` | PHP code style |
| frontend | `npm run lint` | ESLint (`eslint.config.js`: typescript-eslint, React Hooks, React Refresh) |
| frontend | `npm run typecheck` | TypeScript 7 (`tsc -b`) |
| frontend | `npm run test` | Unit tests with Vitest (`src/**/*.test.ts`) |
| frontend | `npm run build` | Type check and production build |

Run all of them before opening a pull request. There is no CI workflow yet; the checks are run locally.

### TypeScript versions in the frontend

TypeScript 7 has no JavaScript API yet, so typescript-eslint cannot use it. The frontend therefore installs two packages, as recommended in the TypeScript 7.0 release notes:

- `typescript` is an alias of `@typescript/typescript6` (TypeScript 6.0 API), used only by ESLint.
- `@typescript/native` is an alias of `typescript@7`, which provides the `tsc` command used by `typecheck` and `build`.

Remove the alias once typescript-eslint supports TypeScript 7.

## API conventions

- All endpoints live under `/api/v1` and return JSON.
- Success: `{ "data": ..., "meta": ... }` (`meta` only when needed).
- Errors use Laravel's default format: `{ "message": "...", "errors": { "field": ["..."] } }`.
- The contract is `docs/api/openapi.yaml`.
