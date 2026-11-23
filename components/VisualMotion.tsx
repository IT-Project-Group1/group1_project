"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "@/i18n/routing";

/** Progressive enhancement: content stays visible until a below-fold reveal can start. */
export function VisualMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  useEffect(() => {
    const container = root.current;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!container || preference.matches || !("IntersectionObserver" in window)) return;
    const seen = new WeakSet<HTMLElement>(), prepared = new Set<HTMLElement>(), frames = new Set<number>();
    document.documentElement.classList.add("js-motion");
    function frame(callback: () => void) {
      const id = requestAnimationFrame(() => { frames.delete(id); callback(); });
      frames.add(id);
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const element = entry.target as HTMLElement;
        observer.unobserve(element);
        prepared.add(element);
        element.dataset.revealState = "ready";
        frame(() => frame(() => { element.dataset.revealState = "visible"; }));
      }
    }, { rootMargin: "0px 0px 80px 0px", threshold: 0.05 });
    function scan() {
      for (const element of container!.querySelectorAll<HTMLElement>("[data-reveal]")) {
        if (seen.has(element)) continue;
        seen.add(element);
        if (preference.matches || element.dataset.revealState === "visible") continue;
        const rect = element.getBoundingClientRect();
        // Never hide the first screen or content already reached during route navigation.
        if (rect.top < window.innerHeight && rect.bottom > 0) continue;
        observer.observe(element);
      }
    }
    const mutations = new MutationObserver(scan);
    mutations.observe(container, { childList: true, subtree: true });
    scan();
    function stopMovement() {
      if (!preference.matches) return;
      observer.disconnect();
      frames.forEach(cancelAnimationFrame);
      frames.clear();
      prepared.forEach(element => { element.dataset.revealState = "visible"; });
      document.documentElement.classList.remove("js-motion");
    }
    preference.addEventListener("change", stopMovement);
    return () => {
      observer.disconnect(); mutations.disconnect();
      preference.removeEventListener("change", stopMovement);
      frames.forEach(cancelAnimationFrame);
      prepared.forEach(element => { element.dataset.revealState = "visible"; });
      document.documentElement.classList.remove("js-motion");
    };
  }, [pathname]);
  return <div ref={root}>{children}</div>;
}
