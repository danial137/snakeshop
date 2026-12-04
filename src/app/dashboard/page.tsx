import { notFound } from "next/navigation";
import Dashboard from "@/components/Dashboard";
import { requireUser } from "@/lib/server/pages";
import { getLocale } from "@/lib/locale";
import { db } from "@/lib/server/db";
import { parseOrder } from "@/lib/server/orders";
export default async function Page() {
  const user = await requireUser("/dashboard");
  if (user.role !== "admin") notFound();
  const r = await (
    await db()
  ).execute(
    "SELECT o.*,u.email FROM orders o JOIN users u ON u.id=o.user_id ORDER BY o.created_at DESC",
  );
  return (
    <Dashboard initial={r.rows.map(parseOrder)} locale={await getLocale()} />
  );
}
