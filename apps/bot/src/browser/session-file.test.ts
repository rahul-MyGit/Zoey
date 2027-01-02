import { expect, test } from "bun:test";
import { mkdtemp, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { saveSession } from "./session-file";

test("stores session data with owner-only access and no leftover temp files", async () => {
    const directory = await mkdtemp(join(tmpdir(), "zoey-session-"));
    try {
        await saveSession(directory, {
            identity: { name: "Zoey", email: "test@example.invalid" },
            state: { cookies: [], origins: [] }
        });
        expect((await stat(directory)).mode & 0o777).toBe(0o700);
        expect((await stat(join(directory, "state.json"))).mode & 0o777).toBe(0o600);
        expect(await readdir(directory)).toEqual(["state.json"]);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});
