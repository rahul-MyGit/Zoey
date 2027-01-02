import { expect, test } from "bun:test";
import { chmod, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadSession, recorderProfile, saveSession } from "./session-file";

test("stores session data with owner-only access and no leftover temp files", async () => {
    const directory = await mkdtemp(join(tmpdir(), "zoey-session-"));
    try {
        await chmod(directory, 0o700);
        const session = { name: "Zoey", email: "test@example.invalid" };
        await saveSession(directory, session);
        expect(await loadSession(directory)).toEqual(session);
        expect((await stat(directory)).mode & 0o777).toBe(0o700);
        expect((await stat(join(directory, "state.json"))).mode & 0o777).toBe(0o600);
        expect(await readdir(directory)).toEqual(["state.json"]);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("missing, corrupt and publicly readable sessions require a new login", async () => {
    const directory = await mkdtemp(join(tmpdir(), "zoey-session-"));
    const path = join(directory, "state.json");
    try {
        await expect(loadSession(directory)).rejects.toThrow("session:login");
        await writeFile(path, "not JSON", { mode: 0o600 });
        await expect(loadSession(directory)).rejects.toThrow("session:login");
        await writeFile(path, JSON.stringify({ state: { cookies: "invalid" } }));
        await expect(loadSession(directory)).rejects.toThrow("session:login");
        await chmod(path, 0o644);
        await expect(loadSession(directory)).rejects.toThrow("owner-only");
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test("rejects a missing profile without creating an anonymous one", async () => {
    const directory = await mkdtemp(join(tmpdir(), "zoey-session-"));
    try {
        await expect(recorderProfile(directory, false)).rejects.toThrow("session:login");
        expect(await readdir(directory)).toEqual([]);
        const profile = await recorderProfile(directory, true);
        expect((await stat(profile)).mode & 0o777).toBe(0o700);
        expect(await recorderProfile(directory, false)).toBe(profile);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});
