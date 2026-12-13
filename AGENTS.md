# AGENTS.md

SokoMart is a grocery price-comparison platform for Kilifi: a Django REST API plus a React/Vite single-page app.

Repo root: `/home/safari-katy/Safari_katy/Sokomart`

## Repository map

| Path | Purpose |
|---|---|
| `backend/Soko/` | Django project root; contains `manage.py` and the `Soko/` config package |
| `backend/Soko/Soko/settings.py` | Settings, JWT, CORS, MySQL, media |
| `backend/Soko/Soko/urls.py` | Root URL routing |
| `backend/new/` | Python virtual environment (Python 3.14.4) |
| `backend/requirements.txt` | Backend dependencies |
| `DEPLOYMENT.md` | Netlify (frontend) + Railway (Django/MySQL) deployment runbook |
| `backend/Soko/media/` | Uploaded commodity, market, and report images |
| `backend/Soko/db.sqlite3` | Present but unused by current settings; do not touch |
| `frontend/src/App.jsx` | All client routes |
| `frontend/src/pages/api.js` | Authenticated `fetch` wrapper with JWT refresh |
| `frontend/src/pages/{administrator,authentication,contributor,user}/` | Role-grouped pages |
| `frontend/public/images/` | Static demo images used by shopper pages |

## Tech stack

### Backend (`backend/requirements.txt`)

- Django `6.1.4`
- djangorestframework `3.18.3`
- djangorestframework-simplejwt `5.5.1`
- django-cors-headers `4.9.0`
- mysqlclient `2.3.2`
- Pillow `13.0.0`
- python-dotenv `1.2.4`
- PyJWT `2.15.1`
- asgiref `3.13.0`, sqlparse `0.6.1`

### Frontend (`frontend/package.json`)

- React / React DOM `19.3.1`
- react-router-dom `7.18.7`
- Vite `8.4.0`, `@vitejs/plugin-react` `6.3.0`
- ESLint `10.15.0` with React Hooks and React Refresh plugins
- `react-icons` `5.7.0` (used), `recharts` `3.11.3` (used in shopper pages)
- Declared but not imported in `src/`: `axios` `1.21.1`, `bootstrap` `5.3.9`, `lucide-react` `1.89.0`

## Backend architecture

### Location and configuration

- Django project root: `backend/Soko`
- Management script: `backend/Soko/manage.py`
- Config module: `Soko.settings` / `Soko.urls`
- Virtual environment: `backend/new` (`source backend/new/bin/activate`)
- `backend/Soko/.env` is loaded by `settings.py`. It must provide `SECRET_KEY`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, and `DB_PORT`. Do not read or edit it.
- Current DB backend is **MySQL** (`django.db.backends.mysql`, utf8mb4). The SQLite configuration is commented out.
- `AUTH_USER_MODEL = 'accounts.User'`
- `DEBUG = True`, `ALLOWED_HOSTS = []`
- CORS allows `http://localhost:5173` and `http://127.0.0.1:5173`
- Time zone: `Africa/Nairobi`

### Apps and models

| App | Models / role |
|---|---|
| `accounts` | `User(AbstractUser)` adds `full_name`, unique `phone`, and `user_type` (`SHOPPER` default, `CONTRIBUTOR`). Admins use Django's `is_staff`; there is no separate admin user type. |
| | `Favorite`: FK `user` + FK `commodity`; unique per user/commodity. |
| | `Notification`: FK `user`; `title`, `message`, `notification_type` (`APPROVAL`, `REJECTION`, `GENERAL`), `is_read`, `created_at`. |
| `commodities` | `Category`; `Commodity` has FK `category` (`PROTECT`), optional `image` (`commodities/`), `is_active`; unique name per category. |
| `markets` | `Market`: unique `name`, `county` (default `Kilifi`), `location`, optional `image` (`markets/`), `is_active`. |
| `price_reports` | `PriceReport`: FKs `user`, `commodity`, `market` (all `PROTECT`); `price`/`quantity` decimals, `unit`, `date_observed`, `status` (`PENDING` default, `APPROVED`, `REJECTED`). |
| | `ReportReview`: FK `report` + FK `admin` (`PROTECT`), `decision`, `comments`; created when an admin reviews a report. |
| | `ReportImage`: FK `report` (`CASCADE`), `image` (`price_reports/`); evidence for a price report. |
| `analytics` | No models; aggregation-only API views. |
| `Sokoapp` | Installed placeholder app with empty models/views/admin and no URLs. |

