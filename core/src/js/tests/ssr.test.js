// @vitest-environment node
// Importing the package on the server (SSR: Next.js, Nuxt, Astro) must not
// touch the DOM. There is no document here; the import has to succeed and
// leave init() for the browser.
import { describe, expect, it } from "vitest";

describe("server-side import", () => {
  it("imports without a document", async () => {
    expect(typeof globalThis.document).toBe("undefined");
    const mod = await import("../index.js");
    expect(typeof mod.init).toBe("function");
    expect(typeof mod.default.toast).toBe("function");
  });
});
