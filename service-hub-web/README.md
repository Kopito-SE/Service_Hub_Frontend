# Service Hub Web

React + Vite frontend for the Service Hub Django backend. No UI library, one stylesheet, three runtime dependencies (`react`, `react-dom`, `react-router-dom`).

## Run it

```bash
npm install
cp .env.example .env      # optional; defaults work for a local backend
npm run dev               # http://localhost:5173
```

Start the backend on `http://127.0.0.1:8000` (`python manage.py runserver` from `service_hub/`). The dev server proxies `/api` to it, so requests are same-origin and no CORS setup is needed.

`npm run build` writes a static site to `dist/`.

## What's in it

| Route | Who | Backend endpoints used |
|---|---|---|
| `/` | Anyone | `GET /api/v1/businesses/public/` (search, category, pagination) |
| `/businesses/:id` | Anyone | `GET /api/v1/businesses/public/:id/`, `GET /api/v1/services/:id/` |
| `/book/:businessId` | Guest or signed in | `POST /api/v1/checkout/guest/` or `POST /api/v1/checkout/` |
| `/checkout/:id` | Guest or signed in | `POST /api/v1/checkout/:id/pay/` (M-Pesa STK push), `GET /api/bookings/:id/` (polling) |
| `/login`, `/register`, `/verify-email`, `/forgot-password`, `/reset-password` | Anyone | `/api/v1/auth/*` |
| `/bookings` | Signed in | `GET /api/bookings/`, `POST /api/bookings/:id/cancel/`, `GET /api/payment/booking-summary/`, `POST /api/payment/mpesa/initiate/`, `POST /api/payment/:id/mpesa/status/` |
| `/notifications` | Signed in | `GET /api/notification/`, `POST /api/notification/:id/read/` |
| `/schedule` | Business owners | `/api/working-hours/`, `/api/time-off/` |
| `/account` | Signed in | `/api/v1/auth/password-change/*` |

How the booking flow works:

1. The customer picks a service, day and time. Guests also give name, email and phone.
2. The app creates a checkout (`201`), keeps the guest access token in `sessionStorage`, and opens the pay page.
3. The pay page sends the STK push. Signed-in customers get live confirmation by polling the booking until it becomes `confirmed`. Guests are told to expect an email, because the backend has no guest-readable status endpoint.
4. In **My bookings**, any booking with a balance can be paid again with M-Pesa, and active bookings can be cancelled.

Sessions: the access token (15 min) is refreshed automatically with the refresh token (7 days) and rotated tokens are stored. Tokens live in `localStorage`.

## Backend

This frontend expects the **fixed** backend (`Service-Hub-backend-fixed.zip`, see its `CHANGES.md`). The original backend has bugs that this app cannot work around:

- Guest M-Pesa payments crash, and **no booking is ever confirmed** after payment, because settlement calls a function with the wrong arguments.
- Unpaid checkouts never release their time slot.
- The business detail endpoint never returned staff, so the "Who would you like to see?" choice stays hidden.
- Notifications are listed twice, so the bell's unread count never clears.

Things the backend still does not offer, which shape the UI:

- **No free-slot endpoint.** The booking form offers every 30-minute time from 7:00 to 20:00 and the backend rejects unavailable ones; the message appears next to the time picker.
- **No "current user" endpoint.** The header shows the email typed at sign-in, and everyone sees *Staff schedule* (it is simply empty for non-owners).
- **CORS.** In development the Vite proxy keeps requests same-origin. If you call the API from another origin, the fixed backend already allows `X-Guest-Checkout-Token`; add your site to `CORS_EXTRA_ORIGINS`.
- **Callback URL.** M-Pesa confirmation reaches the backend through its public callback URL (use ngrok in development). Without it, payments stay pending.

## Project layout

```
src/
  api/client.js        fetch wrapper, JWT refresh, DRF error parsing
  api/endpoints.js     every backend call, grouped by area
  auth/AuthContext.jsx session state
  components/          Layout, ProtectedRoute, shared UI, category glyphs
  lib/                 formatting (KES, dates, phone numbers), useAsync
  pages/               one file per screen
  styles.css           design tokens and all styles
```

Design tokens (colors, type, radius) are CSS variables at the top of `src/styles.css`.
