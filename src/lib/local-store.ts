"use client";

import { useSyncExternalStore } from "react";

/**
 * Small localStorage-backed stores used for:
 *  - the wishlist (device-level; synced to `favourites` when signed in)
 *  - DEMO activity (requests made while the database is not connected)
 */
type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let v = fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw) v = JSON.parse(raw) as T;
  } catch { /* storage unavailable */ }
  cache.set(key, v);
  return v;
}

export function write<T>(key: string, value: T) {
  cache.set(key, value);
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* ignore */ }
  listeners.get(key)?.forEach((l) => l());
}

export function useLocal<T>(key: string, fallback: T): T {
  return useSyncExternalStore(
    (cb) => {
      if (!listeners.has(key)) listeners.set(key, new Set());
      listeners.get(key)!.add(cb);
      return () => listeners.get(key)!.delete(cb);
    },
    () => read(key, fallback),
    () => fallback,
  );
}

/* ---------- wishlist ---------- */
export interface WishEntry { id: string; module: string; title: string; image?: string; price: string; href: string }
const EMPTY_WISH: WishEntry[] = [];
export const WISH_KEY = "nuststore.wishlist";
export const useWishlist = () => useLocal<WishEntry[]>(WISH_KEY, EMPTY_WISH);
export function toggleWish(entry: WishEntry) {
  const list = read<WishEntry[]>(WISH_KEY, EMPTY_WISH);
  const exists = list.some((w) => w.id === entry.id);
  write(WISH_KEY, exists ? list.filter((w) => w.id !== entry.id) : [entry, ...list]);
  return !exists;
}

/* ---------- demo activity ---------- */
export type ActivityKind = "rental" | "swap" | "purchase" | "donation" | "stay" | "care" | "listing";
export interface Activity {
  id: string; kind: ActivityKind; title: string; detail: string; href?: string; status: string; createdAt: string;
}
const EMPTY_ACT: Activity[] = [];
export const ACT_KEY = "nuststore.demo.activity";
export const useActivity = () => useLocal<Activity[]>(ACT_KEY, EMPTY_ACT);
export function recordActivity(a: Omit<Activity, "createdAt" | "status"> & { status?: string }) {
  const list = read<Activity[]>(ACT_KEY, EMPTY_ACT);
  write(ACT_KEY, [{ status: "pending", createdAt: new Date().toISOString(), ...a }, ...list].slice(0, 100));
}
export function setActivityStatus(id: string, status: string) {
  write(ACT_KEY, read<Activity[]>(ACT_KEY, EMPTY_ACT).map((a) => (a.id === id ? { ...a, status } : a)));
}
export function clearActivity() { write(ACT_KEY, EMPTY_ACT); }
