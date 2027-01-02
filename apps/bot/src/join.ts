import { join } from "node:path";
import { createInterface } from "node:readline";
import { SessionError } from "./browser/google-session";
import { runMeeting } from "./call/entry";
import { MeetError } from "./call/meet-link";

async function readLink() {
    if (process.stdin.isTTY) console.log("Paste the Google Meet link and press Enter.");
    const lines = createInterface({ input: process.stdin, terminal: false });
    for await (const line of lines) return line;
    return "";
}

const controller = new AbortController();
const stop = () => controller.abort();

try {
    const link = await readLink();
    process.on("SIGINT", stop);
    process.on("SIGTERM", stop);
    await runMeeting(link, join(import.meta.dir, "..", ".auth"), controller.signal);
} catch (error) {
    if (!controller.signal.aborted) {
        console.error(
            error instanceof MeetError || error instanceof SessionError
                ? error.message
                : "Unable to enter Meet. Check Chrome, the recorder session and the pre-join controls."
        );
        process.exitCode = 1;
    }
} finally {
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
    if (controller.signal.aborted) {
        console.log("Meet entry stopped.");
        process.exitCode = 130;
    }
}
