import { notFound } from "next/navigation";
import Studio from "@/components/Studio";
import { getLocale } from "@/lib/locale";
import { cartFor } from "@/lib/server/orders";
import { requireUser } from "@/lib/server/pages";
export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const user = await requireUser(
    "/configure/upload" + (edit ? "?edit=" + encodeURIComponent(edit) : ""),
  );
  const item = edit
    ? (await cartFor(user.id)).find((value) => value.id === edit)
    : undefined;
  if (edit && !item) notFound();
  return (
    <Studio key={item?.id ?? "new"} locale={await getLocale()} item={item} />
  );
}
