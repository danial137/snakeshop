import { notFound } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { dictionaries } from "@/lib/dictionaries";
const policies = {
  terms: {
    en: "Check the phone model and image crop before placing an order. Upload only images you have permission to reproduce. The order total and shipping charge appear at checkout. An order awaiting payment will not enter production until payment is confirmed.",
    fa: "پیش از ثبت سفارش، مدل گوشی و برش تصویر را بررسی کن. فقط عکسی را بارگذاری کن که اجازه چاپ آن را داری. مبلغ سفارش و ارسال در تسویه‌حساب نمایش داده می‌شود. ساخت قاب پس از تأیید پرداخت شروع می‌شود.",
  },
  privacy: {
    en: "SnakeShop stores your account details, artwork and delivery information to fulfill orders. Your artwork is visible to you and authorized shop staff. Online payments use Stripe Checkout. SnakeShop does not collect card numbers.",
    fa: "اسنیک‌شاپ مشخصات حساب، طرح و اطلاعات ارسال را برای انجام سفارش ذخیره می‌کند. طرح فقط در دسترس تو و کارکنان مجاز فروشگاه است. پرداخت آنلاین از طریق Stripe Checkout انجام می‌شود و شماره کارت در اسنیک‌شاپ ذخیره نمی‌شود.",
  },
  cookies: {
    en: "We use a session cookie to keep you signed in and a language cookie to remember your language. Your browser stores your theme preference.",
    fa: "از کوکی نشست برای حفظ ورود به حساب و از کوکی زبان برای ذخیره زبان انتخابی استفاده می‌کنیم. حالت روشن یا تاریک در مرورگر ذخیره می‌شود.",
  },
};
export default async function Policy({
  params,
}: {
  params: Promise<{ kind: string }>;
}) {
  const { kind } = await params;
  if (kind !== "terms" && kind !== "privacy" && kind !== "cookies") notFound();
  const locale = await getLocale();
  const labels = dictionaries[locale].footer;
  return (
    <article className="shop-wrap max-w-3xl">
      <h1 className="shop-title">
        {labels[kind === "cookies" ? "cookie" : kind]}
      </h1>
      <p className="shop-note">{policies[kind][locale]}</p>
    </article>
  );
}