All core models except analytics are registered in Django admin.

### API endpoints

Root routes are in `backend/Soko/Soko/urls.py`; each app uses DRF routers unless noted.

| Endpoint | Behavior |
|---|---|
| `POST /api/accounts/register/` | Public registration; validates `user_type` is `SHOPPER` or `CONTRIBUTOR` |
| `POST /api/accounts/token/` | JWT login (username/password) |
| `POST /api/accounts/token/refresh/` | Refresh access token |
| `GET/PUT/PATCH /api/accounts/profile/` | Current user's profile |
| `CRUD /api/accounts/favorites/` | Current user's favorites only |
| `GET /api/accounts/notifications/` | Current user's notifications, newest first |
| `PATCH /api/accounts/notifications/{id}/mark-read/` | Mark one notification read |
| `PATCH /api/accounts/notifications/mark-all-read/` | Mark all read |
| `CRUD /api/commodities/categories/` | Public read; admin write |
| `CRUD /api/commodities/items/` | Commodities; public read, admin write |
| `GET /api/commodities/items/popular/` | Public: top active commodities ranked by approved report count (`limit`, default 6). |
| `CRUD /api/markets/markets/` | Markets; public read, admin write. Note the doubled prefix. `/api/markets/` is only the router root. |
| `CRUD /api/price-reports/reports/` | Role-scoped reports; contributors create |
| `GET /api/price-reports/reports/mine/` | Contributor's own reports with `search`, `status`, `category`, `ordering`, `page`, `page_size`; returns summary counts. `page_size=0` returns all matching rows (CSV export). |
| `GET /api/price-reports/reports/` | Paginated report list (`page`, `page_size`); filters: `status`, `category`, `market`, `commodity`, `search`, `date`. |
| `GET /api/accounts/admin/users/` | Staff-only paginated user directory with contribution counts; filters `search`, `user_type`, `status`. PATCH updates profile fields, role and active state. |
| `GET /api/accounts/admin/notifications/` | Staff-only paginated notification centre with `summary`; filters `search`, `notification_type`, `is_read`, `date`. POST sends to `ALL` / `SHOPPER` / `CONTRIBUTOR` / `USER` audiences (inactive accounts excluded from broadcasts). |
| `GET /api/price-reports/reports/{id}/` | Retrieve includes `latest_review` and nested `images` for the contributor report-details page |
| `POST /api/price-reports/reports/{id}/review/` | Admin approves/rejects; creates a `ReportReview` and a notification |
| `GET /api/price-reports/reviews/` | Read-only review history |
| `CRUD /api/price-reports/images/` | Report-image records; contributors create |
| `GET /api/analytics/overview/` | Admin dashboard totals |
| `GET /api/analytics/public/` | Public counters for the shopper home page: active commodities/markets, approved reports, last-7-day reports. |
| `GET /api/analytics/users/` | Admin user statistics |
| `GET /api/analytics/reports/` | Admin report statistics/rates |
| `GET /api/analytics/commodities/` | Admin commodity/category statistics |
| `GET /api/analytics/markets/` | Admin market statistics |
| `GET /api/analytics/price-trends/` | Admin monthly price trends |
| `/admin/` | Django admin |
| `/media/...` | Uploaded media, served only while `DEBUG=True` |

### Authentication and permissions

- Default DRF authentication: `rest_framework_simplejwt.authentication.JWTAuthentication`.
- Default permission: `IsAuthenticated`; public views explicitly return `AllowAny`.
- JWT header type is `Bearer`. Access lifetime is 30 minutes; refresh lifetime is 1 day.
- Admin checks use `IsAdminUser` / `user.is_staff`.
- Contributor checks use `IsContributor` in `price_reports/views.py`, which extends `IsAuthenticated` and checks `user.user_type == 'CONTRIBUTOR'`.
- Report visibility:
  - Staff: all reports.
  - Contributor: own reports.
  - Shopper/anonymous: approved reports only.
- Report images follow the same scoping; creation additionally requires the report to belong to the requesting contributor and still be `PENDING`.
- Reviews are visible to staff and to the report owner; shoppers see none.

### Media and image uploads

