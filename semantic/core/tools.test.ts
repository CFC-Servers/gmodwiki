import { describe, it, expect } from "vitest";
import { registerTools } from "./tools.js";
import type { PageGetter } from "./types.js";

function registerFake(getPage: PageGetter) {
  const handlers = new Map<string, (args: any) => Promise<any>>();
  const server = {
    tool(name: string, _description: string, _schema: any, handler: (args: any) => Promise<any>) {
      handlers.set(name, handler);
    },
  };
  registerTools(server, { search: async () => [], getPage });
  return handlers;
}

const pages: Record<string, { title: string; content: string }> = {
  "Player:Say": { title: "Player:Say", content: "Makes a player say text." },
  "Global.print": { title: "Global.print", content: "Prints to the console." },
};

const getPage: PageGetter = async (address) => pages[address] ?? null;

describe("get_pages", () => {
  it("returns all requested pages in one response", async () => {
    const handlers = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Player:Say", "Global.print"] });
    const text = result.content[0].text;

    expect(result.isError).toBeUndefined();
    expect(text).toContain("# Player:Say\n\nMakes a player say text.\n\nSource: https://gmodwiki.com/Player:Say");
    expect(text).toContain("# Global.print\n\nPrints to the console.\n\nSource: https://gmodwiki.com/Global.print");
  });

  it("reports missing pages alongside the pages that were found", async () => {
    const handlers = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Player:Say", "Nope:Missing"] });
    const text = result.content[0].text;

    expect(result.isError).toBeUndefined();
    expect(text).toContain("Makes a player say text.");
    expect(text).toContain("No page found for 'Nope:Missing'");
  });

  it("sets isError when no requested page exists", async () => {
    const handlers = registerFake(getPage);
    const result = await handlers.get("get_pages")!({ addresses: ["Nope:Missing"] });

    expect(result.isError).toBe(true);
    expect(result.content[0].text).toContain("No page found for 'Nope:Missing'");
  });
});
