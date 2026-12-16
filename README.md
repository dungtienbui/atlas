# Atlas

Personal project – Map-centric discovery platform. The MVP focuses on Vietnam, starting with Ho Chi Minh City.

| Folder | Stack |
| --- | --- |
| `backend/` | Laravel 13 REST API (PHP ≥ 8.3), MySQL |
| `frontend_client/` | Public site (map, places, articles, search): React 19 + TypeScript + Vite 8, Tailwind CSS 4, TanStack Query, React-Leaflet |
| `frontend_admin/` | CMS at `/admin`: React 19 + TypeScript + Vite 8, Tailwind CSS 4, TanStack Query |
| `docs/api/openapi.yaml` | OpenAPI contract for the API |

## Requirements

- PHP ≥ 8.3 with extensions `pdo_mysql`, `mbstring`, `openssl`, `tokenizer`, `xml`, `ctype`, `fileinfo`, `curl`, `bcmath` (and `pdo_sqlite` for the test suite)
- Composer 2
- Node.js ≥ 20.19 (or ≥ 22.12) and npm
- MySQL 8 server running locally

## 1. Database

Create a database and a user for Atlas (change the password):

```sql
CREATE DATABASE atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'atlas'@'localhost' IDENTIFIED BY 'change-me';
GRANT ALL PRIVILEGES ON atlas.* TO 'atlas'@'localhost';
```

The collation `utf8mb4_0900_ai_ci` (Database Design 1.0) makes comparisons accent- and case-insensitive, so "Ben Thanh" matches "Bến Thành". `DB_COLLATION` in `backend/.env.example` uses the same value. A database created earlier with `utf8mb4_unicode_ci` can be changed with `ALTER DATABASE atlas CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;` before running the migrations.

## 2. Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# edit .env: set DB_PASSWORD (and DB_* if different)
php artisan migrate --seed   # create the tables and seed data
php artisan serve            # http://localhost:8000
```

Check it:

```bash
curl http://localhost:8000/api/v1/health
# 200 {"data":{"status":"ok","database":"ok"}}
# 503 {"message":"Database unreachable."} when MySQL is not reachable
```

### Public API

Read-only endpoints under `/api/v1` (contract: [`docs/api/openapi.yaml`](docs/api/openapi.yaml)): `regions`, `regions/{slug}`, `regions/{slug}/children`, `regions/{slug}/places`, `places`, `places/{slug}`, `places/{slug}/articles`, `articles/{slug}`, `articles/{slug}/sources`, `categories`, `categories/{slug}`. They return published content only; draft or soft-deleted places and articles respond `404 {"message":"Not Found"}`, and an article is visible only when its place is published too. Lists use `page` / `per_page` (default 12, max 50); invalid query parameters respond `422`. The group is rate-limited to 120 requests per minute per IP.

```bash
curl "http://localhost:8000/api/v1/places?region=ho-chi-minh&bbox=10.70,106.60,10.85,106.75"
curl http://localhost:8000/api/v1/articles/dinh-doc-lap-tong-quan
```

### Database schema and seed data

Migrations in `backend/database/migrations` follow Database Design Specification 1.0: `regions`, `media`, `categories`, `sources`, `places`, `articles` and the pivot tables `place_category`, `article_category`, `article_source`, `article_media`. All foreign keys use `ON DELETE RESTRICT`. Slugs are unique including soft-deleted rows, and `articles.overview_place_id` (a stored generated column with a unique index) allows only one live overview per place.

`php artisan migrate:fresh --seed` rebuilds the database. Seeders:

| Seeder | Environments | Data |
| --- | --- | --- |
| `RegionSeeder` | all | Việt Nam (`viet-nam`, country) and TP. Hồ Chí Minh (`ho-chi-minh`, province) with map center and zoom |
| `CategorySeeder` | all | History, Geography, Culture, Architecture, Nature |
| `UserSeeder` | `local`, `testing` | CMS login `test@example.com` / `password`; refuses to run in any other environment |
| `HcmcContentSeeder` | `local`, `testing` | 9 places in TP.HCM, 9 overview and 12 detail articles, 30 sources, all published, no images |
| `HanoiContentSeeder` | `local`, `testing` | Hà Nội trial: the `ha-noi` region, 5 places, 5 overview articles, 11 sources, all published, no images |

`HcmcContentSeeder` loads the drafts from Work Item 00024 (Notion "3. Nội dung soạn sẵn"). Each article body is a Markdown file in `backend/database/seeders/content/hcmc/{slug}.md` that cites sources by draft code (`[@S5]`). The seeder swaps each code for the real source id and attaches the cited sources. The texts are unedited drafts, and coordinates and addresses are approximate. `HanoiContentSeeder` works the same way with `content/hanoi/` and codes such as `[@H1]`. Hà Nội is outside the approved MVP scope, so its region is created by this seeder instead of `RegionSeeder`. Both share `CityContentSeeder`. Outside local, create admins with `atlas:create-admin`.

`FRONTEND_URL` in `backend/.env` lists the origins allowed by CORS (default `http://localhost:5173,http://localhost:5174`: the public site and the CMS).

### Admin API (CMS)

`/api/v1/admin/*` uses a Laravel Sanctum SPA session (cookie + `X-XSRF-TOKEN`). The SPA calls `GET /sanctum/csrf-cookie`, then `POST /api/v1/admin/auth/login`, and sends later requests with credentials. Without a session every admin route returns `401`. There is no public registration.

