import type { ApiUser } from "@shared";

export const DEFAULT_API_BASE = "https://toko-akifah.dwiwahyu.com";

const TOKEN_KEY = "akifah_desktop_token";
const USER_KEY = "akifah_desktop_user";
const BASE_URL_KEY = "akifah_desktop_api_base";
const OUTBOX_KEY = "akifah_desktop_outbox_v1";
const SNAP_PREFIX = "akifah_desktop_snap_";

export function getApiBase(): string {
  try {
    const saved = window.localStorage.getItem(BASE_URL_KEY)?.trim();
    return (saved || DEFAULT_API_BASE).replace(/\/+$/, "");
  } catch {
    return DEFAULT_API_BASE;
  }
}

export function setApiBase(url: string) {
  window.localStorage.setItem(BASE_URL_KEY, url.trim().replace(/\/+$/, ""));
}

export function getStoredToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): ApiUser | null {
  try {
    const raw = window.localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as ApiUser) : null;
  } catch {
    return null;
  }
}

export function saveAuth(token: string, user: ApiUser) {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuth() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
}

export async function apiFetch<T = unknown>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const base = getApiBase();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${base}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data as { error?: string }).error || `Request gagal (${res.status})`
    );
  }
  return data as T;
}

export function resolveAssetUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  return `${getApiBase()}${url.startsWith("/") ? "" : "/"}${url}`;
}

export interface DesktopOutboxItem {
  localId: string;
  type: "POS_TRANSACTION" | "PURCHASE" | "EXPENSE" | "OPNAME";
  refNo: string;
  label: string;
  amount?: number;
  createdAt: string;
  endpoint: string;
  payload: Record<string, unknown>;
  lastError?: string | null;
}

export function readOutbox(): DesktopOutboxItem[] {
  try {
    const raw = window.localStorage.getItem(OUTBOX_KEY);
    return raw ? (JSON.parse(raw) as DesktopOutboxItem[]) : [];
  } catch {
    return [];
  }
}

export function writeOutbox(items: DesktopOutboxItem[]) {
  try {
    window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function enqueueOutbox(
  item: Omit<DesktopOutboxItem, "localId" | "createdAt" | "lastError">
): DesktopOutboxItem {
  const full: DesktopOutboxItem = {
    ...item,
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
    lastError: null,
  };
  writeOutbox([full, ...readOutbox()]);
  return full;
}

export function saveLocalSnapshot<T>(key: string, data: T) {
  try {
    window.localStorage.setItem(`${SNAP_PREFIX}${key}`, JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function readLocalSnapshot<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(`${SNAP_PREFIX}${key}`);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
