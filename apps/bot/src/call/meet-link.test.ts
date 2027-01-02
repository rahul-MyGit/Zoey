import { expect, test } from "bun:test";
import { MeetError, parseMeetLink } from "./meet-link";

const link = "https://meet.google.com/abc-defg-hij";

test("normalizes standard links without carrying account or tracking parameters", () => {
    expect(parseMeetLink(link)).toBe(link);
    expect(parseMeetLink(`  ${link.toUpperCase()}/?authuser=2&source=invite#test  `)).toBe(link);
});

test("rejects malformed codes, redirects, credentials and lookalike domains", () => {
    for (const value of [
        undefined,
        "",
        "abc-defg-hij",
        "http://meet.google.com/abc-defg-hij",
        "https://meet.google.com.invalid/abc-defg-hij",
        "https://user@meet.google.com/abc-defg-hij",
        "https://meet.google.com@other.invalid/abc-defg-hij",
        "https://meet.google.com:8080/abc-defg-hij",
        "https://meet.google.com/abc-def-hij",
        "https://meet.google.com/path/../abc-defg-hij",
        "https://meet.google.com/abc-defg-hi1",
        `${link}/extra`,
        `${link}?x=1\nother`
    ]) {
        expect(() => parseMeetLink(value)).toThrow(MeetError);
    }
});

test("invalid links do not appear in errors", () => {
    expect(() => parseMeetLink("https://example.invalid/private")).toThrow(
        /^Enter a Google Meet link in the form https:\/\/meet\.google\.com\/abc-defg-hij\.$/
    );
});
