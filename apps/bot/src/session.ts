import { join } from "node:path";
import { openRecorder, signIn } from "./browser/chrome";
import { confirmIdentity, SessionError, verifySession } from "./browser/google-session";
import { loadSession, recorderProfile, saveSession } from "./browser/session-file";

const directory = join(import.meta.dir, "..", ".auth");

async function runSession(command: string | undefined) {
    if (command !== "login" && command !== "check") {
        throw new SessionError("Use bun run session:login or bun run session:check.");
    }

    const saved = command === "check" ? await loadSession(directory) : undefined;
    const profile = await recorderProfile(directory, command === "login");
    if (!saved) await signIn(profile);

    const context = await openRecorder(profile);
    try {
        const page = context.pages()[0] ?? (await context.newPage());
        const identity = await verifySession(page, saved);
        if (!saved) {
            await confirmIdentity(page, identity);
            await saveSession(directory, identity);
        }
        console.log("Verified the recorder account and display name.");
    } finally {
        await context.close();
    }
}

try {
    await runSession(process.argv[2]);
} catch (error) {
    // Playwright errors may include private redirects or account labels.
    console.error(
        error instanceof SessionError
            ? error.message
            : "Session check closed, timed out or failed. Close the recorder profile, check your connection and retry."
    );
    process.exitCode = 1;
}
