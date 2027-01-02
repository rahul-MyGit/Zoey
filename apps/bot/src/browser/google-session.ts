import type { Page } from "playwright";

export const accountOrigin = "https://myaccount.google.com";
const loginUrl = new URL("https://accounts.google.com/ServiceLogin");
loginUrl.searchParams.set("continue", accountOrigin);
loginUrl.searchParams.set("hl", "en");

export class SessionError extends Error {}

export async function signIn(page: Page) {
    await page.goto(loginUrl.href, { waitUntil: "domcontentloaded" });
    console.log(
        "Sign in with the dedicated recorder account in Chromium. Close the window to cancel."
    );
    await page.waitForURL((url) => url.origin === accountOrigin, {
        waitUntil: "domcontentloaded",
        timeout: 20 * 60_000
    });
}
