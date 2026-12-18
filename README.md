# NOVIX — Design. Develop. Automate.

The website and digital-services store for **NOVIX Digital Solutions**: a bilingual (English / Arabic, full RTL) agency site where customers browse services, pick a package, customise their order, pay, get an order number and track their project. It also has an admin dashboard for running the business.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
```

Demo accounts (also shown as one-click chips on the sign-in form):

| Role | Email | Password |
|---|---|---|
| Customer | `demo@novix.sa` | `demo123` |
| Admin | `admin@novix.sa` | `admin123` |

## What's inside

**Public site:** Home, Services (+ a page per service with packages), Pricing (packages by service, current offer, FAQ), Our work, About us, Contact us. EN/AR switch in the header.

**Store flow** (`/checkout`): choose service & package → brief (project name, description, links, launch date, language) → extras + discount code → payment (card / Apple Pay / bank transfer) → order number (e.g. `NVX-260144`) and next steps.

**My account** (`/account`): overview, orders, live stage timeline (Received → Discovery → Design → Development → Review → Delivered), messages with the team, receipt, notifications, profile.

**Admin** (`/admin`): KPIs and revenue chart; orders (filter, search, move stages with a note to the customer, cancel/reopen, confirm or refund payment, reply to messages); services & packages editor (bilingual, prices, delivery days, revisions, features, "most chosen", show/hide, add/delete) plus extras; customers; payments; notifications (broadcast or to one customer); offers & discount codes (percent/fixed, minimum order, usage limit, expiry, feature on pricing page); contact inquiries; reset demo data.

## Important: demo mode

This version runs entirely in the browser. All data (services, orders, users, payments) is kept in `localStorage` via a single store (`src/lib/store.ts`), and **payments are simulated**: no card is charged. That makes every flow fully clickable without a server, but it is not production-ready yet. To go live:

1. **Database + auth**: move the store's actions to API routes backed by a database (e.g. Postgres via Supabase/Neon) with real authentication and hashed passwords. The actions in `store.ts` map 1:1 to the endpoints you need.
2. **Payments**: connect a gateway that supports Mada and Apple Pay in Saudi Arabia (e.g. Moyasar, Tap, HyperPay or Stripe). Mark orders paid from the gateway's webhook, not from the browser.
3. **Notifications**: send the notices the store already creates by email/WhatsApp too.
4. **Content**: replace the sample projects in *Our work* (`src/lib/seed.ts`) with real case studies, and set the real IBAN, phone and email.

## Design system

| Token | Value | Use |
|---|---|---|
| Ink | `#000000` | Text, primary buttons, dark panels |
| Paper | `#FFFFFF` | Background |
| Violet | `#6B2CF5` | Brand accent, progress, active states |
| Lavender | `#F1ECFF` | Soft surfaces |
| Graphite | `#6E6E73` | Secondary text |
| Line | `#E7E5EE` | Borders |

Type: **Unbounded** (display, English), **Geist** (body, English), **Readex Pro** (display, Arabic), **IBM Plex Sans Arabic** (body, Arabic). Tokens live in `src/app/globals.css`.

The logo's X is two strokes, one black and one violet (`src/components/site/logo.tsx`).

Accessibility: axe-core reports no WCAG 2.1 AA violations on all pages in both languages; motion respects `prefers-reduced-motion`.

## Stack

Next.js (App Router) · React · TypeScript · Tailwind CSS v4 · Motion · Zustand · Lucide icons.
