import { cookies } from "next/headers";
import {
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  createHash,
} from "node:crypto";
import { promisify } from "node:util";
import { db } from "./db";
const scrypt = promisify(scryptCb);
export type User = { id: string; email: string; name: string; role: string };
export const hashToken = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return (
    salt + ":" + ((await scrypt(password, salt, 64)) as Buffer).toString("hex")
  );
}
export async function checkPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  const actual = (await scrypt(password, salt, 64)) as Buffer;
  const expected = Buffer.from(key, "hex");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get("shop_session")?.value;
  if (!token) return null;
  const result = await (
    await db()
  ).execute({
    sql: "SELECT u.id,u.email,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?",
    args: [hashToken(token), Date.now()],
  });
  return (result.rows[0] as unknown as User) || null;
}
export async function createSession(userId: string) {
  const c = await db();
  const jar = await cookies();
  const old = jar.get("shop_session")?.value;
  if (old)
    await c.execute({
      sql: "DELETE FROM sessions WHERE token=?",
      args: [hashToken(old)],
    });
  await c.execute({
    sql: "DELETE FROM sessions WHERE expires<?",
    args: [Date.now()],
  });
  const token = randomBytes(32).toString("hex");
  await c.execute({
    sql: "INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)",
    args: [hashToken(token), userId, Date.now() + 30 * 86400000],
  });
  jar.set("shop_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.APP_URL?.startsWith("https://") ??
      process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 30 * 86400,
  });
}
