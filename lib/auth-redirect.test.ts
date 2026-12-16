import { describe, expect, it } from "vitest";
import { authDestination } from "./auth-redirect";

describe("authDestination", () => {
  it("preserves an internal path and its query and anchor", () => {
    expect(authDestination("/tagihan?lihat=bukti#rincian")).toBe("/tagihan?lihat=bukti#rincian");
  });

  it("uses the homepage when the destination is missing or external", () => {
    for (const input of [null, "https://example.com", "//example.com"]) {
      expect(authDestination(input)).toBe("/");
    }
  });
});
