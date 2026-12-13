# SokoMart deployment runbook

Two services are required:

- **Netlify** hosts the React/Vite frontend.
- **Railway** hosts Django + MySQL.

The repository already contains:

- `netlify.toml` (frontend base directory, build, SPA redirect)
- `backend/Procfile` (collectstatic + migrate + gunicorn)
- `backend/nixpacks.toml` (MySQL client build packages)
- `backend/.python-version` (Python 3.13)
- Environment-driven Django settings (`DEBUG`, `ALLOWED_HOSTS`, `DATABASE_URL`, CORS/CSRF)

## 1. Railway: MySQL

1. Create a Railway account and a new project.
2. **New → Database → MySQL**. Railway provisions the database and exposes variables such as `MYSQL_URL`.
3. If Railway asks for a plan, the trial/Hobby tier is needed for managed databases (the free tier has monthly credits but services sleep).

## 2. Railway: Django service

1. In the same project: **New → GitHub Repo** and select this repository.
2. Set **Root Directory** to `backend`.
3. Add these service variables:

| Variable | Value |
|---|---|
| `SECRET_KEY` | A long random secret (different from local) |
| `DEBUG` | `False` |
| `ALLOWED_HOSTS` | `your-service.up.railway.app` (add a custom domain later) |
| `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` (Railway reference) |
| `CORS_ALLOWED_ORIGINS` | `https://your-site.netlify.app` |
| `CSRF_TRUSTED_ORIGINS` | `https://your-site.netlify.app` |

`RAILWAY_PUBLIC_DOMAIN` is provided by Railway and is added to `ALLOWED_HOSTS` automatically.

4. Confirm the start command (Railway dashboard → Settings → Deploy) is:

```bash
python Soko/manage.py collectstatic --noinput && python Soko/manage.py migrate --noinput && gunicorn --chdir Soko Soko.wsgi:application
```

or rely on `backend/Procfile`.

5. Generate a public domain under **Settings → Networking**.
6. Verify:

```bash
curl https://your-service.up.railway.app/api/analytics/public/
```

Expected: JSON with `total_commodities`, `total_markets`, `approved_reports`.

## 3. Migrate local data (recommended before the presentation)

From your local machine:

```bash
mysqldump -h 127.0.0.1 -u <local-user> -p <local-db-name> > sokomart_backup.sql
```

Then connect to Railway MySQL and import. Railway CLI can open a shell:

```bash
railway login
railway link
railway connect MySQL
```

Inside the MySQL prompt/shell, import the dump, or run:

```bash
mysql -h <railway-mysql-host> -P <port> -u <user> -p <database> < sokomart_backup.sql
```

This preserves users (including the superuser), markets, commodities, reports, reviews and notifications.

If you prefer fresh data: run `migrate`, create a superuser with `python Soko/manage.py createsuperuser`, then add the seeded markets/commodities through the admin.

## 4. Media files

Railway containers are ephemeral. Choose one:

**A. Railway volume (quick presentation setup)**

1. Attach a volume to the web service mounted at:

```
/app/Soko/media
```

Confirm the path in a Railway shell: `python Soko/manage.py shell` → `print(settings.MEDIA_ROOT)`.
2. Upload the local `backend/Soko/media/` contents to that volume (Railway shell, `scp`/CLI, or re-upload through the admin).
3. Django now serves `/media/...` in production (the route is configured in `Soko/urls.py`).

**B. Cloudinary/S3 (recommended long-term)**

Add an object-storage backend and point `DEFAULT_FILE_STORAGE`/`STORAGES` at it. The URL patterns and serializers already use the storage URL, so no frontend change is needed.

Without one of these, image URLs returned by the API will 404 in production.

## 5. Netlify: frontend

1. Push the repository to GitHub/GitLab.
2. Netlify → **Add new site → Import an existing project**.
3. Netlify reads `netlify.toml` (Base `frontend`, publish `dist`, SPA redirect).
4. Add an environment variable:

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://your-service.up.railway.app` |

No trailing slash. Vite bakes this in at build time; changing it requires a redeploy.

5. Deploy.

## 6. Post-deploy checklist

- `/` login, `/register` registration.
- Staff login → `/admin/dashboard`; contributor → `/contributor/dashboard`; shopper → `/home`.
- Refresh directly on `/admin/commodities` or `/marketdetails/5` (SPA redirect).
- Admin commodities/markets/price reports load without blank screens.
- Approve a report; the price analytics update.
- Upload a contributor report photo; it appears in admin Report Images.
- Images load over HTTPS (media volume/storage configured).
- CORS: browser console has no blocked requests.

## 7. Presentation tips

- Open the Railway backend URL a minute before the demo so it is warm (free services sleep).
- Keep a local fallback (local servers or screenshots).
- Set `DEBUG=False` in Railway. Never commit `.env` or secrets.
