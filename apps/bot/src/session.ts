import { join } from "node:path";
import { chromium } from "playwright";
import { confirmIdentity, readIdentity, SessionError, signIn } from "./browser/google-session";
import { saveSession } from "./browser/session-file";

const directory = join(import.meta.dir, "..", ".auth");

async function runSession() {
    const browser = await chromium.launch({ headless: false });
    try {
        const context = await browser.newContext({ locale: "en-US" });
        const page = await context.newPage();
        await signIn(page);
        const identity = await readIdentity(page);
        const state = await context.storageState();
        await confirmIdentity(page, identity);
        await saveSession(directory, { identity, state });
        console.log("Verified recorder session saved locally.");
    } finally {
        await browser.close();
    }
}

try {
    await runSession();
} catch (error) {
    console.error(
        error instanceof SessionError
            ? error.message
            : "Session check closed, timed out or failed. Check Chromium and your connection, then retry."
    );
    process.exitCode = 1;
}
