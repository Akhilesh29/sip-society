# Sip Society

Gen Z, premium, small-menu coffee chain for Delhi and Gurugram. Customers order and pay in the app, walk in and collect from a shelf with a pickup code. No cashier queue.

Inspired by the Luckin Coffee model (small stores, app-first ordering, data-driven operations), adapted for India: UPI payments, WhatsApp, Gen Z culture.

**Current phase: v0.** This repo is the local demo: customer app, store dashboard, and API. Payments and OTP are mocked so you can run everything locally with zero setup. Menu and orders live in memory and reset when the server restarts. Later phases (v1, v2, v3) are specified in [Build phases](#8-build-phases) and are not started yet.

## Preview

v0 on a phone-sized screen. Home, bag, pickup, and the store queue.

| Home | Bag |
| --- | --- |
| <img src="docs/preview/home.jpg" alt="Home with the weekly drop, outlet pills and crowd favourites" width="260"> | <img src="docs/preview/bag.png" alt="Bag with Orange Espresso Tonic ready to pay with UPI" width="260"> |

| Pickup | Store |
| --- | --- |
| <img src="docs/preview/pickup.png" alt="Pickup screen with the code and shelf QR" width="260"> | <img src="docs/preview/store.png" alt="Store queue with a ready order at Cyber Hub" width="260"> |

---

## 1. Quick start

Requirements: Node.js 18.17 or newer.

```bash
npm install
npm run dev
```

Open:

| URL | What |
|---|---|
| http://localhost:3000 | Customer app (use a phone-sized window or device mode in Chrome DevTools) |
| http://localhost:3000/store | Store tablet dashboard |

### Demo walkthrough

1. Open the customer app. Tap **Grab the drop** or any drink, customize it, tap **Add to bag**.
2. Open the bag from the orange bar. Tap **Log in to pay**. Use any 10 digit mobile number (starts with 6 to 9) and OTP `1234`.
3. Tap **Pay with UPI** (mocked). The tracker opens.
4. By default the demo store auto-advances the order: brewing after 5 seconds, ready after 12 seconds. You then see the pickup code and QR, and XP is added.
5. To drive the store yourself, copy `.env.example` to `.env.local`, set `DEMO_AUTO=off`, restart, and use `/store` to press Start brewing, Mark ready and Picked up.
6. Open the **You** tab to see level, XP, streak and the aura quiz.

Production build: `npm run build && npm start`.

> Data is stored in server memory and resets when the server restarts. This is intentional for the demo.

---

## 2. Product overview

**Brand:** Sip Society. Voice: cheeky, short, Hinglish-friendly, never corporate. Direction line: "Coffee, but make it unhinged."

**Target user:** 18 to 32, urban, students and young professionals, Instagram-native, pays with UPI.

**Launch outlets (Delhi and Gurugram):** Cyber Hub, Golf Course Road (Gurugram); Connaught Place, Hauz Khas (Delhi). Suggested cluster: 2 outlets in Gurugram (corporate crowd) and 2 in Delhi (college and cafe crowd) to compare ordering behaviour.

**Launch goals (measured at the v3 pilot):** 40 percent of customers reorder within 14 days, 70 percent or more of orders placed in-app, order-to-ready under 5 minutes.

### Scope

The full product is the left column. v0 only ships the rows marked there. The rest lands in v1, v2 or v3.

| In the product | Out of every phase |
|---|---|
| Customer PWA: OTP login, outlet pick, menu, customizer, bag, UPI checkout, live tracking, pickup code, XP and levels, streaks, weekly drop, aura quiz, invite link | Native apps, home delivery, table service, gift cards, subscriptions, multi-language |
| Store dashboard: live queue, status buttons, stock toggles | |
| Admin: menu, prices, outlets, drops, coupons, analytics | |
| Push and WhatsApp order updates | |

> v0 implements the customer app and the store queue, with demo OTP and mock UPI. Stock toggles, admin, push, WhatsApp, coupons and real payments wait for later phases.

---

## 3. Menu (six drinks only)

Prices are GST-inclusive and indicative. Confirm final pricing and GST treatment with a CA, and test prices with real customers before fixing them.

| ID | Drink | Description | Base price |
|---|---|---|---|
| 1 | Orange Espresso Tonic | Double shot over sparkling tonic and fresh orange | ₹289 |
| 2 | Pistachio Kesar Cloud Latte (weekly drop) | Saffron espresso, pistachio cream, salted cloud foam | ₹399 |
| 3 | Coconut Cloud Latte | Coconut milk, single-origin espresso, toasted coconut | ₹349 |
| 4 | Dirty Matcha | Ceremonial matcha, oat milk, one shot of espresso | ₹389 |
| 5 | Spanish Latte | Condensed milk, double ristretto, velvet texture | ₹329 |
| 6 | Nitro Cold Brew | Chikmagalur single-origin, 18-hour steep, nitro pour | ₹319 |

Why six: simple training, small stock, consistent quality, and faster ticket times.

### Customization (applies to every drink)

| Option | Choices | Price delta |
|---|---|---|
| Size | Small / Medium (default) / Large | +₹0 / +₹30 / +₹60 |
| Milk | Dairy (default) / Oat / Almond | +₹0 / +₹40 / +₹40 |
| Sweetness | 0% / 50% / 100% (default) | none |
| Extra shot | Off (default) / On | +₹40 |

**Line price = base + size + milk + extra shot.** Example: Pistachio Kesar Cloud Latte, Large, Oat, extra shot = 399 + 60 + 40 + 40 = ₹539. Defined in `lib/data.ts` (`linePrice`) and always recomputed on the server.

---

## 4. Screens and behaviour

Mobile-first, content max width 480px, centered on desktop, floating bottom tab bar (Home, Menu, You).

- **Home:** wordmark and XP chip; hero headline "Caffeine, but make it unhinged." with a tilted cup that wobbles on tap; yellow marquee strip; weekly drop card with live countdown; outlet pills; top four drinks.
- **Menu:** all six drinks in a two-column grid of tilted sticker cards.
- **You:** level card with progress bar, 7-day streak squares, invite card, aura quiz.
- **Customizer sheet:** size, milk, sweetness, extra shot, live price on the "Add to bag" button.
- **Bag sheet:** lines with option summary, outlet, GST-inclusive total, pay button. Asks for login first if needed.
- **Login sheet:** phone number and OTP (demo OTP `1234`).
- **Tracker sheet:** Order received, Brewing your drink, Ready for pickup. When ready: pickup code and QR-style tile.
- **Toasts:** pista-green pill at the top for added to bag, XP earned, invite copied.
- **Store dashboard (`/store`):** outlet selector, live queue sorted oldest first, one-tap status buttons.

## 5. Gamification rules

| Rule | Value |
|---|---|
| XP per order | round(order total / 10), awarded when the order becomes `ready` |
| Levels | every 250 XP: Decaf NPC, Sip Apprentice, Latte Menace, Espresso Menace, Caffeine Deity |
| Streak | +1 per calendar day with a completed order, max 7, resets after a missed day. Day 7 should grant a free drink coupon (roadmap) |
| Referral | Referrer and friend each get a free drink after the friend's first completed order, max 3 rewards per referrer per month (roadmap) |
| Weekly drop | One drink, 48 hour window, with countdown. Currently anchored to the unix epoch so all clients agree (`dropEndsAt` in `lib/data.ts`). Admin scheduling is in the roadmap |
| Aura quiz | 4 answers map to Deadline Demon, Soft Launch, Main Character, Chai Council |

---

## 6. Architecture

```
app/
  page.tsx, App.tsx          Customer PWA (client component)
  store/page.tsx             Store tablet dashboard
  layout.tsx, globals.css    Shell, fonts, design tokens
  api/
    menu/route.ts            GET  menu, options, outlets, drop
    auth/route.ts            POST demo OTP login
    me/route.ts              GET  profile, XP, level, streak
    orders/route.ts          POST create order, GET store queue
    orders/[id]/route.ts     GET  order (polled), PATCH store status
    orders/[id]/pay/route.ts POST mock UPI payment
lib/
  data.ts                    Menu, options, outlets, levels, pricing
  db.ts                      In-memory store, order state, XP and streak
```

**Stack (v0):** Next.js 14 (App Router), React 18, TypeScript strict, plain CSS with design tokens. No database or external service is needed to run v0. v1 adds PostgreSQL. v2 adds realtime and a small admin. v3 adds notifications and the pilot hardening.

### Order state machine

`payment_pending` then `paid` then `brewing` then `ready` then `picked_up`. Side exits: `cancelled` (and `refunded` in production). Only the store may move an order from `paid` onward. Transitions only go forward; invalid moves return HTTP 409.

### API reference

| Method and path | Body or query | Result |
|---|---|---|
| GET `/api/menu` | none | menu, sizes, milks, sweets, shotPrice, outlets, levels, drop |
| POST `/api/auth` | `{ phone, otp }` | user profile (OTP `1234` in demo) |
| GET `/api/me?phone=` | none | user, XP, streak, level |
| POST `/api/orders` | `{ phone, outletId, items:[{menuId,size,milk,sweet,shot}] }` | order with server-computed prices, status `payment_pending` |
| POST `/api/orders/:id/pay` | none | order marked `paid` (mock) |
| GET `/api/orders/:id` | none | order and status (polled by the tracker every 1.5s) |
| GET `/api/orders?outlet=` | none | live orders for the store queue |
| PATCH `/api/orders/:id` | `{ status }` | store advances the order |

Security rules already enforced: phone validation, outlet validation, item and option validation, 1 to 10 drinks per order, **prices always recomputed server-side**, forward-only state transitions.

---

## 7. Design system

**Direction:** neo-brutalist sticker aesthetic with Indian pop energy. Thick outlines, hard offset shadows, slightly tilted cards, grain texture, saturated colours on a deep purple base. All tokens live in `app/globals.css`.

### Colour tokens

| Token | Dark (default) | Light |
|---|---|---|
| `--bg` | #22093F | #FFF3D6 |
| `--bg2` | #331258 | #FFE3A6 |
| `--ink` (text) | #FFF3D6 | #22093F |
| `--mut` (muted) | #C9B6E8 | #6B4F8F |
| `--line` (borders) | #FFF3D6 | #22093F |
| `--sh` (shadow) | #0B0216 | #22093F |

Accents (both themes): `--k` kesar orange #FF7A1A, `--g` gulabi pink #FF4FA3, `--p` pista green #A8F0B5, `--y` mango yellow #FFD23F. Text on any accent card is always `--dk` #22093F. Theme follows `prefers-color-scheme`.

### Type

- One family everywhere: **SF** through the system stack in `--font` (`-apple-system`, `SF Pro Text`, `SF Pro Display`, then `system-ui`, Segoe UI, Roboto). Apple devices render real SF; others fall back to their system font. SF is not embedded as a web font because Apple's licence does not allow it.
- Display: 800, letter-spacing -0.03em (logo, headlines, prices, countdown, level names). Body and UI: 400 and 600.
- Scale: hero `clamp(42px, 12.5vw, 60px)` line-height 0.95; section titles 26px; card titles 18px; body 16px; small 13 to 14px.
- Sentence case everywhere. No all-caps labels, no arrow glyphs on buttons.

### Shape, borders, shadows

- 2.5px solid `--line` on cards, pills, buttons, sheets.
- Radius: cards 20px, sheets 26px top, pills fully round, buttons 14px.
- Hard offset shadows only: cards `5px 5px 0 --sh`, buttons `3px 3px 0 --g`, primary `4px 4px 0 --sh`. Buttons translate 3px and lose the shadow on press.
- Tilt: alternate -1.2deg and +1deg on menu cards, -1deg on the drop card.
- Grain: fixed noise overlay at about 7 percent opacity.

### Components

| Component | Spec |
|---|---|
| Primary button (`.btn.big`) | Pink background, deep purple text, 17px |
| Secondary button (`.btn`) | Deep purple background, ink text, pink hard shadow |
| Pill | Transparent with border; selected = ink background |
| Menu card | Accent background, emoji or image, name, description, price, round plus |
| Bottom sheet | Slides up, max height 88 percent, safe-area padding, dim backdrop |
| Tab bar | Floating rounded pill, active tab pink |
| Cart bar | Orange bar above the tab bar with count and total |
| Progress bar | 18px, gradient pink to orange to yellow |
| Toast | Pista pill at top, 2.2 seconds |
| Marquee | Yellow full-bleed band, 16 second linear loop |

### Motion

For action feedback and one hero moment only. Cup float (4s) and tap wobble (0.5s); marquee loop; sheet slide-up 0.3s; cart bar pop 0.3s; toast slide 0.35s; progress width 0.6s. `prefers-reduced-motion` disables all of it.

### Accessibility and copy

- Visible focus (3px yellow outline), aria-labels on icon buttons, tap targets 44px or more, WCAG AA contrast, iOS and Android safe areas.
- Copy examples: "Added. Good taste.", "On it.", "Come grab it!", "Max level. Touch grass." Errors say what went wrong and how to fix it, and do not apologise.

---

## 8. Build phases

Four phases. Finish and push one before starting the next. v0 is the phase in this repo today.

| Phase | Name | One-line outcome |
|---|---|---|
| v0 | Local demo | Order a drink on your laptop. OTP, UPI and the database are faked. |
| v1 | Orders that stick | A real signup and a real UPI payment survive a server restart. |
| v2 | A store can run the shift | Staff run the queue, stock and the menu without the demo auto-advance. |
| v3 | Pilot two outlets | Push, WhatsApp, coupons and a security pass, then Cyber Hub plus one Delhi outlet. |

### v0 — Local demo (building this now)

Prove the product loop with no accounts, no money and no hosted database.

**Build**

- Customer PWA: home, menu, customizer, bag, outlet pick, demo login (OTP `1234`), mock UPI, tracker, pickup code, XP, levels, streak, weekly drop countdown, aura quiz, invite copy.
- Store tablet at `/store`: outlet filter, live queue, Start brewing, Mark ready, Picked up.
- API in `app/api/`: menu, auth, profile, create order, mock pay, poll status, patch status.
- Menu, options, outlets and `linePrice` in `lib/data.ts`. Users and orders in the in-memory `lib/db.ts`.
- Design system in `app/globals.css`. `DEMO_AUTO` advances a paid order when you are alone.

**Explicitly not in v0:** PostgreSQL, real OTP, real UPI, staff login, stock toggles, admin, push, WhatsApp, coupons, installable PWA, analytics.

**Done when:** section 1's walkthrough works after `npm install` and `npm run dev`. Restarting the server clears every order, and that is expected.

### v1 — Orders that stick

Replace the mocks that would lose or fake a paid order. Still one Next.js app.

**Build, in this order**

1. **Database.** PostgreSQL + Prisma. Move `lib/data.ts` and `lib/db.ts` into the tables below. Seed menu, options and outlets from `lib/data.ts`. API routes read and write the database. Prices stay recomputed on the server.
2. **Real auth.** Phone OTP via MSG91 or Twilio Verify. Rate limits (Redis). JWT in an httpOnly cookie. Remove `phone` query params and read the user from the session.
3. **Real payments.** Razorpay or Cashfree, UPI intent first. The client never marks an order `paid`. A signature-verified, idempotent webhook is the only path to `paid`. Store a payments row.
4. **Tests.** `linePrice`, the forward-only state machine, and the webhook: bad signature stays unpaid, a duplicate delivery does not double-charge or double-award XP.
5. **Deploy.** Host the app and a managed Postgres. Secrets live in the host env, never in git.

**Done when:** an order is still there after a restart, a bad OTP or a bad webhook cannot create a paid order, and a repeated webhook does not award XP twice. `DEMO_AUTO` may stay for local runs.

### v2 — A store can run the shift

Staff at one outlet run service with the demo auto-advance off.

**Build, in this order**

1. **Staff login** for `/store`, separate from the customer OTP.
2. **Live queue.** Deployed env sets `DEMO_AUTO=off`. A new paid order plays a sound on the store tablet.
3. **Realtime.** Replace the 1.5s poll with Server-Sent Events (WebSockets only if SSE is not enough). A paid order shows on the store within 2 seconds. Status changes reach the customer within 2 seconds.
4. **Stock.** Per-outlet stock toggles. An out-of-stock drink cannot be added to the bag.
5. **Outlet hours.** Open and close an outlet. A closed outlet cannot take a new order.
6. **Admin.** Edit a drink's name, description, base price and active flag. Schedule the weekly drop. Edit outlets. Prices are still computed on the server from stored base price and deltas.
7. **Installable PWA.** Manifest, icons, and a service worker that caches the menu for offline browsing. Checkout still needs a network.

**Done when:** customer and store browsers finish an order with auto-advance off, a stock-out hides that drink, and a refresh does not drop the queue.

### v3 — Pilot two outlets

Cyber Hub and one Delhi outlet (Connaught Place or Hauz Khas) can take real orders for a pilot.

**Build, in this order**

1. **Notifications.** Web push when the drink is ready. WhatsApp Business API updates for paid, brewing and ready.
2. **Rewards that pay out.** Day-7 streak coupon. Referral: referrer and friend each get a free drink after the friend's first completed order, max 3 rewards per referrer per month. Shareable aura result image.
3. **Coupons at checkout.** Validated on the server, capped, single use. The client never sends a discount amount.
4. **Analytics.** PostHog events: signup, outlet_selected, item_viewed, item_customized, added_to_bag, checkout_started, payment_success, payment_failed, order_ready, order_picked_up, invite_copied, quiz_completed.
5. **Privacy.** Explicit consent at signup. Account and data deletion, aligned with India's DPDP Act 2023.
6. **Hardening.** Accessibility pass, load test, security review. Light and dark themes pass contrast. Reduced-motion users see no animation.
7. **Pilot checklist (not code).** FSSAI licence and display, GST registration, shop and establishment licence, fire NOC, trademark, domain and social handles.

**Done when**

- A new user can sign up, order a customized drink, pay with UPI and collect it with the code, in under 2 minutes of app time.
- The price in the customizer always equals the server-computed price.
- A paid order appears on the store dashboard within 2 seconds, and status changes reach the customer within 2 seconds.
- Failed or abandoned payments never create a paid order. Duplicate webhooks never double-charge or double-award XP.

### v1 data model

| Table | Key fields |
|---|---|
| users | id, phone (unique), name, xp, level, streak_count, last_order_date, referral_code, referred_by, consent_at |
| outlets | id, name, city, lat, lng, is_open, hours, prep_capacity |
| menu_items | id, name, description, base_price, image_url, color_token, is_active, is_drop, drop_starts_at, drop_ends_at |
| options | id, group (size, milk, sweetness, shot), label, price_delta, is_default |
| outlet_stock | outlet_id, menu_item_id, is_available |
| orders | id, user_id, outlet_id, status, subtotal, discount, total, payment_status, pickup_code, created_at, ready_at |
| order_items | id, order_id, menu_item_id, size, milk, sweetness, shot, unit_price |
| payments | id, order_id, provider, provider_order_id, provider_payment_id, status, raw_webhook |
| coupons, user_coupons | code, type, value, cap, expires_at, source, used_at |
| notifications | id, user_id, channel, template, status, sent_at |

### Non-functional requirements (held from v1 onward)

- **Performance:** LCP under 2.5s on a mid-range Android over 4G. Offline menu cache arrives in v2.
- **Reliability:** idempotent payments (v1). Order status survives refresh and reconnect.
- **Security:** OTP rate limiting, httpOnly cookies, server-side price validation, webhook signature checks, no card data stored.
- **Privacy:** consent and deletion ship in v3. Do not collect more profile data than the phase needs.

---

## 9. Scaling the business (context)

1. **Prove it:** 3 to 5 outlets in one micro-market. Small kiosks (100 to 300 sq ft). Track orders per outlet per day, repeat rate, in-app share, acquisition cost.
2. **Densify:** 15 to 30 outlets in the same cities, central kitchen or roastery, own sourcing (Chikmagalur, Coorg), own delivery radius plus Swiggy and Zomato but push users to the app to avoid 20 to 30 percent aggregator commissions.
3. **Expand:** more cities, then franchise or partner model with strict SOPs and automated machines.
4. **Tech:** modular monolith first, then split orders, payments and notifications. Add demand forecasting, auto-replenishment, customer data platform and AI site selection.
5. **Watch-outs:** discount addiction, cannibalising your own outlets, store staff turnover, aggregator dependence, keeping clean books from day one.

---

## 10. How we ship (code push)

One phase, one code push to GitHub, then stop. The current push is **v0 on `main`**. v1, v2 and v3 are not branches yet. Do not start the next phase until this one is pushed and the walkthrough still passes.

Each phase is about **10 commits** on `main`, oldest slice first, so the history reads as the product being built. Commit subjects stay short: `feat:`, `fix:`, `chore:` or `docs:`, then why the slice exists.

**v0's ten commits**

1. `chore: scaffold the Next.js app`
2. `feat: add design tokens and the app shell`
3. `feat: define the menu, outlets and server-side pricing`
4. `feat: keep orders, XP and streaks in memory`
5. `feat: serve the menu and a demo OTP login`
6. `feat: create orders, mock UPI payment and store status changes`
7. `feat: build the customer ordering app`
8. `feat: add the store queue dashboard`
9. `chore: add the demo env switch and editor rules`
10. `docs: record the product spec and the v0 to v3 build plan`

**Before a push**

1. `npm run build` passes.
2. Walk section 1. For v1 and later, also walk that phase's "Done when" list.
3. Do not commit `node_modules`, `.next`, `.env.local`, or any secret. `.env.example` is the only env file in git.
4. Push `main`. Tag the phase (`v0`, `v1`, `v2`, `v3`) on that commit.

**Working in Cursor**

1. Open this folder. `.cursorrules` points here. The current phase is v0 until a later phase is explicitly requested.
2. Ask for one slice inside the current phase. Example for the first v1 slice: *"Start v1. Add Prisma with PostgreSQL, create the schema from the data model table, seed from lib/data.ts, and point the API routes at the database. Keep prices recomputed on the server."*
3. Prices, outlets and copy become admin-editable in v2. Until then they live in `lib/data.ts`.
