import type { BrowserContext, Page } from "playwright";
import { openRecorder } from "../browser/chrome";
import { type Identity, verifySession } from "../browser/google-session";
import { meetControls } from "../browser/meet-controls";
import { loadSession, recorderProfile } from "../browser/session-file";
import { muteDevices, verifyMuted } from "./media";
import { MeetError, parseMeetLink } from "./meet-link";
import { openPrejoin, verifyDestination } from "./prejoin";

export async function requestEntry(page: Page, link: string, timeout = 15_000) {
    const { join, guest, lobby, leave } = meetControls(page);
    await muteDevices(page);
    await join.click({ trial: true, timeout: 5000 });
    verifyDestination(page, link);
    if (await guest.count()) throw new MeetError("Guest access refused.");
    await verifyMuted(page);

    // Never retry the request, even if the next screen is slow or unrecognized.
    await join.click({ timeout: 2000 });
    await lobby
        .or(leave)
        .first()
        .waitFor({ timeout })
        .catch(() => {
            throw new MeetError("Meet did not confirm entry or a lobby. No retry was sent.");
        });
    verifyDestination(page, link);
    if (await leave.isVisible()) return "joined";
    if (await lobby.count()) return "waiting";
    throw new MeetError("Meet entry could not be confirmed.");
}

export async function runMeeting(input: string, directory: string, signal: AbortSignal) {
    const link = parseMeetLink(input);
    const identity = await loadSession(directory);
    const profile = await recorderProfile(directory, false);
    signal.throwIfAborted();
    const context = await openRecorder(profile, "meeting");
    try {
        await enterMeeting(context, link, identity, signal);
    } finally {
        await context.close();
    }
}

export async function enterMeeting(
    context: BrowserContext,
    link: string,
    identity: Identity,
    signal: AbortSignal
) {
    const cancel = () => {
        void context.close().catch(() => {});
    };
    signal.throwIfAborted();
    signal.addEventListener("abort", cancel, { once: true });
    try {
        const page = context.pages()[0] ?? (await context.newPage());
        await verifySession(page, identity);
        await context.grantPermissions(["microphone", "camera"], {
            origin: "https://meet.google.com"
        });
        await openPrejoin(page, link);
        const status = await requestEntry(page, link);
        console.log(
            status === "joined"
                ? "Joined with microphone and camera off."
                : "Waiting for host approval."
        );
        console.log("Press Ctrl+C to cancel or leave.");
        if (!page.isClosed()) await page.waitForEvent("close", { timeout: 0 });
    } catch (error) {
        if (!signal.aborted) throw error;
    } finally {
        signal.removeEventListener("abort", cancel);
    }
}
