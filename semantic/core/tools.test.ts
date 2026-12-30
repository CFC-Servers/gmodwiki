import { describe, it, expect } from "vitest";
import { registerTools } from "./tools.js";
import type { PageGetter, ToolAnnotations } from "./types.js";

function registerFake(getPage: PageGetter) {
  const handlers = new Map<string, (args: any) => Promise<any>>();
  const annotations = new Map<string, ToolAnnotations>();

  const server = {
    tool(name: string, _description: string, _schema: any, toolAnnotations: ToolAnnotations, handler: (args: any) => Promise<any>) {
      handlers.set(name, handler);
      annotations.set(name, toolAnnotations);
    },
  };

  registerTools(server, { search: async () => [], getPage });

  return { handlers, annotations };
}

const pages: Record<string, { title: string; content: string }> = {
  "Player:Say": { title: "Player:Say", content: "Makes a player say text." },
  "Global.print": { title: "Global.print", content: "Prints to the console." },
};

const getPage: PageGetter = async (address) => {
  if (address === "Broken:Page") throw new Error("HTTP 503");
  return pages[address] ?? null;
};

describe("registerTools", () => {
  it("gives every tool a title and marks it as read-only and closed-world", () => {
    const { annotations } = registerFake(getPage);

    expect(Object.fromEntries(annotations)).toEqual({
      search_wiki: { title: "Search GMod Wiki", readOnlyHint: true, openWorldHint: false },
      get_page: { title: "Get GMod Wiki Page", readOnlyHint: true, openWorldHint: false },
      get_pages: { title: "Get GMod Wiki Pages", readOnlyHint: true, openWorldHint: false },
    });
  });
});

describe("get_page", () => {
  it("reports a missing page as an error", async () => {
    const { handlers } = registerFake(getPage);
    const result = await handlers.get("get_page")!({ address: "Nope:Missing" });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe("No page found for 'Nope:Missing'");
  });

  it("reports a failed fetch differently from a missing page", async () => {
    const { handlers } = registerFake(getPage);
    const result = await handlers.get("get_page")!({ address: "Broken:Page" });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toBe("Failed to fetch 'Broken:Page': HTTP 503");
  });
});

describe("get_pages", () => {
  it("returns all requested pages in one response", async () => {
    const { handlers } = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Player:Say", "Global.print"] });
    const text = result.content[0].text;

    expect(result.isError).toBeUndefined();
    expect(text).toContain("# Player:Say\n\nMakes a player say text.\n\nSource: https://gmodwiki.com/Player:Say");
    expect(text).toContain("# Global.print\n\nPrints to the console.\n\nSource: https://gmodwiki.com/Global.print");
  });

  it("reports missing pages alongside the pages that were found", async () => {
    const { handlers } = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Player:Say", "Nope:Missing"] });
    const text = result.content[0].text;

    expect(result.isError).toBeUndefined();
    expect(text).toContain("Makes a player say text.");
    expect(text).toContain("No page found for 'Nope:Missing'");
  });

  it("reports failed fetches alongside the pages that were found", async () => {
    const { handlers } = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Player:Say", "Broken:Page"] });
    const text = result.content[0].text;

    expect(result.isError).toBeUndefined();
    expect(text).toContain("Makes a player say text.");
    expect(text).toContain("Failed to fetch 'Broken:Page': HTTP 503");
  });

  it("sets isError when no requested page exists", async () => {
    const { handlers } = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Nope:Missing"] });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("No page found for 'Nope:Missing'");
  });
});