- `MEDIA_URL = '/media/'`, `MEDIA_ROOT = backend/Soko/media`.
- `Commodity.image` and `Market.image` use `ImageField`.
- `ReportImage.image` is uploaded to `price_reports/` and is the evidence mechanism.
- Report images accept normal DRF multipart fields: `report` and `image`.
- The contributor submit form validates image type and a 5 MB limit, then uploads the photo after the report is created: `POST FormData` (`report`, `image`) to `/api/price-reports/images/`. If the upload fails the report is kept and the success screen shows a photo warning.

## Frontend architecture

### Entry and routing

`frontend/src/main.jsx` mounts `<App />`. `App.jsx` owns a `BrowserRouter` and all routes:

| Route | Page |
|---|---|
| `/` | Login |
| `/register` | Register |
| `/home` | Shopper home |
| `/explore` | Shopper explore |
| `/commodity/:id` | Commodity details |
| `/market` | Markets list |
| `/marketdetails/:id` | Market details |
| `/prices` | Price comparison |
| `/contributor/dashboard` | Contributor dashboard |
| `/contributor/my-reports` | Contributor reports |
| `/contributor/submit-price` | Submit price report |
| `/contributor/report-details/:id` | Report details |
| `/admin/dashboard` | Admin dashboard |
| `/admin/users` | User management |
| `/admin/categories` | Category management |
| `/admin/commodities` | Commodity management |
| `/admin/markets` | Market management |
| `/admin/price-reports` | Price report management |
| `/admin/report-images` | Report images |
| `/admin/reviews` | Review history |
| `/admin/notifications` | Notifications |
| `/admin/analytics` | Analytics |

Known routing gaps: `/login` is an alias of `/`. The administrator workspace uses the shared `administrator/layout/AdminShell.jsx` shell (sidebar, topbar, live pending badge, logout); `AdminPagination` is the shared list control.

### API requests and auth headers

- Base URL is hardcoded as `http://127.0.0.1:8000` in `frontend/src/pages/api.js` and in login/register.
- `apiFetch(url, options)`:
  - Reads `access` and `refresh` from `localStorage`.
  - Adds `Authorization: Bearer <access>`.
  - On `401`, posts `{ refresh }` to `/api/accounts/token/refresh/`, stores the new access token, and retries once.
  - Clears both tokens and throws `"Your session has expired. Please log in again."` if refresh fails.
  - Does not redirect automatically.
- Login stores tokens, fetches `/api/accounts/profile/`, then redirects by role: staff → `/admin/dashboard`, `CONTRIBUTOR` → `/contributor/dashboard`, `SHOPPER` → `/home`.
- Use `apiFetch` for authenticated calls. Login and register intentionally use raw `fetch`.
- Administrator pages import `apiFetch` from `pages/administrator/adminApi.js`, which ends the session on a 403. `AdminRoute` revalidates the staff profile on navigation, window focus and cross-tab token changes, and provides the verified profile to `AdminShell` via `AdminSessionContext`.

### State and styling

- No Redux, Zustand, React Query, or Context. Pages use local `useState`, `useEffect`, `useMemo`, and `localStorage`.
- Styling is plain CSS, co-located with pages and imported directly (e.g. `./dashboard.css`, `../layout/AdminShell.css`).
- Global styles: `src/index.css` owns the reset and the `--sk-*` theme tokens (palette, font, gutter, radius, shadow); page CSS consumes those tokens rather than defining new palettes. `src/App.css` is leftover Vite starter CSS and is no longer imported.
- Admin shared layout/components: `pages/administrator/layout/AdminShell.jsx`, `pages/administrator/components/AdminPagination.jsx`.
- Responsive rules live in the page CSS files. No Tailwind, CSS modules, or styled-components.
- Icons come from `react-icons/fa`; charts use `recharts` in shopper pages.

### Current data wiring

- Contributor pages use the backend: `myreports.jsx`, `reportdetails.jsx`, `submitprice.jsx` and `dashboard.jsx`.
  - `myreports.jsx` uses `GET /api/price-reports/reports/mine/`; the search/status/category/sort filters and pagination are server-side (`page_size=5`), and CSV export requests `page_size=0`.
  - `reportdetails.jsx` uses `GET /api/price-reports/reports/{id}/` (which includes `latest_review` and `images`).
  - `dashboard.jsx` uses `mine` (preview plus all rows for its chart) and loads the profile for the greeting.
  - Administrator dashboard actions post to `/api/price-reports/reports/{id}/review/`.
