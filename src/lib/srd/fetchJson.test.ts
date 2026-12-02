import { afterEach, describe, expect, test, vi } from "vite-plus/test";

import { fetchSrdJson, SRD_FRESH_MS } from "./fetchJson";

describe("fetchSrdJson", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  test("a second read inside 7 days does not call the network", async () => {
    vi.stubEnv("VITE_SRD_DATA_URL", "https://example.test/srd");
    const store = new Map<string, Response>();
    vi.stubGlobal("caches", {
      open: async () => ({
        match: async (url: string) => store.get(url),
        put: async (url: string, response: Response) => {
          store.set(url, response);
        },
      }),
    });
    const fetchMock = vi.fn(
      async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(Date, "now").mockReturnValue(1_000);

    await expect(fetchSrdJson("spells.json")).resolves.toEqual({ ok: true });
    await expect(fetchSrdJson("spells.json")).resolves.toEqual({ ok: true });

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("a file older than 7 days is downloaded again", async () => {
    vi.stubEnv("VITE_SRD_DATA_URL", "https://example.test/srd");
    const store = new Map<string, Response>();
    vi.stubGlobal("caches", {
      open: async () => ({
        match: async (url: string) => store.get(url),
        put: async (url: string, response: Response) => {
          store.set(url, response);
        },
      }),
    });
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ n: 1 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);

    await fetchSrdJson("spells.json");
    now.mockReturnValue(1_000 + SRD_FRESH_MS + 1);
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ n: 2 }), { status: 200 }));
    await expect(fetchSrdJson("spells.json")).resolves.toEqual({ n: 2 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("a failed download keeps the saved copy", async () => {
    vi.stubEnv("VITE_SRD_DATA_URL", "https://example.test/srd");
    const store = new Map<string, Response>();
    vi.stubGlobal("caches", {
      open: async () => ({
        match: async (url: string) => store.get(url),
        put: async (url: string, response: Response) => {
          store.set(url, response);
        },
      }),
    });
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ n: 1 }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const now = vi.spyOn(Date, "now").mockReturnValue(1_000);

    await fetchSrdJson("spells.json");
    now.mockReturnValue(1_000 + SRD_FRESH_MS + 1);
    fetchMock.mockRejectedValue(new Error("offline"));
    await expect(fetchSrdJson("spells.json")).resolves.toEqual({ n: 1 });
  });
});
