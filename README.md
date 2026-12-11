# Barakah Agro & Livestock Farm

A bilingual (Bangla and English) farm storefront with a companion admin dashboard for managing products, orders, and customer inquiries.

## Features

- Responsive storefront with product details, cart, and checkout.
- Admin-managed product names, prices, stock, and photos.
- Bangladesh division, district, and upazila selection for delivery.
- Customer order management and an inquiry inbox with read, in-progress, and resolved states.
- Supabase PostgreSQL-backed products, orders, inquiries, coupons, payment links, and website content.

## Run locally

The site uses a Python FastAPI backend and Supabase PostgreSQL (Python 3.10+). From the project directory:

```sh
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

In Supabase, create a project and copy its PostgreSQL connection string from the project dashboard. Edit `.env` and set `BARAKAH_DATABASE_URL` to that connection string; URL-encode special characters in the database password if needed. Also replace the example admin password and secret key with unique values. Keep `.env` private and never commit it. The backend creates its tables and initial catalog automatically on first startup.

For local development without a Supabase project, leave `BARAKAH_DATABASE_URL` empty and the backend uses SQLite at `BARAKAH_DATABASE_PATH`. Start the application:

```sh
uvicorn backend.main:app --reload
```

Open:

- Storefront: <http://127.0.0.1:8000/barakah-agro-landing.html>
- Admin dashboard: <http://127.0.0.1:8000/barakah-agro-admin.html>
- API health: <http://127.0.0.1:8000/api/health>

The admin credentials are `BARAKAH_ADMIN_USERNAME` and `BARAKAH_ADMIN_PASSWORD` from `.env`. The admin login remains managed by this FastAPI app; Supabase is used for database storage.

For backend tests, install the runtime and development dependencies with `pip install -r requirements.txt -r requirements-dev.txt`, then run `python3 -m pytest`.

## Publish the website

The project includes a Render Blueprint in `render.yaml`. Create a Render account, connect the GitHub repository, and create a new Blueprint from it. During setup, enter `BARAKAH_ADMIN_USERNAME`, `BARAKAH_ADMIN_PASSWORD`, and the Supabase PostgreSQL connection URL as private environment values; Render generates `BARAKAH_SECRET_KEY` and configures HTTPS. Render then provides a public `onrender.com` URL for the storefront and admin panel. Do not commit `.env` or paste secrets into source files. A free web service may spin down while idle.

### GitHub Pages (static showcase)

To publish the storefront on GitHub Pages, open the repository's **Settings → Pages**, choose **Deploy from a branch**, select the `main` branch and `/ (root)`, then save. The root `index.html` opens the storefront, which loads the checked-in sample catalog and website content if the API is unavailable. On static hosting, checkout and inquiries open a prefilled WhatsApp message for the customer to send; orders are not saved or tracked on the site, and admin features require the Render deployment above.

## Backend and production notes

- Products, orders and inquiries, coupons, payment links, gallery and website content are stored in Supabase PostgreSQL and shared across visitors and admin sessions when `BARAKAH_DATABASE_URL` is configured.
- Admin endpoints require a server-configured login, an HTTP-only session cookie and a CSRF token. Set `BARAKAH_COOKIE_SECURE=true` when serving over HTTPS.
- Order totals, discounts, delivery charges and product prices are recalculated by the server. Customer order-status lookups require a private tracking token.
- Existing browser-only `localStorage` changes are not automatically imported into the new database. The database starts with the project's default catalog and website content.
- The mobile-payment links only redirect customers; this project does not verify transactions or receive payment-provider callbacks.
- Do not expose the Supabase database connection string in frontend code or commit it to GitHub. Production deployment still needs HTTPS, strong secret management, backups and monitoring.

The Bangladesh location dataset is adapted from [HedaetShahriar/bangladesh-locations-dataset](https://github.com/HedaetShahriar/bangladesh-locations-dataset) and its MIT license is included at `frontend/data/LICENSE-bangladesh-location-data.txt`.
