# Atelier Market

A multi-vendor marketplace for vintage camera bodies, lenses, broadcast and studio equipment,
and film/darkroom supplies. Three surfaces in one application: a public storefront, a seller
console, and a marketplace owner console.

**Live demo:** https://mycomind4-arch.github.io/base44-atelier/

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + production build
npm run preview  # serve the production build
```

## Signing in

Sign-in is email one-time-code only; there are no passwords.

This build runs without a mail provider, so the six-digit code is displayed in the sign-in
screen's demo notice instead of being emailed. Enter any address, read the code from the
notice, and continue. Two useful starting points:

- **Any new address** creates a buyer account. On a fresh database the *first* account
  becomes the marketplace owner, so sign in with a new address first if you want `/admin`.
- **`mira@halideandco.test`** is a seeded seller with a populated console (Halide & Co.):
  two active listings, two drafts, orders and reviews.

Seeded buyer accounts (`ada@example.com`, `tomas@example.com`, `ingrid@example.com`,
`yusuf@example.com`, `clara@example.com`, `noel@example.com`) can be signed into the same
way to see order history and review flows. `margit@example.com` is suspended so the blocked
screen can be inspected.

## What is real and what is simulated

| Area | Status |
| --- | --- |
| Catalog, shops, carts, orders, reviews, roles, settings | Real logic against a persistent local database (see below) |
| Checkout | **Simulated.** Card numbers are never transmitted or charged. `4242…` succeeds, `4000 0000 0000 0002` is declined |
| Order fulfilment, stock decrement, review gating | Real state transitions with server-side totals and stock checks |
| Email | Not connected. The OTP is shown in-app rather than sent |
| Product images | Original generated still lifes committed under `public/img` |
| Payouts, tax, shipping carriers, chat, social login | Out of scope by design |

## Data layer

The app talks to one typed API layer (`src/lib/api/`) and never to storage directly.

- **Shipped driver:** a versioned, browser-persistent store (`src/lib/api/db.ts`) seeded on
  first load with 7 shops, 24 listings, 4 categories, ~55 reviews and 16 orders spread over
  12 weeks. Seeding is idempotent: it runs only when the catalog is empty. All writes go
  through a single synchronous mutation function, which is what makes stock decrement and
  order creation atomic, and totals are always recalculated from current prices.
- **Relational target:** `supabase/migrations/0001_atelier_schema.sql` contains the full
  PostgreSQL schema, RLS policies, the first-user-owner trigger, rating aggregates and a
  `place_order()` function that checks stock and recalculates totals inside one transaction.

**The migration has not been applied to a hosted database and is not wired into the running
app.** Before production use, create a dedicated project, apply the migration, review the
security advisors, and replace the local driver behind the same API surface. Nothing in the
UI needs to change to do that.

To reset the demo data, clear the site's local storage (`atelier.market.db.v1`) and reload.

## Roles

| Role | How you get it | Can do |
| --- | --- | --- |
| Guest | Default | Browse, search, filter, cart (local), read reviews and shops |
| Buyer | First sign-in | Checkout, orders, wishlist, reviews on delivered items |
| Seller | `/sell` (auto-approved here) or an owner grant | Own listings, own orders, review replies, shop branding |
| Owner | First account, or an owner grant | Analytics, categories, users, curation, platform settings |

Guests hitting a protected route are sent to `/signin?next=…` and returned afterwards. A
seller visiting `/admin` sees a "not available for your account" screen. A suspended account
only ever sees the blocked screen.

## Routes

Storefront: `/`, `/browse`, `/search`, `/product/:slug`, `/shop/:slug`, `/shops`, `/cart`,
`/checkout`, `/order/:id/confirmation`, `/signin`, `/account`, `/account/orders`,
`/account/orders/:id`, `/account/wishlist`, `/sell`, `*` (404).

Seller console: `/seller`, `/seller/products`, `/seller/products/new`,
`/seller/products/:id/edit`, `/seller/orders`, `/seller/reviews`, `/seller/shop`.

Owner console: `/admin`, `/admin/categories`, `/admin/users`, `/admin/featured`,
`/admin/settings`.

## Design system

Warm parchment neutrals, ink type, brass accent. Tokens live in `src/styles/tokens.css` and
are consumed through Tailwind (`src/../tailwind.config.js`) so no component carries a raw
hex value. Fraunces for display, Inter for UI. Light and dark are both fully tokenised,
including charts and tables, and the preference persists.

The accent colour is a CSS variable written from platform settings, so the owner can change
it (preset or custom hex, with a contrast readout) and the whole site follows without a
rebuild. Text on the accent is chosen automatically for AA contrast.

## Accessibility & performance

Skip-free landmark structure with one `h1` per page, labelled inputs with `aria-describedby`
errors, 2px accent focus rings, focus-trapped modals and drawers that restore focus on close,
keyboard-operable filters, gallery, checkout and consoles, and `prefers-reduced-motion`
support throughout. Route chunks are split per surface, images are lazy-loaded with reserved
aspect ratios to avoid layout shift.

## Stack

React 18, TypeScript, Vite, Tailwind CSS, React Router, Recharts, Lucide.

## Scripts

- `npm run dev` — development server
- `npm run build` — typecheck and production build
- `npm run preview` — preview the production build
