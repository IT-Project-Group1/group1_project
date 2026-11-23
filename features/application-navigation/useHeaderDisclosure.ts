"use client";

import { useEffect, useRef } from "react";

export function useHeaderDisclosure(open: boolean, close: () => void) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }
    function keyboard(event: KeyboardEvent) {
      if (document.querySelector("dialog[open]")) return;
      if (event.key === "Escape") {
        close();
        root.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
      }
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", keyboard);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", keyboard);
    };
  }, [open, close]);
  return root;
}
