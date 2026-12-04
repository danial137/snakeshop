import { redirect } from "next/navigation";
import { currentUser } from "./auth";
export async function requireUser(path: string) {
  const user = await currentUser();
  if (!user) redirect("/login?next=" + encodeURIComponent(path));
  return user;
}
