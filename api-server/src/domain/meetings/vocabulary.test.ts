import { describe, expect, it } from "vitest";
import { namesToListenFor } from "./vocabulary";

describe("namesToListenFor", () => {
  it("lists each name once and skips diarization labels", () => {
    expect(namesToListenFor([["Alex", "Arjun Mehta"], ["alex", "Speaker 1"], null])).toEqual([
      "Alex",
      "Arjun",
      "Mehta",
    ]);
  });
});
