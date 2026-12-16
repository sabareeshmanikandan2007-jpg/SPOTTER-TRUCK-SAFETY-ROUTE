# SPOTTER – Weather-Aware Truck Routing

Full-stack React + Django REST platform that helps truck drivers and fleet operators select the safest route using real road corridors (OSRM), hourly weather forecasts (Open-Meteo), load weight rules, and a `0–48h` corridor weather heatmap.

No login or account gate is required — visitors can immediately plan routes, adjust departure times/load weights/sampling intervals, compare 3 routes, and inspect weather checkpoints.

## Deployment Structure

- **`vercel/`** — Standalone Frontend (React + Vite + Tailwind + Leaflet + Recharts) configured for **Vercel** (`vercel.json` SPA rewrites + `.env.example`).
- **`render/`** — Standalone Backend (Django + DRF + Gunicorn + WhiteNoise + SQLite) configured for **Render** (`build.sh`, `render.yaml`, `.env.example`).

## 1. Deploy Backend to Render (`render/`)

1. Create a **New Web Service** on Render pointing to this repository.
2. Set **Root Directory** to `render`.
3. **Build Command**: `pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate --noinput`
4. **Start Command**: `gunicorn spotter_api.wsgi:application --bind 0.0.0.0:$PORT`
5. Environment Variables:
   - `DJANGO_DEBUG=false`
   - `DJANGO_SECRET_KEY=<generate-random-secret>`
   - `DJANGO_ALLOWED_HOSTS=.onrender.com,localhost,127.0.0.1`
   - `CORS_ALLOW_ALL_ORIGINS=true` (or restrict via `CORS_ALLOWED_ORIGINS=https://your-app.vercel.app`)

## 2. Deploy Frontend to Vercel (`vercel/`)

1. Import this repository into **Vercel**.
2. Set **Root Directory** to `vercel`.
3. Framework Preset: **Vite** (`npm run build`, output `dist`).
4. Add Environment Variable:
   - `VITE_API_BASE_URL=https://<your-render-service>.onrender.com/api`
5. Deploy — `vercel.json` handles all React Router client routes automatically.
