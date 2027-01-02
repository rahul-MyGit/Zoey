import type { Page } from "playwright";
import { meetControls } from "../browser/meet-controls";
import { MeetError, parseMeetLink } from "./meet-link";

export function verifyDestination(page: Page, link: string) {
    if (parseMeetLink(page.url()) !== link) {
        throw new MeetError("Meet opened a different room. Stopping before entry.");
    }
}

export async function openPrejoin(page: Page, link: string, timeout = 30_000) {
    const controls = meetControls(page);
    const ready = controls.join.or(controls.guest).or(controls.invalid);
    const unknown = new MeetError(
        "Could not recognize the Meet pre-join screen. Check the link and session."
    );

    try {
        await page.goto(link, { waitUntil: "domcontentloaded", timeout });
        verifyDestination(page, link);
        // Handle only known informational dialogs. Never accept guest or device access prompts.
        for (let i = 0; i < 3; i++) {
            await ready.or(controls.dismiss).first().waitFor({ timeout });
            if (await controls.guest.count())
                throw new MeetError("Guest access refused. Run bun run session:login.");
            if (await controls.invalid.count())
                throw new MeetError("Meet rejected the meeting code.");
            if (await controls.dismiss.count()) {
                await controls.dismiss.click({ timeout: 3000 });
                continue;
            }
            if ((await controls.join.count()) === 1) return;
            break;
        }
    } catch (error) {
        if (error instanceof MeetError) throw error;
        // Playwright navigation errors can include the private meeting URL.
    }
    throw unknown;
}
