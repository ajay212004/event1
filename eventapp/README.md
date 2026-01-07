EventApp — Minimal Eventbrite-like Demo

Overview
- Simple single-page app (SPA) built with HTML, CSS and JavaScript.
- Features: event listing, search/filter, event details, create event (localStorage), cart and checkout (simulated).

Run locally
- Open `index.html` in your browser, or run a quick static server:

```bash
# Python 3
cd eventapp
python -m http.server 8000
# then open http://localhost:8000
```

This is a frontend-only project. All user accounts, events and carts are stored in the browser's `localStorage` so you can run and test the entire app without any backend.

Notes
- Data persists in browser `localStorage` under keys `ea_events_v1` and `ea_cart_v1`.
- This is a starting point; I can extend features (user auth, payments, real backend) next.