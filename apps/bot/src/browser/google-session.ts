import type { Page } from "playwright";

const accountOrigin = "https://myaccount.google.com";

export class SessionError extends Error {}

export type Identity = { name: string; email: string };

export function parseAccountLabel(label: string): Identity | undefined {
    const text = label
        .replace(/[\u200e\u200f]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    const match = /^Google Account:\s*(.+?)\s*\(([^()\s@]+@[^()\s@]+)\)$/i.exec(text);
    const name = match?.[1]?.trim();
    const email = match?.[2]?.toLowerCase();
    if (name && email) return { name, email };
}

export async function confirmIdentity(page: Page, identity: Identity) {
    const confirmation = await page.context().newPage();
    await confirmation.setContent(`<!doctype html>
        <html lang="en">
        <title>Zoey | Confirm recorder</title>
        <style>
            body { font: 18px/1.5 system-ui; max-width: 32rem; margin: 10vh auto; padding: 1rem; color: #20332e; }
            section { background: #edf6f1; padding: 1rem; border-radius: 12px; overflow-wrap: anywhere; }
            button { font: inherit; border: none; padding: .65rem 1rem; border-radius: 8px; cursor: pointer; }
            #save { background: #175641; color: white; }
        </style>
        <h1>Confirm Zoey’s account</h1>
        <section><strong></strong><br><span></span></section>
        <p>Check that this is the dedicated Google account and the name identifies Zoey as a recorder.</p>
        <p>Saving keeps this session on this Mac. Anyone with the file could access the account.</p>
        <button id="save">Confirm and save</button> <button id="cancel">Cancel</button>
        </html>`);
    await confirmation.evaluate(({ name, email }) => {
        const accountName = document.querySelector("strong");
        const address = document.querySelector("span");
        if (!accountName || !address) throw new Error("Missing confirmation fields");
        accountName.textContent = name;
        address.textContent = email;
        for (const button of document.querySelectorAll("button")) {
            button.onclick = () => {
                document.body.dataset.choice = button.id;
            };
        }
    }, identity);
    await confirmation.bringToFront();
    await confirmation.locator("body[data-choice]").waitFor({ timeout: 120_000 });
    if ((await confirmation.locator("body").getAttribute("data-choice")) !== "save") {
        throw new SessionError("Cancelled. No new recorder identity was approved.");
    }
}

export function verifyAccount(url: string, label: string | null, expected?: Identity) {
    if (new URL(url).origin !== accountOrigin) {
        throw new SessionError("Session expired. Run bun run session:login.");
    }
    const actual = label && parseAccountLabel(label);
    if (!actual) {
        throw new SessionError(
            "Could not verify the Google account and display name. Run bun run session:login again."
        );
    }
    if (expected && (actual.email !== expected.email || actual.name !== expected.name)) {
        throw new SessionError("Recorder identity changed. Run bun run session:login.");
    }
    return actual;
}

export async function verifySession(page: Page, expected?: Identity) {
    const accountUrl = new URL(accountOrigin);
    accountUrl.searchParams.set("hl", "en");
    await page.goto(accountUrl.href, { waitUntil: "domcontentloaded" });
    const badge = page.locator('[aria-label^="Google Account:" i]:visible').first();
    const label =
        new URL(page.url()).origin === accountOrigin
            ? await badge.getAttribute("aria-label", { timeout: 12_000 }).catch(() => null)
            : null;
    return verifyAccount(page.url(), label, expected);
}
