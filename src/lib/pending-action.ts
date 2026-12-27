import type { PendingAuthAction } from "@/lib/types";

const PENDING_ACTION_KEY = "maison_aurele_pending_action_v1";
const MAX_AGE_MS = 30 * 60 * 1000; // 30 minutes

/**
 * Ensures redirect targets are safe internal relative paths only.
 */
export function safeInternalPath(raw: string | null | undefined, fallback = "/account"): string {
  if (!raw || typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return fallback;
  }
  // Avoid redirecting back into login/register loops
  if (trimmed.startsWith("/login") || trimmed.startsWith("/register")) {
    return fallback;
  }
  return trimmed;
}

export type PendingAuthActionInput = PendingAuthAction extends infer T
  ? T extends PendingAuthAction
    ? Omit<T, "createdAt">
    : never
  : never;

export function savePendingAction(action: PendingAuthActionInput): void {
  if (typeof window === "undefined") return;
  try {
    const payload = {
      ...action,
      returnTo: safeInternalPath(action.returnTo, "/account"),
      createdAt: Date.now(),
    } as PendingAuthAction;
    window.localStorage.setItem(PENDING_ACTION_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

export function readPendingAction(): PendingAuthAction | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(PENDING_ACTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingAuthAction;
    if (!parsed || typeof parsed !== "object" || !parsed.productId || !parsed.type) {
      window.localStorage.removeItem(PENDING_ACTION_KEY);
      return null;
    }
    if (Date.now() - (parsed.createdAt || 0) > MAX_AGE_MS) {
      window.localStorage.removeItem(PENDING_ACTION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearPendingAction(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PENDING_ACTION_KEY);
  } catch {
    // ignore storage errors
  }
}

export function buildAuthRedirectUrl(
  mode: "register" | "login",
  returnTo: string,
  actionType?: "cart" | "wishlist"
): string {
  const safeReturn = safeInternalPath(returnTo, "/");
  const params = new URLSearchParams();
  params.set("returnTo", safeReturn);
  if (actionType) params.set("intent", actionType);
  return `/${mode}?${params.toString()}`;
}
