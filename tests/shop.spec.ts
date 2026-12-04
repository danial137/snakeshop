import { expect, test } from "@playwright/test";
import { createClient } from "@libsql/client";
import { randomUUID } from "node:crypto";
import Stripe from "stripe";

const origin = "http://localhost:3137";
const password = "Local-test-pass-2026";

test("shopper designs and orders a case, staff ships it, and other accounts cannot read it", async ({
  page,
  browser,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const buyerEmail = "buyer-" + randomUUID() + "@example.test";
  await page.goto("/configure/upload");
  await expect(page).toHaveURL(/\/login/);
  // Register from the sign-in flow, then open the studio.
  await page.getByRole("link", { name: "Create account" }).click();
  await page.getByLabel("Full name").fill("Case Shopper");
  await page.getByLabel("Email address").fill(buyerEmail);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByRole("heading", { name: "Make it yours." }),
  ).toBeVisible();

  await page.locator("input[type=file]").setInputFiles({
    name: "invalid.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image"),
  });
  await expect(page.locator(".error-box")).toContainText("at least 300");
  await page.locator("input[type=file]").setInputFiles("public/horse.jpg");
  await expect(page.getByAltText("Your custom artwork")).toBeVisible();
  await expect
    .poll(() =>
      page
        .getByAltText("Your custom artwork")
        .evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);
  const imagePath = await page
    .getByAltText("Your custom artwork")
    .getAttribute("src");
  await page
    .getByRole("combobox", { name: /Phone model/ })
    .selectOption("iPhone 16 Pro");
  await page.getByRole("button", { name: "Tough protection" }).click();
  await page.getByRole("button", { name: "Glossy" }).click();
  await page.getByLabel("Quantity").fill("2");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Add to bag" }).click();
  await page.getByRole("link", { name: "View bag" }).click();
  await expect(page.getByText("$86.00").last()).toBeVisible();

  await page.getByRole("link", { name: "Edit", exact: true }).click();
  await expect(page.getByLabel("Quantity")).toHaveValue("2");
  await page.getByLabel("Quantity").fill("1");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Save changes" }).click();
  await page.getByRole("link", { name: "View bag" }).click();
  await expect(page.getByText("$48.00")).toBeVisible();
  await page.getByRole("link", { name: "Checkout" }).click();
  await page.getByLabel("Phone number").fill("5550101234");
  await page.getByLabel("Street and house number").fill("5 Example Road");
  await page.getByLabel("City").fill("Example City");
  await page.getByLabel("Postal code").fill("10000");
  await page.getByLabel("Country").fill("United States");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Place order" }).click();
  await expect(
    page.getByText("Awaiting payment", { exact: true }),
  ).toBeVisible();
  const orderPath = new URL(page.url()).pathname;
  const orderId = orderPath.split("/").at(-1)!;
  await page.goto("/cart");
  await expect(page.getByText("Your bag is waiting")).toBeVisible();
  await page.goto(orderPath);

  const staff = await browser.newContext();
  try {
    const staffEmail = "staff-" + randomUUID() + "@example.test";
    const headers = { origin };
    const request = staff.request;
    expect(
      (
        await request.post(origin + "/api/shop/register", {
          headers,
          data: { name: "Store Staff", email: staffEmail, password },
        })
      ).ok(),
    ).toBeTruthy();
    expect((await request.get(origin + imagePath)).status()).toBe(404);
    expect((await request.get(origin + "/api/shop" + orderPath)).status()).toBe(
      404,
    );
    expect((await request.get(origin + "/api/shop/admin")).status()).toBe(403);
    const db = createClient({ url: process.env.SHOP_TEST_DATABASE! });
    try {
      await db.execute({
        sql: "UPDATE users SET role='admin' WHERE email=?",
        args: [staffEmail],
      });
    } finally {
      db.close();
    }
    const panel = await staff.newPage();
    await panel.setViewportSize({ width: 375, height: 812 });
    await panel.goto(origin + "/dashboard");
    await panel.getByText(orderId.slice(0, 8), { exact: true }).click();
    for (const status of ["paid", "production", "shipped"]) {
      await panel
        .locator("details[open] form")
        .getByRole("combobox")
        .selectOption(status);
      if (status === "shipped")
        await panel.getByLabel("Tracking number").fill("TEST-12345");
      await panel.getByRole("button", { name: "Update order" }).click();
      await expect(panel.getByRole("status")).toHaveText("Saved successfully.");
    }
    await page.reload();
    await expect(page.getByText("Shipped", { exact: true })).toBeVisible();
    await expect(page.getByText("TEST-12345", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("button", { name: "Change language" }).click();
    const close = page.getByRole("button", { name: "بستن منو" });
    await expect(close).toBeVisible();
    await close.click();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByText("ارسال شده", { exact: true })).toBeVisible();
  } finally {
    await staff.close();
  }
});

