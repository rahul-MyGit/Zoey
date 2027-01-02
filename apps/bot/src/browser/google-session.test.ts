import { expect, test } from "bun:test";
import { parseAccountLabel } from "./google-session";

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
