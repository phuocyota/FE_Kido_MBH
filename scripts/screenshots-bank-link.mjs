import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "/Users/se140866/code/work/GVM-demo/node_modules/.pnpm/playwright-core@1.61.0/node_modules/playwright-core/index.mjs";

const baseURL = new URL(process.argv[2] || "http://localhost:5171").origin;
const output = new URL("../docs/guide/bank-link/", import.meta.url);
const home = {
  user: { id: "student-01", fullName: "Nguyễn Minh An", branchId: "school-01" },
  wallet: { balance: 150000, debtLimit: 50000 },
  statistics: { week: { spent: 65000, limit: 200000 }, month: { spent: 240000, limit: 800000 } },
  notifications: [],
  recentHistory: [],
  todayOrder: null,
};
const checkout = {
  student: { name: home.user.fullName, branchId: home.user.branchId },
  items: [{ id: "meal-01", name: "Cơm gà", price: 25000, qty: 1 }],
};
const account = {
  id: "mb-01", bankCode: "970422", sourceName: "NGUYEN THI MAI",
  sourceNumberLast4: "1234", status: "ACTIVE", otpRequired: false,
};
const challenge = { ...account, otpRequired: true, otpTryTimes: 3, otpExpiresInSeconds: 120 };
let linked = false;
let paymentStatus = "PENDING";

