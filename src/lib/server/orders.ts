import type { Row } from "@libsql/client";
import { db } from "./db";
import { type CartItem, type Order, price, totals } from "../catalog";
import { randomUUID } from "node:crypto";
import { HttpError } from "./http";
import type { Address } from "../catalog";
export function parseOrder(r: Row): Order {
  return {
    id: String(r.id),
    userId: String(r.user_id),
    items: JSON.parse(String(r.items)),
    address: JSON.parse(String(r.address)),
    subtotal: Number(r.subtotal),
    shipping: Number(r.shipping),
    total: Number(r.total),
    status: r.status as Order["status"],
    payment: String(r.payment),
    tracking: String(r.tracking),
    createdAt: String(r.created_at),
    ...(r.email ? { email: String(r.email) } : {}),
  };
}
export async function cartFor(userId: string): Promise<CartItem[]> {
  const r = await (
    await db()
  ).execute({
    sql: "SELECT id,design FROM cart WHERE user_id=? ORDER BY rowid",
    args: [userId],
  });
  return r.rows.map((r) => ({ ...JSON.parse(String(r.design)), id: r.id }));
}
export async function createOrder(
  userId: string,
  address: Address,
  key: string,
  payment: string,
) {
  const c = await db();
  const tx = await c.transaction("write");
  try {
    const existing = await tx.execute({
      sql: "SELECT * FROM orders WHERE user_id=? AND request_key=?",
      args: [userId, key],
    });
    if (existing.rows[0]) {
      await tx.commit();
      return parseOrder(existing.rows[0]);
    }
    const rows = await tx.execute({
      sql: "SELECT id,design FROM cart WHERE user_id=?",
      args: [userId],
    });
    const items = rows.rows.map((row) => {
      const design = JSON.parse(String(row.design)) as CartItem;
      return { ...design, id: String(row.id), unitPrice: price(design) };
    });
    if (!items.length) throw new HttpError(400, "empty_cart");
    const t = totals(items),
      id = randomUUID();
    await tx.execute({
      sql: "INSERT INTO orders(id,user_id,items,address,subtotal,shipping,total,payment,request_key) VALUES(?,?,?,?,?,?,?,?,?)",
      args: [
        id,
        userId,
        JSON.stringify(items),
        JSON.stringify(address),
        t.subtotal,
        t.shipping,
        t.total,
        payment,
        key,
      ],
    });
    await tx.execute({
      sql: "DELETE FROM cart WHERE user_id=?",
      args: [userId],
    });
    await tx.commit();
    return {
      id,
      userId,
      items,
      address,
      ...t,
      status: "pending",
      payment,
      tracking: "",
      createdAt: new Date().toISOString(),
    } as Order;
  } catch (e) {
    await tx.rollback();
    throw e;
  } finally {
    tx.close();
  }
}
