import { expect, mock, test } from "bun:test";
import { join } from "node:path";
import { checkBrowser } from "./check";

function createBrowser(title = "Zoey browser check") {
    return {
        newPage: mock(async () => ({
            setContent: async () => {},
            title: async () => title
        })),
        version: () => "test",
        close: mock(async () => {})
    };
}

test("closes the browser after verifying the title", async () => {
    const browser = createBrowser();
    const version = await checkBrowser(new AbortController().signal, async () => browser);
    expect(version).toBe("test");
    expect(browser.close).toHaveBeenCalledTimes(1);
});

test("closes the browser when the title is wrong", async () => {
    const browser = createBrowser("Wrong page");
    const check = checkBrowser(new AbortController().signal, async () => browser);
    await expect(check).rejects.toThrow("Unexpected page title");
    expect(browser.close).toHaveBeenCalledTimes(1);
});

test("an interrupt during launch closes the browser before opening a page", async () => {
    const browser = createBrowser();
    const controller = new AbortController();
    const check = checkBrowser(controller.signal, async () => browser);
    controller.abort(new Error("Stopped"));
    await expect(check).rejects.toThrow("Stopped");
    expect(browser.newPage).not.toHaveBeenCalled();
    expect(browser.close).toHaveBeenCalledTimes(1);
});

test("missing Chromium exits with an install command", () => {
    const result = Bun.spawnSync([process.execPath, join(import.meta.dir, "../index.ts")], {
        env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: join(import.meta.dir, "missing-browser") }
    });
    expect(result.exitCode).toBe(1);
    expect(result.stderr.toString()).toContain("bun run browser:install");
});