- `SANCTUM_STATEFUL_DOMAINS` in `backend/.env` lists the CMS hosts that get the session (default `localhost:5174,127.0.0.1:5174`). CORS allows credentials for `FRONTEND_URL`.
- Create the first admin with `php artisan atlas:create-admin admin@example.com --name="Admin"`. The password (at least 12 characters) is typed at the prompt and is never stored in the repository.
- Login is limited to 5 attempts per minute per email and IP.

The CMS UI is the `frontend_admin` app, served at `/admin` (see section 4): places, articles (Markdown editor with live preview and publish checks), sources and media. Admin endpoints: `/api/v1/admin/{regions,places,articles,sources,media}` plus `publish`/`unpublish` for places and articles (docs/api/openapi.yaml). Run `php artisan storage:link` once so uploaded images are served from `/storage`. Step-by-step guide (Vietnamese): [docs/cms-guide.md](docs/cms-guide.md).

## 3. Frontend: public site (`frontend_client/`)

```bash
cd frontend_client
npm install
cp .env.example .env         # VITE_API_BASE_URL=http://localhost:8000/api/v1
npm run dev                  # http://localhost:5173
```

The home page is the Explore map: a full-screen map of Vietnam (React-Leaflet) with a floating panel on desktop and a bottom sheet on mobile. The panel lists the published places of Ho Chi Minh City from `GET /api/v1/places` and the map shows them as markers; selecting a marker or a list item selects the same place, kept in `?place=:slug`.

### Map tiles

Tile URL and attribution come from `frontend_client/.env` (Architecture Specification v1.0, section 12.1):

| Variable | Purpose |
| --- | --- |
| `VITE_MAP_TILE_URL` | Tile URL template, e.g. `https://{s}.example.com/{z}/{x}/{y}.png` |
| `VITE_MAP_TILE_ATTRIBUTION` | Attribution HTML required by the provider, always shown on the map |

Set both or neither. With neither, the app uses the public OpenStreetMap tiles, which are for local development only. Deployments use CARTO Voyager raster tiles with a CARTO API key (attribution "© OpenStreetMap contributors © CARTO"); never commit the key. Free CARTO usage is 1 million tile requests per month for commercial use.

## 4. Frontend: CMS (`frontend_admin/`)

```bash
cd frontend_admin
npm install
cp .env.example .env         # VITE_API_BASE_URL, VITE_PUBLIC_SITE_URL=http://localhost:5173
npm run dev                  # http://localhost:5174/admin/
```

The CMS is a separate Vite app with `base: '/admin/'`; its build goes to `frontend_admin/dist/admin`. `VITE_PUBLIC_SITE_URL` is the origin of the public site for the "view on site" links (empty in production, where both apps share one origin).

The two apps share no code at build time. The CMS keeps small copies of what it needs from the public site: the API error and types (`src/lib/api.ts`), the article preview (`src/features/content/`) and the design tokens (`src/index.css`). Change both copies together.

## Production deploy

Production runs on one Ubuntu VPS with Nginx, PHP-FPM and MySQL 8, with the public site, the CMS (`/admin`) and the API on the same domain over HTTPS. Nginx config, production env templates and the deploy, rollback, backup and restore scripts are in [`deploy/`](deploy/); the step-by-step guide (Vietnamese) is [docs/deploy.md](docs/deploy.md).

The database can instead be TiDB Cloud Starter (MySQL-compatible, TLS required); see section 9 of [docs/deploy.md](docs/deploy.md). TiDB has no InnoDB FULLTEXT, so there the migrations skip the FULLTEXT indexes and `GET /api/v1/search` temporarily matches place names only.

## Verification commands

| App | Command | What it checks |
| --- | --- | --- |
| backend | `php artisan test` | Feature and unit tests (uses in-memory SQLite) |
| backend | `php artisan migrate:fresh --seed` | Migrations and seeders run cleanly on MySQL 8 |
| backend | `./vendor/bin/pint --test` | PHP code style |
| frontend_client, frontend_admin | `npm run lint` | ESLint (`eslint.config.js`: typescript-eslint, React Hooks, React Refresh) |
| frontend_client, frontend_admin | `npm run typecheck` | TypeScript 7 (`tsc -b`) |
| frontend_client, frontend_admin | `npm run test` | Unit tests with Vitest (`src/**/*.test.ts`) |
| frontend_client, frontend_admin | `npm run build` | Type check and production build |

SQLite has no FULLTEXT indexes, so the test suite skips them and search runs in the same place-name mode as on TiDB (`tests/Feature/Api/SearchApiTest.php`). To run the tests on MySQL, create an empty database (e.g. `atlas_test`) and run `DB_CONNECTION=mysql DB_DATABASE=atlas_test php artisan test`; the tests wipe that database.

Run all of them before opening a pull request. There is no CI workflow yet; the checks are run locally.

### TypeScript versions in the frontend apps

TypeScript 7 has no JavaScript API yet, so typescript-eslint cannot use it. Both frontend apps therefore install two packages, as recommended in the TypeScript 7.0 release notes:

- `typescript` is an alias of `@typescript/typescript6` (TypeScript 6.0 API), used only by ESLint.
- `@typescript/native` is an alias of `typescript@7`, which provides the `tsc` command used by `typecheck` and `build`.

Remove the alias once typescript-eslint supports TypeScript 7.

## API conventions

- All endpoints live under `/api/v1` and return JSON.
- Success: `{ "data": ..., "meta": ... }` (`meta` only when needed).
- Errors use Laravel's default format: `{ "message": "...", "errors": { "field": ["..."] } }`.
- The contract is `docs/api/openapi.yaml`.
