import { z } from "zod";
import { db } from "./db";
import { hashToken } from "./auth";
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export async function limited(key: string, max = 15) {
  const c = await db(),
    now = Date.now();
  const r = await c.execute({
    sql: `INSERT INTO rate_limits(key,count,expires) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires<? THEN 1 ELSE count+1 END, expires=CASE WHEN expires<? THEN ? ELSE expires END RETURNING count`,
    args: [hashToken(key), now + 900000, now, now, now + 900000],
  });
  if (Number(r.rows[0].count) > max) throw new HttpError(429, "rate_limit");
}
export function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const expected = new URL(process.env.APP_URL || req.url).origin;
  if (origin !== expected) throw new HttpError(403, "origin");
}
export async function json(req: Request) {
  if (Number(req.headers.get("content-length") || 0) > 30000)
    throw new HttpError(413, "too_large");
  const body = await req.text();
  if (body.length > 30000) throw new HttpError(413, "too_large");
  try {
    return JSON.parse(body);
  } catch {
    throw new HttpError(400, "invalid");
  }
}
export function failure(e: unknown) {
  if (e instanceof HttpError)
    return Response.json({ error: e.code }, { status: e.status });
  if (e instanceof z.ZodError)
    return Response.json({ error: "invalid" }, { status: 400 });
  console.error(
    "Shop request failed",
    e instanceof Error ? e.message : "unknown",
  );
  return Response.json({ error: "server" }, { status: 500 });
}
