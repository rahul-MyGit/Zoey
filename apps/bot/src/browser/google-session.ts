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

export async function readIdentity(page: Page) {
    const badge = page.locator('[aria-label^="Google Account:" i]:visible').first();
    const label = await badge.getAttribute("aria-label", { timeout: 12_000 }).catch(() => null);
    const identity = label && parseAccountLabel(label);
    if (new URL(page.url()).origin !== accountOrigin || !identity) {
        throw new SessionError(
            "Could not verify the Google account and display name. Run bun run session:login again."
        );
    }
    return identity;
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
        throw new SessionError("Cancelled. The saved session was left unchanged.");
    }
}
