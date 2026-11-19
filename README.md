# Barakah Agro & Livestock Farm

A bilingual (Bangla and English) farm storefront with a companion admin dashboard for managing products, orders, and customer inquiries.

## Features

- Responsive storefront with product details, cart, and checkout.
- Admin-managed product names, prices, stock, and photos.
- Bangladesh division, district, and upazila selection for delivery.
- Customer order management and an inquiry inbox with read, in-progress, and resolved states.
- Browser-local coupons, payment links, and order data.

## Run locally

The project is static and has no build step. From the project directory, start a local web server:

```sh
python3 -m http.server 8000
```

Then open:

- Storefront: <http://localhost:8000/barakah-agro-landing.html>
- Admin dashboard: <http://localhost:8000/barakah-agro-admin.html>

The admin login is a demo gate and accepts any username and password.

## Data and production limitations

The current data store uses `localStorage`. Changes are shared between the storefront and admin dashboard only when they use the same browser profile and site origin; they are not synchronized across devices or customers. The demo login is not authentication, and mobile-payment links do not verify payments. Add a secure backend and real authentication before using this setup for production.

The Bangladesh location dataset is adapted from [HedaetShahriar/bangladesh-locations-dataset](https://github.com/HedaetShahriar/bangladesh-locations-dataset) and its MIT license is included at `frontend/data/LICENSE-bangladesh-location-data.txt`.
