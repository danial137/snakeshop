import Shopping from "@/components/Shopping";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/server/pages";
import { cartFor } from "@/lib/server/orders";
export default async function Page() {
  const user = await requireUser("/cart");
  return (
    <Shopping initial={await cartFor(user.id)} locale={await getLocale()} />
  );
}
