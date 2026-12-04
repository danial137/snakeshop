import Shopping from "@/components/Shopping";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/server/pages";
import { cartFor } from "@/lib/server/orders";
export default async function Page() {
  const user = await requireUser("/checkout");
  return (
    <Shopping
      initial={await cartFor(user.id)}
      locale={await getLocale()}
      name={user.name}
      stripe={process.env.PAYMENT_MODE === "stripe"}
      checkout
    />
  );
}
