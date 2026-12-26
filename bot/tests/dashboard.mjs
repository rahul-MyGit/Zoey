import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || undefined });
const email = `smoke-${randomUUID()}@example.invalid`;
const password = randomUUID();

try {
  for (const route of ["register", "login"]) {
    // Separate contexts ensure login cannot reuse the registration cookie.
    const context = await browser.newContext({ baseURL: "http://127.0.0.1:3000" });
    const page = await context.newPage();
    const anonymous = await context.request.get("/api/v1/meetings");
    assert.equal(anonymous.status(), 401);
    await page.goto(`/${route}`);
    if (route === "register") await page.getByLabel("Name", { exact: true }).fill("Sam");
    await page.locator('input[type="email"]').fill(email);
    await page.locator('input[type="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await page.getByRole("heading", { name: "Welcome, Sam." }).waitFor({ timeout: 15000 });
    await page.getByRole("heading", { name: "No meetings yet" }).waitFor();
    const disabled = await context.request.post("/api/v1/join-meet", { data: {} });
    assert.equal(disabled.status(), 403);
    const response = await context.request.get("/api/v1/meetings");
    assert.equal(response.status(), 200);
    assert.deepEqual((await response.json()).meetings, []);
    console.log(`Passed ${route} and empty dashboard`);
    await context.close();
  }
} finally {
  await browser.close();
}
