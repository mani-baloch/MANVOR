"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

function resolveAnchorTarget(hash: string): HTMLElement | number | null {
  if (!hash || hash === "#" || hash === "#top") {
    return document.getElementById("top") ?? 0;
  }

  try {
    const id = decodeURIComponent(hash.slice(1));
    return id ? document.getElementById(id) : null;
  } catch {
    return null;
  }
}

export function SmoothScroll() {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const previousPathnameRef = useRef<string | null>(null);

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      syncTouch: false,
      touchMultiplier: 1,
      autoRaf: true,
      autoResize: true,
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
      prevent: () => document.body.hasAttribute("data-scroll-locked"),
    });

    lenisRef.current = lenis;

    const handleAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const eventTarget = event.target;
      if (!(eventTarget instanceof Element)) return;

      const anchor = eventTarget.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (
        url.origin !== window.location.origin ||
        url.pathname !== window.location.pathname ||
        !url.hash
      ) {
        return;
      }

      const scrollTarget = resolveAnchorTarget(url.hash);
      if (scrollTarget === null) return;

      event.preventDefault();

      if (window.location.hash !== url.hash) {
        window.history.pushState(null, "", url.hash);
      }

      lenis.scrollTo(scrollTarget, { duration: 1.1 });
    };

    document.addEventListener("click", handleAnchorClick);

    // Handle initial hash navigation cleanly on load
    let initialHashRaf: number | null = null;
    if (window.location.hash) {
      const initialTarget = resolveAnchorTarget(window.location.hash);
      if (initialTarget !== null) {
        initialHashRaf = window.requestAnimationFrame(() => {
          lenis.scrollTo(initialTarget, { duration: 1.1 });
        });
      }
    }

    return () => {
      if (initialHashRaf !== null) {
        window.cancelAnimationFrame(initialHashRaf);
      }
      document.removeEventListener("click", handleAnchorClick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;

    if (previousPathnameRef.current === null) {
      previousPathnameRef.current = pathname;
      return;
    }

    if (previousPathnameRef.current === pathname) return;
    previousPathnameRef.current = pathname;

    // Reset inertia and recalculate document dimensions after App Router navigation
    lenis.stop();
    const hashTarget = window.location.hash
      ? resolveAnchorTarget(window.location.hash)
      : null;
    lenis.scrollTo(hashTarget ?? 0, { immediate: true, force: true });
    lenis.start();

    const resizeRaf = window.requestAnimationFrame(() => {
      lenis.resize();
    });

    return () => {
      window.cancelAnimationFrame(resizeRaf);
    };
  }, [pathname]);

  return null;
}
