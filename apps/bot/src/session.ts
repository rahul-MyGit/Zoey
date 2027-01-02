import { chromium } from "playwright";
import { SessionError, signIn } from "./browser/google-session";

async function runSession() {
    const browser = await chromium.launch({ headless: false });

    try {
        const context = await browser.newContext({ locale: "en-US" });
        const page = await context.newPage();
        await signIn(page);
    } finally {
        await browser.close();
    }
}

try {
    await runSession();
} catch (error) {
    // Playwright errors can include redirects, account labels and other private data.
    console.error(
        error instanceof SessionError
            ? error.message
            : "Google sign-in closed, timed out or failed. Check Chromium and your connection, then retry."
    );
    process.exitCode = 1;
}
