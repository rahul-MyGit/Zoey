import { z } from "zod";

export class MeetError extends Error {}

const meetLink = z
    .string()
    .trim()
    .max(2048)
    .regex(/^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}\/?(?:[?#][^\s\\]*)?$/i);

export function parseMeetLink(input: unknown) {
    const result = meetLink.safeParse(input);
    if (!result.success) {
        throw new MeetError(
            "Enter a Google Meet link in the form https://meet.google.com/abc-defg-hij."
        );
    }

    // Drop tracking and account-selection parameters so the verified default account is used.
    const url = new URL(result.data);
    return url.origin + url.pathname.toLowerCase().replace(/\/$/, "");
}
