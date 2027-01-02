"use client";

import { useState, useSyncExternalStore } from "react";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}

export function useStoredObject<T extends object>(key: string, fallback: T) {
  const [local, setLocal] = useState<T>();
  const raw = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(key); } catch { return null; }
  }, () => null);
  let value = fallback;
  try {
    const parsed = raw && JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) value = parsed;
  } catch { /* Ignore malformed cache entries. */ }

  function save(next: T) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setLocal(undefined);
      window.dispatchEvent(new Event("storage"));
    } catch {
      setLocal(next);
    }
  }
  return [local ?? value, save] as const;
}
