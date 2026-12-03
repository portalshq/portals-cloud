/**
 * Channel surface: the contract between a mounted channel app and the
 * Channels host. `mountChannel(slug, viewer)` calls
 * `configureChannelSurface(slug, viewer)` once; every app API/asset/page
 * helper then derives host-relative URLs from that single surface state —
 * no build-time flags and no per-app hardcoded slugs.
 *
 * - `channelApi`   app API path → `/api/channels/{slug}/...` (embedded) or unchanged (standalone)
 * - `channelAsset` app asset path → `/channel-apps/{slug}/public/...` or unchanged
 * - `channelPage`  canonical page → `/{slug}` (embedded) or `/` (standalone)
 * - `channelFetch` fetch that keeps the host's viewer credential and the app's guest identity
 * - `reminderFetch` notification subscriptions live on Channels itself, not the app proxy
 */

export interface HostViewer {
  getSnapshot(): { userId?: string; token: string; displayName?: string | null } | null;
  subscribe(listener: () => void): () => void;
  fetch(path: string, init?: RequestInit): Promise<Response>;
  requestSignIn(): void;
}

export type FollowDialogOutcome = "succeeded" | "cancelled" | "failed";

export interface HostRoomControls {
  sound: { getMuted(): boolean; subscribe(listener: () => void): () => void; toggle(): void };
  variant?: "preview";
  elements?: { chatMessages?: number; input?: boolean; reactions?: boolean; forms?: boolean; actions?: boolean };
  captions?: "on";
  onError?: () => void;
  shellChat?: boolean;
  onFollowDialog?: (open: (() => void) | null) => void;
  onFollowSettled?: (outcome: FollowDialogOutcome) => void;
  submitFollow?: (options: { email?: string }) => Promise<{ ok: boolean; verified?: boolean; error?: string; settingsUrl?: string }>;
  programName?: string;
  programId?: string;
}

interface ChannelSurface {
  slug: string;
  viewer: HostViewer;
  guestToken?: string;
  programId?: string;
  ready?: Promise<void>;
}

let surface: ChannelSurface | undefined;

/** Called once by the app's `mountChannel`; returns a cleanup that releases the surface. */
export function configureChannelSurface(slug: string, viewer: HostViewer): () => void {
  const current: ChannelSurface = { slug, viewer };
  surface = current;
  return () => { if (surface === current) surface = undefined; };
}

/** True once the app is mounted inside a Channels room. */
export function inChannels(): boolean {
  return Boolean(surface);
}

/** App API path. Embedded: proxied through the channel's `/api/channels/{slug}` namespace. */
export function channelApi(path: string): string {
  return surface && path.startsWith("/api/") ? `/api/channels/${surface.slug}${path.slice(4)}` : path;
}

/** App public asset path. Embedded: served through the `/channel-apps/{slug}` CDN proxy. */
export function channelAsset(path: string): string {
  return surface ? `/channel-apps/${surface.slug}/public${path}` : path;
}

/** Canonical watch page for the channel (embedded) or the app root (standalone). */
export function channelPage(): string {
  return surface ? `/${surface.slug}` : "/";
}

export function channelProgramId(): string | undefined {
  return surface?.programId;
}

async function prepareSurface(): Promise<void> {
  const current = surface;
  if (!current) return;
  if (!current.ready) current.ready = (async () => {
    const key = `channel:guest:${current.slug}`;
    try { current.guestToken = sessionStorage.getItem(key) || undefined; } catch { /* session storage is optional */ }
    const send = () => current.viewer.fetch(channelApi("/api/channel"), {
      headers: current.guestToken ? { "X-Guest-Token": current.guestToken } : {},
    });
    let response = await send();
    if (response.status === 401 && current.guestToken) {
      current.guestToken = undefined;
      response = await send();
    }
    if (!response.ok) throw new Error("Channel unavailable");
    const channel = await response.json() as { guestToken?: string; program?: { id?: string } };
    current.guestToken = channel.guestToken;
    current.programId = channel.program?.id;
    try { if (current.guestToken) sessionStorage.setItem(key, current.guestToken); } catch { /* optional */ }
  })().catch((error) => { current.ready = undefined; throw error; });
  await current.ready;
}

/** Routes app calls through Channels and keeps the host's viewer credential. */
export async function channelFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const current = surface;
  if (!current) return fetch(path, init);
  await prepareSurface();
  const headers = new Headers(init.headers);
  if (current.guestToken) headers.set("X-Guest-Token", current.guestToken);
  return current.viewer.fetch(channelApi(path), { ...init, headers });
}

/** Reminder subscriptions live on Channels itself, not the app proxy. */
export async function reminderFetch(init: RequestInit = {}): Promise<Response> {
  const current = surface;
  if (!current) return fetch("/api/notifications/subscriptions", init);
  await prepareSurface();
  let body = init.body;
  if (typeof body === "string") body = JSON.stringify({ ...JSON.parse(body), programId: current.programId });
  return current.viewer.fetch("/api/notifications/subscriptions", { ...init, body });
}
