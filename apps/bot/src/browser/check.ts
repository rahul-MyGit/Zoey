import { existsSync } from "node:fs";
import { chromium } from "playwright";

const fixture = `<!doctype html>
<html lang="en">
    <head><title>Zoey browser check</title></head>
    <body><h1>Zoey</h1><p>Chromium is running.</p></body>
</html>`;

async function launchChromium() {
    if (!existsSync(chromium.executablePath())) {
        throw new Error(
            "Chromium is missing. Run bun run browser:install from the repository root."
        );
    }

    return chromium.launch({
        headless: false,
        chromiumSandbox: true,
        handleSIGINT: false,
        timeout: 15_000
    });
}

type CheckBrowser = {
    newPage(): Promise<{ setContent(html: string): Promise<void>; title(): Promise<string> }>;
    version(): string;
    close(): Promise<void>;
};

export async function checkBrowser(
    signal: AbortSignal,
    launch: () => Promise<CheckBrowser> = launchChromium
) {
    signal.throwIfAborted();
    const browser = await launch();

    try {
        // A stop request may arrive before Playwright returns a browser handle.
        signal.throwIfAborted();
        const page = await browser.newPage();
        await page.setContent(fixture);
        const title = await page.title();
        signal.throwIfAborted();
        if (title !== "Zoey browser check") {
            throw new Error(`Unexpected page title: ${title}`);
        }
        return browser.version();
    } finally {
        await browser.close();
    }
}