test("only a signed Stripe event for the stored session and price can mark an order paid", async ({
  request,
}) => {
  const id = randomUUID();
  const db = createClient({ url: process.env.SHOP_TEST_DATABASE! });
  const stripe = new Stripe("sk_test_local_fixture");
  try {
    // Bootstrap the schema even when this test is run on its own.
    await request.get("/api/shop/cart");
    await db.execute({
      sql: `INSERT INTO orders(id,user_id,items,address,subtotal,shipping,total,payment,request_key,stripe_id)
      VALUES (?, 'fixture', '[]', '{}', 2900, 500, 3400, 'stripe', ?, 'cs_test_fixture')`,
      args: [id, id],
    });
    const post = (session: string, amount: number, valid = true) => {
      const payload = JSON.stringify({
        type: "checkout.session.completed",
        data: {
          object: {
            id: session,
            metadata: { orderId: id },
            payment_status: "paid",
            amount_total: amount,
            currency: "usd",
          },
        },
      });
      const signature = valid
        ? stripe.webhooks.generateTestHeaderString({
            payload,
            secret: "whsec_local_fixture",
          })
        : "invalid";
      return request.post("/api/payments/webhook", {
        data: payload,
        headers: {
          "stripe-signature": signature,
          "content-type": "application/json",
        },
      });
    };
    expect((await post("cs_test_fixture", 3400, false)).status()).toBe(400);
    expect((await post("cs_wrong", 3400)).ok()).toBeTruthy();
    expect((await post("cs_test_fixture", 3399)).ok()).toBeTruthy();
    const status = async () =>
      (
        await db.execute({
          sql: "SELECT status FROM orders WHERE id=?",
          args: [id],
        })
      ).rows[0].status;
    expect(await status()).toBe("pending");
    expect((await post("cs_test_fixture", 3400)).ok()).toBeTruthy();
    expect((await post("cs_test_fixture", 3400)).ok()).toBeTruthy();
    expect(await status()).toBe("paid");
  } finally {
    db.close();
  }
});

test("checkout prices the saved design and retries use the original order", async ({
  request,
}) => {
  const headers = { origin };
  const email = "retry-" + randomUUID() + "@example.test";
  const registration = await request.post("/api/shop/register", {
    headers,
    data: { name: "Checkout Tester", email, password },
  });
  expect(registration.status(), await registration.text()).toBe(200);
  const { readFile } = await import("node:fs/promises");
  const image = await request.post("/api/shop/images", {
    headers: { ...headers, "content-type": "image/jpeg" },
    data: await readFile("public/horse.jpg"),
  });
  expect(image.status(), await image.text()).toBe(200);
  const cart = await request.post("/api/shop/cart", {
    headers,
    data: {
      imageId: (await image.json()).id,
      model: "iPhone 16",
      color: "sage",
      material: "silicone",
      finish: "matte",
      zoom: 1,
      x: 50,
      y: 50,
      quantity: 3,
      unitPrice: 1,
    },
  });
  expect(cart.status(), await cart.text()).toBe(200);
  const payload = {
    key: randomUUID(),
    address: {
      name: "Checkout Tester",
      phone: "5550101234",
      address: "12 Example Road",
      city: "Example City",
      postal: "10000",
      country: "United States",
    },
  };
  const submit = () =>
    request.post("/api/shop/orders", { headers, data: payload });
  const primary = await submit();
  expect(primary.status(), await primary.text()).toBe(200);
  const { order } = await primary.json();
  expect(order).toMatchObject({
    subtotal: 8700,
    shipping: 0,
    total: 8700,
    status: "pending",
    payment: "manual",
  });
  const retry = await submit();
  expect(retry.status()).toBe(200);
  expect((await retry.json()).order.id).toBe(order.id);
  const orders = await request.get("/api/shop/orders");
  expect((await orders.json()).orders).toHaveLength(1);
  const remaining = await request.get("/api/shop/cart");
  expect((await remaining.json()).items).toHaveLength(0);
});
