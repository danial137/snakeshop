import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { db } from "@/lib/server/db";
import {
  currentUser,
  createSession,
  hashPassword,
  checkPassword,
  hashToken,
} from "@/lib/server/auth";
import {
  sameOrigin,
  json,
  failure,
  HttpError,
  limited,
} from "@/lib/server/http";
import {
  addressSchema,
  designSchema,
  price,
  statuses,
  canTransition,
} from "@/lib/catalog";
import { cartFor, createOrder, parseOrder } from "@/lib/server/orders";
import { paymentLink } from "@/lib/server/payment";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path: string[] }> };
const authSchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((v) => v.toLowerCase()),
  password: z.string().min(10).max(128),
  name: z.string().trim().min(2).max(80).optional(),
});
async function handle(req: Request, ctx: Ctx) {
  try {
    const { path } = await ctx.params;
    const route = path[0],
      id = path[1];
    if (req.method !== "GET") sameOrigin(req);
    const c = await db();
    if (route === "register" || route === "login") {
      if (req.method !== "POST") throw new HttpError(405, "method");
      const input = authSchema.parse(await json(req));
      await limited(`auth:${input.email}`, 12);
      const found = await c.execute({
        sql: "SELECT * FROM users WHERE email=?",
        args: [input.email],
      });
      let userId = String(found.rows[0]?.id || "");
      if (route === "register") {
        if (found.rows[0] || !input.name)
          throw new HttpError(400, "registration");
        userId = randomUUID();
        await c.execute({
          sql: "INSERT INTO users(id,email,name,password) VALUES(?,?,?,?)",
          args: [
            userId,
            input.email,
            input.name,
            await hashPassword(input.password),
          ],
        });
      } else {
        const valid = await checkPassword(
          input.password,
          String(
            found.rows[0]?.password ||
              "00000000000000000000000000000000:" + "0".repeat(128),
          ),
        );
        if (!found.rows[0] || !valid) throw new HttpError(401, "credentials");
      }
      await createSession(userId);
      return Response.json({ ok: true });
    }
    const user = await currentUser();
    if (!user) throw new HttpError(401, "unauthorized");
    if (route === "logout" && req.method === "POST") {
      const jar = await cookies();
      const token = jar.get("shop_session")?.value;
      if (token)
        await c.execute({
          sql: "DELETE FROM sessions WHERE token=?",
          args: [hashToken(token)],
        });
      jar.delete("shop_session");
      return Response.json({ ok: true });
    }
    if (route === "password" && req.method === "POST") {
      const input = z
        .object({
          current: z.string().max(128),
          password: z.string().min(10).max(128),
        })
        .parse(await json(req));
      await limited(`password:${user.id}`);
      const r = await c.execute({
        sql: "SELECT password FROM users WHERE id=?",
        args: [user.id],
      });
      if (!(await checkPassword(input.current, String(r.rows[0].password))))
        throw new HttpError(400, "credentials");
      await c.batch(
        [
          {
            sql: "UPDATE users SET password=? WHERE id=?",
            args: [await hashPassword(input.password), user.id],
          },
          { sql: "DELETE FROM sessions WHERE user_id=?", args: [user.id] },
        ],
        "write",
      );
      await createSession(user.id);
      return Response.json({ ok: true });
    }
    if (route === "images") {
      if (req.method === "GET" && id) {
        const r = await c.execute({
          sql: "SELECT data FROM images WHERE id=? AND (user_id=? OR ?=1)",
          args: [id, user.id, user.role === "admin" ? 1 : 0],
        });
        if (!r.rows[0]) throw new HttpError(404, "not_found");
        return new Response(r.rows[0].data as ArrayBuffer, {
          headers: {
            "Content-Type": "image/webp",
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }
      if (req.method === "POST") {
        await limited(`uploads:${user.id}`, 30);
        const length = Number(req.headers.get("content-length") || 0);
        if (length > 4 * 1024 * 1024) throw new HttpError(413, "image_size");
        const reader = req.body?.getReader();
        if (!reader) throw new HttpError(400, "image_invalid");
        const chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
          const part = await reader.read();
          if (part.done) break;
          size += part.value.length;
          if (size > 4 * 1024 * 1024) {
            await reader.cancel();
            throw new HttpError(413, "image_size");
          }
          chunks.push(part.value);
        }
        let data: Buffer;
        try {
          const source = sharp(Buffer.concat(chunks), {
            limitInputPixels: 40000000,
          });
          const meta = await source.metadata();
          if (
            !["jpeg", "png", "webp"].includes(meta.format) ||
            !meta.width ||
            !meta.height ||
            meta.width < 300 ||
            meta.height < 300
          )
            throw new Error("image");
          data = await source
            .rotate()
            .resize({
              width: 1800,
              height: 2400,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 90 })
            .toBuffer();
        } catch {
          throw new HttpError(400, "image_invalid");
        }
        const imageId = randomUUID();
        await c.execute({
          sql: "INSERT INTO images(id,user_id,data) VALUES(?,?,?)",
          args: [imageId, user.id, data],
        });
        return Response.json({ id: imageId });
      }
    }
    if (route === "cart") {
      if (req.method === "GET")
        return Response.json({ items: await cartFor(user.id) });
      if (req.method === "POST" || req.method === "PATCH") {
        const design = designSchema.parse(await json(req));
        const image = await c.execute({
          sql: "SELECT id FROM images WHERE id=? AND user_id=?",
          args: [design.imageId, user.id],
        });
        if (!image.rows[0]) throw new HttpError(404, "not_found");
        if (req.method === "POST") {
          if ((await cartFor(user.id)).length >= 20)
            throw new HttpError(400, "cart_limit");
          await c.execute({
            sql: "INSERT INTO cart(id,user_id,design) VALUES(?,?,?)",
            args: [
              randomUUID(),
              user.id,
              JSON.stringify({ ...design, unitPrice: price(design) }),
            ],
          });
        } else {
          const r = await c.execute({
            sql: "UPDATE cart SET design=? WHERE id=? AND user_id=?",
            args: [
              JSON.stringify({ ...design, unitPrice: price(design) }),
              id || "",
              user.id,
            ],
          });
          if (!r.rowsAffected) throw new HttpError(404, "not_found");
        }
        return Response.json({ items: await cartFor(user.id) });
      }
      if (req.method === "DELETE" && id) {
        await c.execute({
          sql: "DELETE FROM cart WHERE id=? AND user_id=?",
          args: [id, user.id],
        });
        return Response.json({ items: await cartFor(user.id) });
      }
    }
    if (route === "orders") {
      if (req.method === "GET") {
        const r = await c.execute({
          sql: id
            ? "SELECT * FROM orders WHERE id=? AND user_id=?"
            : "SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC",
          args: id ? [id, user.id] : [user.id],
        });
        if (id && !r.rows[0]) throw new HttpError(404, "not_found");
        return Response.json(
          id
            ? { order: parseOrder(r.rows[0]) }
            : { orders: r.rows.map(parseOrder) },
        );
      }
      if (req.method === "POST" && !id) {
        await limited(`orders:${user.id}`, 20);
        const input = z
          .object({ address: addressSchema, key: z.string().uuid() })
          .parse(await json(req));
        const payment =
          process.env.PAYMENT_MODE === "stripe" ? "stripe" : "manual";
        if (
          payment === "stripe" &&
          (!process.env.STRIPE_SECRET_KEY ||
            !process.env.STRIPE_WEBHOOK_SECRET ||
            !process.env.APP_URL)
        )
          throw new HttpError(503, "payment_unavailable");
        const order = await createOrder(
          user.id,
          input.address,
          input.key,
          payment,
        );
        return Response.json({ order });
      }
      if (req.method === "POST" && id && path[2] === "pay") {
        const r = await c.execute({
          sql: "SELECT * FROM orders WHERE id=? AND user_id=?",
          args: [id, user.id],
        });
        if (!r.rows[0]) throw new HttpError(404, "not_found");
        return Response.json({ url: await paymentLink(parseOrder(r.rows[0])) });
      }
    }
    if (route === "admin") {
      if (user.role !== "admin") throw new HttpError(403, "forbidden");
      if (req.method === "GET") {
        const r = await c.execute(
          "SELECT o.*,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC LIMIT 500",
        );
        return Response.json({ orders: r.rows.map(parseOrder) });
      }
      if (req.method === "PATCH" && id) {
        const input = z
          .object({
            status: z.enum(statuses),
            tracking: z.string().trim().max(150),
          })
          .parse(await json(req));
        const tx = await c.transaction("write");
        try {
          const r = await tx.execute({
            sql: "SELECT * FROM orders WHERE id=?",
            args: [id],
          });
          if (!r.rows[0]) throw new HttpError(404, "not_found");
          const old = parseOrder(r.rows[0]);
          if (!canTransition(old.status, input.status, old.payment))
            throw new HttpError(409, "invalid_status");
          if (input.status === "shipped" && !input.tracking)
            throw new HttpError(400, "tracking_required");
          await tx.execute({
            sql: "UPDATE orders SET status=?,tracking=? WHERE id=?",
            args: [input.status, input.tracking, id],
          });
          await tx.commit();
        } catch (e) {
          await tx.rollback();
          throw e;
        } finally {
          tx.close();
        }
        return Response.json({ ok: true });
      }
    }
    throw new HttpError(404, "not_found");
  } catch (e) {
    return failure(e);
  }
}
export const GET = handle;
export const POST = handle;
export const PATCH = handle;
export const DELETE = handle;
