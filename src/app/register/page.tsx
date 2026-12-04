import AuthForm from "@/components/AuthForm";
import { getLocale } from "@/lib/locale";
export default async function Page() {
  return <AuthForm locale={await getLocale()} register />;
}
