import type { Page } from "playwright";
import { meetControls } from "../browser/meet-controls";
import { MeetError } from "./meet-link";

type Toggle = ReturnType<typeof meetControls>["microphone"];

async function isMuted(control: Toggle) {
    const failure = new MeetError(
        `Could not verify the ${control.device} state. Stopping before entry.`
    );
    await control.all
        .first()
        .waitFor({ timeout: 5000 })
        .catch(() => {
            throw failure;
        });
    if ((await control.all.count()) !== 1) throw failure;

    const muted = await control.muted.isVisible();
    const flag = await control.all.getAttribute("data-is-muted", { timeout: 1000 });
    if (flag !== null && flag !== String(muted)) throw failure;
    return muted;
}

export async function verifyMuted(page: Page) {
    const { microphone, camera } = meetControls(page);
    if (!(await isMuted(microphone)) || !(await isMuted(camera))) {
        throw new MeetError("Microphone and camera must both be off before joining.");
    }
}

export async function muteDevices(page: Page) {
    const { microphone, camera } = meetControls(page);
    for (const control of [microphone, camera]) {
        if (await isMuted(control)) continue;
        // Match the active state again at click time so we never toggle an off device on.
        await control.active.click({ timeout: 2000 });
        await control.muted.waitFor({ timeout: 2000 }).catch(() => {
            throw new MeetError(`Could not turn off the ${control.device}.`);
        });
    }
    await verifyMuted(page);
}
