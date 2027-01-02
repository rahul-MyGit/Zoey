import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { type Browser, chromium, type Page } from "playwright";
import { openPrejoin } from "../src/call/prejoin";

const link = "https://meet.google.com/xyz-abcd-efg";
let browser: Browser;
let page: Page;

beforeAll(async () => {
    browser = await chromium.launch({ channel: "chromium", chromiumSandbox: true });
});
afterAll(async () => {
    await browser.close();
});
beforeEach(async () => {
    page = await browser.newPage({ serviceWorkers: "block" });
    page.setDefaultTimeout(2000);
});
afterEach(async () => {
    await page.close();
});

async function fixture(html: string) {
    await page.route("**/*", (route) => route.fulfill({ contentType: "text/html", body: html }));
    await openPrejoin(page, link, 900);
}

test("dismisses an informational dialog without clicking join", async () => {
    await fixture(`<div role="dialog"><button onclick="this.parentNode.remove()">Got it</button></div>
        <button onclick="this.remove()">Ask to join</button>`);
    expect(await page.getByRole("dialog").count()).toBe(0);
    expect(await page.getByText("Ask to join").count()).toBe(1);
});

test("guest entry and invalid meeting codes stop before admission", async () => {
    await expect(
        fixture('<input aria-label="Your name"><button>Join now</button>')
    ).rejects.toThrow("Guest access refused");
    await expect(fixture("<p>Check your meeting code</p>")).rejects.toThrow(
        "rejected the meeting code"
    );
});

test("an unknown screen produces a fixed message without meeting details", async () => {
    await expect(fixture("<p>Private meeting title</p>")).rejects.toThrow(
        /^Could not recognize the Meet pre-join screen\. Check the link and session\.$/
    );
});
