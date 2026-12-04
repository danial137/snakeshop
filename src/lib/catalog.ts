import { z } from "zod";
export const models = [
  "iPhone 13",
  "iPhone 14",
  "iPhone 15",
  "iPhone 16",
  "iPhone 16 Pro",
  "iPhone 17",
  "iPhone 17 Pro",
] as const;
export const colors = {
  black: "#202523",
  sage: "#a8bda6",
  cream: "#eee9dc",
  navy: "#263c55",
} as const;
export const designSchema = z.object({
  imageId: z.string().uuid(),
  model: z.enum(models),
  color: z.enum(["black", "sage", "cream", "navy"]),
  finish: z.enum(["matte", "gloss"]),
  material: z.enum(["silicone", "tough"]),
  zoom: z.number().min(1).max(3),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  quantity: z.number().int().min(1).max(10),
});
export type Design = z.infer<typeof designSchema>;
export type CartItem = Design & { id: string; unitPrice: number };
export const addressSchema = z.object({
  name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(6).max(30),
  address: z.string().trim().min(5).max(300),
  city: z.string().trim().min(2).max(100),
  postal: z.string().trim().min(2).max(20),
  country: z.string().trim().min(2).max(80),
});
export type Address = z.infer<typeof addressSchema>;
export function price(d: Pick<Design, "material" | "finish">) {
  return (
    2900 +
    (d.material === "tough" ? 1000 : 0) +
    (d.finish === "gloss" ? 400 : 0)
  );
}
export function totals(items: CartItem[]) {
  const subtotal = items.reduce((s, i) => s + price(i) * i.quantity, 0);
  const shipping = subtotal >= 7500 || !subtotal ? 0 : 500;
  return { subtotal, shipping, total: subtotal + shipping };
}
export function money(cents: number, locale = "en") {
  return new Intl.NumberFormat(locale === "fa" ? "fa-IR" : "en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}
export const statuses = [
  "pending",
  "paid",
  "production",
  "shipped",
  "delivered",
  "cancelled",
] as const;
export type Status = (typeof statuses)[number];
export type Order = {
  id: string;
  userId: string;
  items: CartItem[];
  address: Address;
  subtotal: number;
  shipping: number;
  total: number;
  status: Status;
  payment: string;
  tracking: string;
  createdAt: string;
  email?: string;
};
export const statusText = {
  en: {
    pending: "Awaiting payment",
    paid: "Payment received",
    production: "In production",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled",
  },
  fa: {
    pending: "در انتظار پرداخت",
    paid: "پرداخت دریافت شد",
    production: "در حال ساخت",
    shipped: "ارسال شده",
    delivered: "تحویل داده شد",
    cancelled: "لغو شده",
  },
};
export function canTransition(from: Status, to: Status, payment: string) {
  if (from === to) return true;
  return (
    {
      pending: payment === "manual" ? ["paid", "cancelled"] : [],
      paid: ["production"],
      production: ["shipped"],
      shipped: ["delivered"],
      delivered: [],
      cancelled: [],
    } as Record<Status, string[]>
  )[from].includes(to);
}
