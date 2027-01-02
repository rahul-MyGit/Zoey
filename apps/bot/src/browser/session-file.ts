import { lstat, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { SessionError } from "./google-session";

const sessionSchema = z.object({ name: z.string().trim().min(1), email: z.email() });
type SavedSession = z.infer<typeof sessionSchema>;

export async function recorderProfile(directory: string, create: boolean) {
    const profile = join(directory, "profile");
    for (const path of [directory, profile]) {
        if (create) await mkdir(path, { recursive: true, mode: 0o700 });
        const entry = await lstat(path).catch(() => null);
        if (!entry?.isDirectory() || entry.mode & 0o077) {
            throw new SessionError(
                "Missing or unsafe recorder profile. Check folder permissions and run bun run session:login."
            );
        }
    }
    return profile;
}

export async function loadSession(directory: string) {
    const path = join(directory, "state.json");
    try {
        const folder = await lstat(directory);
        const file = await lstat(path);
        if (!folder.isDirectory() || !file.isFile() || (folder.mode | file.mode) & 0o077) {
            throw new SessionError(
                "Session storage must be owner-only. Run bun run session:login again."
            );
        }
        const data: unknown = JSON.parse(await readFile(path, "utf8"));
        return sessionSchema.parse(data);
    } catch (error) {
        if (error instanceof SessionError) throw error;
        throw new SessionError("Missing or invalid session. Run bun run session:login.");
    }
}

export async function saveSession(directory: string, session: SavedSession) {
    const folder = await lstat(directory);
    if (!folder.isDirectory() || folder.mode & 0o077) {
        throw new SessionError("The session folder must be a private local directory.");
    }
    const identity = sessionSchema.parse(session);
    const temporary = join(directory, crypto.randomUUID());
    try {
        await writeFile(temporary, JSON.stringify(identity), { mode: 0o600, flag: "wx" });
        await rename(temporary, join(directory, "state.json"));
    } finally {
        await rm(temporary, { force: true });
    }
}
