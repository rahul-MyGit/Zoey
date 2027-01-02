import { expect, test } from "bun:test";
import { parseAccountLabel, verifyAccount } from "./google-session";

test("reads the account name and address from the profile control", () => {
    expect(parseAccountLabel("Google Account: Zoey Recorder\n (Bot@example.invalid)")).toEqual({
        name: "Zoey Recorder",
        email: "bot@example.invalid"
    });
});

test("does not accept a signed-out or incomplete profile label", () => {
    for (const label of ["Sign in", "Zoey", "Google Account: (a@b)", "Google Account: Zoey"]) {
        expect(parseAccountLabel(label)).toBeUndefined();
    }
});

const account = { name: "Zoey Recorder", email: "bot@example.invalid" };
const label = "Google Account: Zoey Recorder (bot@example.invalid)";
const url = "https://myaccount.google.com/?hl=en";

test("a fresh check accepts the same verified account", () => {
    expect(verifyAccount(url, label, account)).toEqual(account);
});

test("expired and unverified sessions stop before guest access", () => {
    expect(() => verifyAccount("https://accounts.google.com/", label, account)).toThrow("expired");
    expect(() => verifyAccount("https://myaccount.google.com.invalid/", label, account)).toThrow(
        "expired"
    );
    expect(() => verifyAccount(url, null, account)).toThrow("session:login");
});

test("identity changes fail without printing the account details", () => {
    for (const changed of [label.replace("Recorder", "Other"), label.replace("bot@", "other@")]) {
        expect(() => verifyAccount(url, changed, account)).toThrow(
            /^Recorder identity changed\. Run bun run session:login\.$/
        );
    }
});
