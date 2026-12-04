# SnakeShop

A bilingual Next.js shop for made-to-order phone cases. Customers upload an image, choose a phone model and case options, adjust the crop, review the bag, enter a delivery address and track the order. Staff can review artwork and update fulfillment from the dashboard.

## Run locally

Use Node.js 24 and pnpm.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). Sign up from the navigation. SQLite tables are created automatically when the app first needs the database. The default database is `data/shop.db`.

Grant the dashboard role only to a trusted existing account:

```sh
pnpm admin you@example.com
```

Open `/dashboard`. To revoke access, run the same command with `revoke` after the email. Roles are read from the database, so changes apply to existing sessions.

## Payments and shipping

The default payment mode is **manual**. Place an order locally to test the complete checkout. The order is saved as **Awaiting payment**. Staff can confirm receipt, move it into production, add a shipment tracking number and mark it delivered. Manual payment confirmation is a staff action and never charges a customer.

For hosted Stripe Checkout, copy `.env.example` to `.env.local` or configure the variables on the host. Set `PAYMENT_MODE=stripe`, `APP_URL` to the canonical shop origin, and set `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET`. Register the endpoint `/api/payments/webhook` with the events `checkout.session.completed` and `checkout.session.async_payment_succeeded`. Test with Stripe test keys first. The signed webhook confirms paid orders against their stored Checkout Session, amount and USD currency. See [Stripe Checkout fulfillment](https://docs.stripe.com/checkout/fulfillment).

The starting catalog uses USD, a $29 base price and $5 shipping, waived at $75. Edit the model list and pricing in `src/lib/catalog.ts` before taking real orders. Confirm delivery zones, taxes, customer support and final shop policies for your business before going live. Shipping status and tracking are managed by staff. The app does not purchase shipping labels or send email.

## Storage and deployment

The production build runs on a Node.js host. Use a persistent volume for SQLite or set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` for hosted libSQL. A file database on Vercel is rejected because deployments need shared durable storage. Use a clean production database and HTTPS; set `APP_URL` to your public origin. Back up the database, including customer artwork. For higher volume, move artwork to private object storage with authorized download links.

The case preview approximates camera cutouts. The dashboard gives staff the uploaded artwork and the customer's model, material, finish, color and crop settings. Match those settings to your manufacturer's template before printing. Registration uses the shop's email/password accounts and the account page supports changing an existing password. The original, unfinished Kinde integration has been replaced. Email verification and automated email recovery require an email provider. Have a support process in place before opening registration to real customers.

## Verification

```sh
pnpm lint
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```