async function mock(route) {
  const request = route.request();
  const url = new URL(request.url());
  const method = request.method();
  if (method === "OPTIONS") {
    return route.fulfill({ status: 204, headers: {
      "Access-Control-Allow-Origin": baseURL,
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    } });
  }
  if (!["fetch", "xhr"].includes(request.resourceType()) && !url.pathname.startsWith("/api/")) {
    return url.origin === baseURL && method === "GET" ? route.continue() : route.abort();
  }
  const reply = (data, status = 200, message = "OK") => route.fulfill({
    status, headers: { "Access-Control-Allow-Origin": baseURL },
    json: { success: status === 200, message, data },
  });
  const path = url.pathname.replace(/^.*\/api\//, "/");
  switch (method + " " + path) {
    case "GET /parent/home": return reply(home);
    case "GET /auto-debit/accounts/me": return reply(linked ? account : null);
    case "POST /auto-debit/accounts":
      assert.equal(request.postDataJSON().cardType, "0");
      return reply({ ...challenge, status: "PENDING_OTP" });
    case "POST /auto-debit/accounts/mb-01/confirm":
      if (request.postDataJSON().otp === "000000") return reply(null, 400, "EPAY 13: Mã OTP đã hết hạn.");
      linked = true;
      return reply(account);
    case "POST /auto-debit/accounts/mb-01/cancel": return reply(challenge);
    case "POST /auto-debit/accounts/mb-01/cancel/confirm":
      linked = false;
      return reply({ ...account, status: "CANCELLED" });
    case "DELETE /cart/me/clear": return reply({ items: [] });
    case "POST /cart/me/items": return reply({ items: checkout.items });
    case "POST /cart/me/complete":
      return reply({ order: { id: "order-01", orderCode: "CT-0123", autoDebit: { status: "PENDING" } } });
    case "GET /auto-debit/orders/order-01": return reply({ status: paymentStatus });
    default:
      console.warn("Chưa có mock:", method, path);
      return reply(null, 404, "Chưa có mock");
  }
}

console.log("Mở Chrome tại", baseURL);
const browser = await chromium.launch({
  executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  timeout: 15000,
});
try {
  await mkdir(output, { recursive: true });
  const page = await browser.newPage({
    baseURL, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
    isMobile: true, hasTouch: true, locale: "vi-VN", serviceWorkers: "block",
  });
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  page.on("pageerror", error => console.error(error.message));
  await page.route("**/*", mock);
  await page.addInitScript(userId => {
    localStorage.setItem("accessToken", "demo-parent-token");
    localStorage.setItem("userId", userId);
    localStorage.setItem("isLogin", "true");
  }, home.user.id);

  const button = name => page.getByRole("button", { name, exact: true });
  const heading = name => page.getByRole("heading", { name, exact: true });
  const submit = page.locator('form button[type="submit"]');
  const otp = page.getByLabel("Mã OTP do ngân hàng gửi");
  const resize = height => page.setViewportSize({ width: 390, height });
  let count = 0;
  const shot = async (name, target, clip) => {
    console.log(name);
    count++;
    await target.waitFor({ state: "visible" });
    await target.scrollIntoViewIfNeeded();
    await page.screenshot({ clip, path: fileURLToPath(new URL(name + ".png", output)), animations: "disabled" });
  };
  const fill = async () => {
    for (const [name, value] of Object.entries({
      sourceNumber: "012345671234", sourceName: account.sourceName,
      nationalId: "001090000001", phoneNumber: "0900000001", email: "mai@example.com",
    })) {
      await page.locator('input[name="' + name + '"]').fill(value);
    }
  };

  const checkbox = page.locator('input[name="acceptTerms"]');
  // Frame the bottom of the form without cutting through the fields above it.
  const showConsent = async name => {
    const fee = await page.getByText("Phí đăng ký 1.100đ", { exact: true }).locator("..").boundingBox();
    const form = await page.locator("form").boundingBox();
    await shot(name, submit, { x: 30, y: fee.y - 8, width: 330, height: form.y + form.height - fee.y + 20 });
  };
  const terms = page.getByRole("dialog", { name: "Điều khoản EPAY" });
  const agree = button("Tôi đã đọc và đồng ý");
  const acceptTerms = async (capture = false) => {
    await checkbox.click();
    await terms.waitFor();
    assert.equal(await checkbox.isChecked(), false);
    assert.equal(await agree.isDisabled(), true);
    await terms.getByRole("article").evaluate(article => {
      const container = article.parentElement;
      container.scrollTop = container.scrollHeight;
    });
    await terms.getByRole("button", { name: "Tôi đã đọc và đồng ý", disabled: false }).waitFor();
    if (capture) await shot("04-terms-modal", terms);
    await agree.click();
    await terms.waitFor({ state: "hidden" });
    assert.equal(await checkbox.isChecked(), true);
    assert.equal(await submit.isEnabled(), true);
  };

  await page.goto("/");
  await page.getByText("150.000đ", { exact: true }).waitFor();
  const menu = button("Menu");
  const bounds = await menu.boundingBox();
  assert.ok(bounds && bounds.x >= 0 && bounds.y >= 0 &&
    bounds.x + bounds.width <= 390 && bounds.y + bounds.height <= 844);
  await menu.tap();
  const entry = button("Liên kết ngân hàng");
  await entry.tap({ trial: true });
  await shot("01-home-entry", entry);
  await entry.tap();
  await page.waitForURL("**/bank-link");

  // Keep the fee and submit button clear of the floating menu.
  await resize(1140);
  await shot("02-form-empty", page.locator('input[name="sourceNumber"]'));
  await fill();
  await shot("03-form-filled", page.locator('input[name="sourceNumber"]'));
  await resize(844);
  await submit.evaluate(el => el.scrollIntoView({ block: "center" }));
  assert.equal(await submit.isDisabled(), true);
  await page.getByText("Vui lòng đọc và đồng ý điều khoản để tiếp tục.").waitFor();
  await showConsent("03b-terms-required");
  await page.getByRole("button", { name: /^Điều kiện và Điều khoản/ }).click();
  await button("Đóng").click();
  await terms.waitFor({ state: "hidden" });
  assert.equal(await checkbox.isChecked(), false);
  await acceptTerms(true);
  await showConsent("04b-terms-accepted");
  await submit.click();
  await heading("Liên kết ngân hàng").scrollIntoViewIfNeeded();
  await shot("05-otp", heading("Xác nhận liên kết"));
  await otp.fill("000000");
  await submit.click();
  await resize(1180);
  await shot("06-otp-error-expired", page.getByRole("alert").filter({ hasText: "EPAY 13" }));
  await fill();
  await acceptTerms();
  await submit.click();
  await otp.fill("123456");
  await submit.click();
  await resize(844);
  await shot("07-linked", heading("MB Bank •••• 1234"));
  await button("Hủy liên kết").click();
  await shot("08-unlink-confirm", button("Xác nhận hủy"));
  await button("Xác nhận hủy").click();
  await shot("09-unlink-otp", heading("Xác nhận hủy liên kết"));
  await page.getByRole("link", { name: "Hướng dẫn" }).click();
  await page.waitForURL("**/bank-link/guide");
  await shot("10-guide", heading("Hướng dẫn phụ huynh liên kết ngân hàng MB"));
  await page.getByRole("link", { name: "Liên kết ngay" }).click();
  await page.waitForURL("**/bank-link");

  // Leave the cancellation unconfirmed so payment still uses the linked MB account.
  await resize(1200);
  const pay = async () => {
    await page.evaluate(data => sessionStorage.setItem("parentOrderCheckout", JSON.stringify(data)), checkout);
    await page.goto("/order/payment");
    // Both the method selector and the final payment button have the same label.
    await button("Trích nợ tài khoản ngân hàng •••• 1234").last().click();
  };
  await pay();
  await shot("11-payment-pending", heading("Đang chờ ngân hàng xác nhận"));
  paymentStatus = "SUCCESS";
  await shot("12-payment-success", heading("Thanh toán thành công"));
  paymentStatus = "FAILED";
  await pay();
  await shot("13-payment-failed", heading("Trích nợ ngân hàng thất bại"));
  console.log("Đã lưu", count, "ảnh tại", fileURLToPath(output));
} finally {
  await browser.close();
}
