import { chromium } from "playwright";

const fixture = `<!doctype html>
<html lang="en">
    <head><title>Zoey browser check</title></head>
    <body><h1>Zoey</h1><p>Chromium is running.</p></body>
</html>`;

export async function checkBrowser() {
    const browser = await chromium.launch({ headless: false });

    try {
        const page = await browser.newPage();
        await page.setContent(fixture);
        const title = await page.title();
        if (title !== "Zoey browser check") {
            throw new Error(`Unexpected page title: ${title}`);
        }
        return browser.version();
    } finally {
        await browser.close();
    }
}
