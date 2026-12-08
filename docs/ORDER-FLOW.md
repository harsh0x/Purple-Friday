# Order, Notification & Customer Flow Audit (`docs/ORDER-FLOW.md`)

1. **Register & Storefront Login** — **PARTIAL / BROKEN**:
   - Registration (`POST /api/auth/register`) creates `User` in DB/memory, but does not emit a `CustomerEvent` or `ADMIN` notification for new customer signups.
   - Storefront login (`src/lib/auth.ts`) allows staff/admin email (`admin@purplefriday.in` / staff roles) to sign into `/auth/login`, mixing admin and customer sessions.
2. **Profile, Phone, Email & Address Updates** — **PARTIAL / BROKEN**:
   - `PATCH /api/account/phone`, `POST /api/account/email/confirm`, and `/api/account/addresses` persist changes, but do not record `CustomerEvent` timeline rows, and customer detail in Admin lacks a unified `Recent changes` (`CustomerEvent`) feed, verified badge, and WhatsApp/mailto/copy helpers.
3. **Place Order & Order Ownership** — **BROKEN**:
   - `POST /api/orders` stores `userId` only when signed in at checkout. Guest orders have `userId: null`.
   - `GET /api/orders/user` queries DB `where: { OR: [{ userId }] }` — guest orders placed before login/verification are NOT attached to `userId` on email verification, causing `Orders (0)` on `/account`.
   - `/account` pages & APIs lack `force-dynamic` / `revalidatePath` + live 20s polling, causing stale counts/timelines.
4. **Admin Sees Customer & Order** — **WORKS (PARTIAL)**:
   - Admin `/admin/orders` and `/admin/customers` list DB/store orders, but Customer detail lacks `CustomerEvent` history, verified email badge, and admin-to-customer direct messaging (`MessageLog` + WhatsApp/Email/In-app).
5. **Status Flow & Timeline (`OrderEvent`)** — **PARTIAL / BROKEN**:
   - `changeOrderStatus()` exists in `src/server/orders/state-machine.ts`, but `OrderEvent` lacks a `visible` flag for customer-only vs internal notes, and Admin order actions lack a `"Add tracking update"` note, `"Mark shipped"` courier/AWB/tracking URL/expected delivery form, and unified `notify()` + customer timeline sync.
6. **Notifications Scoping (`Notification`)** — **BROKEN**:
   - `Notification` has only `userOrRole` (no `audience` or `userId`). `notifyAdmin()` calls `notify("admin_alert", adminEmail)` which writes `userOrRole: adminEmail`. When Admin signs into `/account`, `GET /api/account/notifications` returns all `ADMIN` alerts ("New Order Received", "Customer Cancelled Order").
7. **Customer Tracking & Public `/track-order`** — **PARTIAL**:
   - `/account/orders/[id]` and `/track-order` exist, but need the Amazon/Flipkart-style 5-step mapped stepper (`Placed -> Design proof -> In production -> Shipped -> Delivered`), courier tracking link, expected delivery date, visible `OrderEvent` history, generic error on `/track-order`, and 20s visibility-aware polling.
