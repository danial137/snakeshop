import { stripe, applyPayment } from "@/lib/server/payment";
export const runtime = "nodejs";
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret)
    return Response.json(
      { error: "Webhook is not configured" },
      { status: 503 },
    );
  let event;
  try {
    event = stripe().webhooks.constructEvent(
      await req.text(),
      req.headers.get("stripe-signature") || "",
      secret,
    );
  } catch {
    return Response.json({ error: "Invalid signature" }, { status: 400 });
  }
  try {
    if (
      event.type === "checkout.session.completed" ||
      event.type === "checkout.session.async_payment_succeeded"
    )
      await applyPayment(event.data.object);
    return Response.json({ received: true });
  } catch {
    return Response.json({ error: "Retry later" }, { status: 500 });
  }
}
