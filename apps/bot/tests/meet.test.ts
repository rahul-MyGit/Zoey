import { afterAll, afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import { type Browser, chromium, type Page } from "playwright";
import { muteDevices, verifyMuted } from "../src/call/media";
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

const muted = `<button aria-label="Turn on microphone (⌘ + d)" data-is-muted="true"></button>
    <button aria-label="Turn on camera"></button>`;
const join = '<button onclick="this.remove()">Join now</button>';

test("turns off both devices and leaves muted devices alone", async () => {
    await fixture(`<button aria-label="Turn off microphone" onclick="this.ariaLabel='Turn on microphone'"></button>
        <button aria-label="Turn off camera" onclick="this.ariaLabel='Turn on camera'"></button>${join}`);
    await muteDevices(page);
    await verifyMuted(page);
    await fixture(muted + join);
    await page.evaluate(() => document.addEventListener("click", () => document.body.remove()));
    await muteDevices(page);
    expect(await page.getByText("Join now").count()).toBe(1);
});

test("conflicting states and duplicate toggles stop entry", async () => {
    await fixture(muted.replace("true", "false") + join);
    await expect(muteDevices(page)).rejects.toThrow("microphone state");
    await fixture(`${muted}<button aria-label="Turn off camera"></button>${join}`);
    await expect(muteDevices(page)).rejects.toThrow("camera state");
    expect(await page.getByText("Join now").count()).toBe(1);
});

test("a device that switches back on blocks the final check", async () => {
    await fixture(muted + join);
    await muteDevices(page);
    await page
        .getByLabel("Turn on camera")
        .evaluate((el) => el.setAttribute("aria-label", "Turn off camera"));
    await expect(verifyMuted(page)).rejects.toThrow("must both be off");
});
