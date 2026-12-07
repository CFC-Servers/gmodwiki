import { describe, expect, it } from "vitest";
import { minimumPageCount, parsePageList } from "./get_page_manifest.js";
import { isPageResponse } from "./pages.js";

const fullPageList = Array.from({ length: minimumPageCount }, (_, index) => ({
  address: `Page_${index}`,
  updateCount: 1,
  viewCount: 1,
}));

describe("parsePageList", () => {
  it("accepts a full page list", () => {
    expect(parsePageList(fullPageList)).toHaveLength(minimumPageCount);
  });

  it("rejects a response that is not a page list", () => {
    expect(() => parsePageList({ error: "maintenance" })).toThrow("malformed");
    expect(() => parsePageList([...fullPageList, { address: 5 }])).toThrow("malformed");
  });

  it("rejects an empty or truncated page list", () => {
    expect(() => parsePageList([])).toThrow("expected at least");
    expect(() => parsePageList(fullPageList.slice(1))).toThrow("expected at least");
  });
});

describe("isPageResponse", () => {
  it("accepts a page with a title, address and html", () => {
    expect(isPageResponse({ title: "Player:Say", address: "Player:Say", html: "<p></p>" })).toBe(true);
  });

  it("rejects error payloads and pages without html", () => {
    expect(isPageResponse({ error: "maintenance" })).toBe(false);
    expect(isPageResponse({ title: "Player:Say", address: "Player:Say" })).toBe(false);
    expect(isPageResponse(null)).toBe(false);
  });
});
