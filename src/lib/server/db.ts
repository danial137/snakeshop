import { createClient, type Client } from "@libsql/client";
import { mkdirSync } from "node:fs";
const globalDb = globalThis as unknown as {
  shopDb?: Client;
  shopReady?: Promise<void>;
};
export async function db() {
  if (!globalDb.shopDb) {
    const url = process.env.DATABASE_URL || "file:./data/shop.db";
    if (process.env.VERCEL && url.startsWith("file:"))
      throw new Error(
        "Configure a durable DATABASE_URL before deploying on Vercel.",
      );
    if (url === "file:./data/shop.db") mkdirSync("data", { recursive: true });
    globalDb.shopDb = createClient({
      url,
      authToken: process.env.DATABASE_AUTH_TOKEN,
    });
  }
  if (!globalDb.shopReady)
    globalDb.shopReady = migrate(globalDb.shopDb).catch((e) => {
      globalDb.shopReady = undefined;
      throw e;
    });
  await globalDb.shopReady;
  return globalDb.shopDb;
}
async function migrate(c: Client) {
  await c.batch(
    [
      `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE NOT NULL, name TEXT NOT NULL, password TEXT, role TEXT NOT NULL DEFAULT 'customer')`,
      `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), expires INTEGER NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS images (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, data BLOB NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)`,
      `CREATE TABLE IF NOT EXISTS cart (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, design TEXT NOT NULL)`,
      `CREATE TABLE IF NOT EXISTS orders (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, items TEXT NOT NULL, address TEXT NOT NULL, subtotal INTEGER NOT NULL, shipping INTEGER NOT NULL, total INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'pending', payment TEXT NOT NULL, tracking TEXT NOT NULL DEFAULT '', request_key TEXT NOT NULL, stripe_id TEXT, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, UNIQUE(user_id,request_key))`,
      `CREATE TABLE IF NOT EXISTS rate_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)`,
      `CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id)`,
      `CREATE INDEX IF NOT EXISTS cart_user ON cart(user_id)`,
      `CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires)`,
    ],
    "write",
  );
}
