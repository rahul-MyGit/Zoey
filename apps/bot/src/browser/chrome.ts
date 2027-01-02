import { existsSync } from "node:fs";
import { chromium } from "playwright";
import { SessionError } from "./google-session";

const chrome = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export async function signIn(profile: string) {
    if (!existsSync(chrome)) {
        throw new SessionError("Install Google Chrome in Applications to sign in.");
    }

    console.log(
        "Sign in to the dedicated account. Quit the Zoey Chrome window with Command-Q when done."
    );
    const app = Bun.spawn(
        [
            chrome,
            `--user-data-dir=${profile}`,
            "--no-first-run",
            "--no-default-browser-check",
            "https://accounts.google.com/ServiceLogin?continue=https%3A%2F%2Fmyaccount.google.com%2F&hl=en"
        ],
        { stdout: "ignore", stderr: "ignore" }
    );

    if ((await app.exited) !== 0) {
        throw new SessionError("Chrome closed unexpectedly. Run bun run session:login again.");
    }
}

export async function openRecorder(profile: string, mode: "account" | "meeting" = "account") {
    return chromium.launchPersistentContext(profile, {
        channel: "chrome",
        // Meet sees simulated devices during pre-join, never the operator’s hardware.
        args: mode === "meeting" ? ["--use-fake-device-for-media-stream"] : [],
        chromiumSandbox: true,
        handleSIGINT: mode !== "meeting",
        handleSIGTERM: mode !== "meeting",
        // Reopen the dedicated profile with the same macOS credential store as native Chrome.
        ignoreDefaultArgs: ["--use-mock-keychain", "--password-store=basic"],
        headless: false,
        locale: "en-US"
    });
}