- All administrator pages use real APIs (dashboard, users, categories, commodities, markets, price reports, report images, review history, notifications, analytics). Users, notifications, reports, images and reviews use paginated responses with server-side filters.
- Shopper pages use the API: `market.jsx`, `marketdetails.jsx`, `explore.jsx`, `commodity.jsx` and `prices.jsx` read markets, commodities and approved reports (via `pages/user/marketData.js`); the home page uses the API for its market cards, popular-grocery cards and stat counters. The old `src/data/commodities.js` demo dataset has been removed.

## Commands

Run from the repo root unless noted.

### Backend

```bash
# Check configuration
backend/new/bin/python backend/Soko/manage.py check

# Migration status / create / apply
backend/new/bin/python backend/Soko/manage.py showmigrations
backend/new/bin/python backend/Soko/manage.py makemigrations
backend/new/bin/python backend/Soko/manage.py migrate

# Verify no missing migrations in CI
backend/new/bin/python backend/Soko/manage.py makemigrations --check --dry-run

# Tests
backend/new/bin/python backend/Soko/manage.py test

# Tests without MySQL privileges (SQLite; canonical suite still runs on MySQL)
cd backend/Soko && DJANGO_SETTINGS_MODULE=Soko.settings_test ../new/bin/python manage.py test

# Development server (http://127.0.0.1:8000)
backend/new/bin/python backend/Soko/manage.py runserver
```

Equivalent activated form:

```bash
source backend/new/bin/activate
cd backend/Soko
python manage.py runserver
```

Requirements: MySQL must be running and all `.env` keys must be set. The suite currently holds 56 DRF `APITestCase` tests. Prefer `DJANGO_SETTINGS_MODULE=Soko.settings_test` (SQLite) on machines where the MySQL user cannot create the `test_sokomart_db` database; MySQL remains the canonical environment.

MySQL timezone tables: monthly analytics normally use `TruncMonth`. If the server has no timezone tables loaded, `CONVERT_TZ` fails; the analytics endpoints fall back to Python grouping automatically. Loading the tables (`mysql_tzinfo_to_sql /usr/share/zoneinfo | mysql -u root mysql`) restores the faster SQL path.

### Frontend

```bash
cd frontend
npm install          # or npm ci
npm run dev          # http://localhost:5173
npm run lint
npm run build
npm run preview
```

Lint baseline is currently red: **20 errors**, mostly unused `React` imports and unused variables, plus a `react-hooks/set-state-in-effect` error in `submitprice.jsx`. Do not treat these as regressions unless the count increases.

## Coding conventions and guardrails

### Strict rules

- **Never read, edit, print, or commit `backend/Soko/.env`.**
- **Never edit, delete, reset, or migrate over `backend/Soko/db.sqlite3` without explicit confirmation.** The current runtime DB is MySQL, but the file must still be preserved.
- Never commit `backend/new/`, `frontend/node_modules/`, `backend/Soko/media/`, `dist/`, `__pycache__/`, or `*.pyc`.
- Do not weaken `DEBUG`, CORS, JWT lifetimes, or permission classes for convenience.
- Do not introduce secrets into source files.
- Ask before destructive database or media operations.

### Patterns to follow

- Keep app-local `models.py`, `serializers.py`, `views.py`, `urls.py`, and `admin.py` structure.
- Register new resources with `DefaultRouter` and keep existing URL prefixes.
- Put role checks in `get_permissions()` or dedicated permission classes; keep queryset scoping consistent with the current role model.
- Validate input with DRF serializers; use DRF validation errors. Existing manual errors use `Response({'error': '...'}, status=400)`.
- Use `select_related`/`prefetch_related` for report and list queries.
- Use `transaction.atomic()` for multi-write workflows such as review + notification.
- On the frontend, use `apiFetch` for authenticated requests and keep the `access`/`refresh` localStorage keys.
- Handle non-OK responses by extracting DRF field errors (the existing pages format them as `field: message`).
- For multipart uploads, pass `FormData` and let the browser set `Content-Type`.
- Match the co-located plain-CSS convention; avoid adding a UI framework unless requested.
- Preserve the role folder layout: `administrator`, `authentication`, `contributor`, `user`.

### Verification checklist

1. `manage.py check` passes.
2. No missing migrations (`makemigrations --check --dry-run`).
3. Backend tests pass or the change is covered by new tests.
4. `npm run build` succeeds.
5. `npm run lint` has no new errors beyond the existing baseline.
6. Manually verify login redirects and role-scoped data for staff, contributor, and shopper.
