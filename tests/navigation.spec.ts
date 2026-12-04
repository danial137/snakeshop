import { test, expect } from "@playwright/test";

test("mobile navigation works in English and Persian and resets at desktop width", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  const nav = page.getByRole("navigation");
  const open = nav.getByRole("button", { name: "Open menu" });
  const signIn = nav.getByRole("link", { name: "Sign in" });
  await expect(signIn).toBeHidden();
  await open.click();
  await expect(signIn).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(open).toBeFocused();
  await open.click();
  await signIn.click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(open).toHaveAttribute("aria-expanded", "false");
  await open.click();
  await nav.getByRole("button", { name: "Change language" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  const toggle = nav.locator("button[aria-expanded]");
  if ((await toggle.getAttribute("aria-expanded")) === "false")
    await toggle.click();
  await expect(nav.getByRole("link", { name: "طراحی قاب" })).toBeVisible();
  await nav.getByRole("button", { name: "تغییر تم" }).click();
  for (const width of [320, 390, 600, 768, 1024]) {
    await page.setViewportSize({ width, height: 720 });
    await expect
      .poll(() =>
        page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      )
      .toBe(true);
  }
  await expect(toggle).toBeHidden();
  await expect(nav.getByRole("link", { name: "طراحی قاب" })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 720 });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});
