import Stripe from "stripe";
import { db } from "./db";
import type { Order } from "../catalog";
import { HttpError } from "./http";
export function stripe() {
  if (!process.env.STRIPE_SECRET_KEY)
    throw new HttpError(503, "payment_unavailable");
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}
export async function paymentLink(order: Order) {
  if (order.payment !== "stripe" || order.status !== "pending")
    throw new HttpError(409, "invalid_status");
  const c = await db();
  const stored = await c.execute({
    sql: "SELECT stripe_id FROM orders WHERE id=?",
    args: [order.id],
  });
  const s = stripe();
  let previous: string | undefined;
  if (stored.rows[0]?.stripe_id) {
    previous = String(stored.rows[0].stripe_id);
    const old = await s.checkout.sessions.retrieve(previous);
    if (old.status === "open" && old.url) return old.url;
    if (old.status === "complete")
      throw new HttpError(409, "payment_processing");
  }
  const base = process.env.APP_URL;
  if (!base) throw new HttpError(503, "payment_unavailable");
  const session = await s.checkout.sessions.create(
    {
      mode: "payment",
      client_reference_id: order.id,
      metadata: { orderId: order.id },
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `SnakeShop • ${order.items.reduce((n, i) => n + i.quantity, 0)} custom case(s), including shipping`,
            },
            unit_amount: order.total,
          },
          quantity: 1,
        },
      ],
      success_url: new URL(`/orders/${order.id}?payment=returned`, base).href,
      cancel_url: new URL(`/orders/${order.id}?payment=cancelled`, base).href,
    },
    { idempotencyKey: `order-${order.id}-${previous || "initial"}` },
  );
  await c.execute({
    sql: "UPDATE orders SET stripe_id=? WHERE id=?",
    args: [session.id, order.id],
  });
  if (!session.url) throw new HttpError(502, "payment_unavailable");
  return session.url;
}
export async function applyPayment(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid" || !session.metadata?.orderId) return;
  const c = await db();
  // The server-priced amount and currency must match. Replayed events are harmless.
  await c.execute({
    sql: "UPDATE orders SET status='paid' WHERE id=? AND payment='stripe' AND status='pending' AND stripe_id=? AND total=? AND ?='usd'",
    args: [
      session.metadata.orderId,
      session.id,
      session.amount_total ?? -1,
      session.currency ?? "",
    ],
  });
}
