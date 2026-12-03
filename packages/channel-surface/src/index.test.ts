import { describe, expect, it, vi, afterEach } from "vitest";
import {
  channelApi,
  channelAsset,
  channelFetch,
  channelPage,
  channelProgramId,
  configureChannelSurface,
  inChannels,
  reminderFetch,
  type HostViewer,
} from "./index.js";

function viewer(fetchImpl?: HostViewer["fetch"]): HostViewer {
  return {
    getSnapshot: () => null,
    subscribe: () => () => undefined,
    fetch: fetchImpl ?? (vi.fn(async () => new Response("{}")) as HostViewer["fetch"]),
    requestSignIn: () => undefined,
  };
}

describe("channel surface", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("passes paths through untouched when standalone", async () => {
    const fetchMock = vi.fn(async () => new Response("ok"));
    vi.stubGlobal("fetch", fetchMock);
    expect(inChannels()).toBe(false);
    expect(channelApi("/api/channel")).toBe("/api/channel");
    expect(channelAsset("/logo.svg")).toBe("/logo.svg");
    expect(channelPage()).toBe("/");
    expect(channelProgramId()).toBeUndefined();
    await channelFetch("/api/x");
    expect(fetchMock).toHaveBeenCalledWith("/api/x", {});
  });

  it("rewrites api, asset, and page paths through the host when configured", () => {
    const reset = configureChannelSurface("bears", viewer());
    expect(inChannels()).toBe(true);
    expect(channelApi("/api/chat")).toBe("/api/channels/bears/chat");
    expect(channelApi("/static/x.js")).toBe("/static/x.js");
    expect(channelAsset("/logo.svg")).toBe("/channel-apps/bears/public/logo.svg");
    expect(channelPage()).toBe("/bears");
    reset();
    expect(inChannels()).toBe(false);
    expect(channelPage()).toBe("/");
  });

  it("channelFetch prepares the surface, stores the guest token, and forwards it", async () => {
    const calls: RequestInit[] = [];
    const host = viewer(async (_path, init) => {
      calls.push(init ?? {});
      return new Response(JSON.stringify({ guestToken: "g-1", program: { id: "p-9" } }), { status: 200 });
    });
    const reset = configureChannelSurface("ebook", host);
    await channelFetch("/api/channel");
    expect(channelProgramId()).toBe("p-9");
    await channelFetch("/api/chat", { method: "POST", body: "hi" });
    expect((calls.at(-1)!.headers as Headers).get("X-Guest-Token")).toBe("g-1");
    expect(calls.at(-1)!.body).toBe("hi");
    reset();
  });

  it("retries surface preparation after a failed handshake", async () => {
    const host = viewer(vi.fn()
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValue(new Response("{}")));
    const reset = configureChannelSurface("ebook", host);
    await expect(channelFetch("/api/channel")).rejects.toThrow("offline");
    await channelFetch("/api/channel");
    expect(host.fetch).toHaveBeenCalledTimes(3);
    reset();
  });

  it("reminderFetch injects the program id into the subscription body", async () => {
    const bodies: string[] = [];
    const host = viewer(async (_path, init) => {
      if (init?.body) bodies.push(String(init.body));
      return new Response(JSON.stringify({ program: { id: "p-1" } }));
    });
    const reset = configureChannelSurface("ebook", host);
    await reminderFetch({ method: "POST", body: JSON.stringify({ endpoint: "x" }) });
    expect(JSON.parse(bodies.at(-1)!)).toEqual({ endpoint: "x", programId: "p-1" });
    reset();
  });
});
