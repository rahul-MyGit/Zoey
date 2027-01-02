import { chmod, lstat, mkdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { BrowserContext } from "playwright";
import { type Identity, SessionError } from "./google-session";

export type SavedSession = {
    identity: Identity;
    state: Awaited<ReturnType<BrowserContext["storageState"]>>;
};

export async function saveSession(directory: string, session: SavedSession) {
    await mkdir(directory, { recursive: true, mode: 0o700 });
    if (!(await lstat(directory)).isDirectory()) {
        throw new SessionError("The session folder must be a private local directory.");
    }
    await chmod(directory, 0o700);
    const temporary = join(directory, crypto.randomUUID());
    try {
        await writeFile(temporary, JSON.stringify(session), { mode: 0o600, flag: "wx" });
        await rename(temporary, join(directory, "state.json"));
    } finally {
        await rm(temporary, { force: true });
    }
}
