"use client";

import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const emptySubscribe = () => () => {};

/**
 * Renders modal overlays directly into `document.body` so they are never
 * trapped or clipped by ancestor `transform`, `overflow`, or `backdrop-filter`
 * stacking contexts in Mobile / Standalone PWA views.
 */
export function ModalPortal({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  if (!mounted) return null;
  return createPortal(children, document.body);
}
