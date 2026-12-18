import { useEffect, useState } from "react";
import { useRouterState } from "@tanstack/react-router";
import Lenis from "lenis";
import { useCart } from "@/lib/cart";
import { ensureScrollTrigger, gsap, ScrollTrigger } from "@/lib/gsap";

let activeLenis: Lenis | null = null;

/** Smoothly scroll to the top using Lenis when active, otherwise native scroll. */
export function scrollToTopSmooth() {
  if (activeLenis) {
    activeLenis.scrollTo(0, { duration: 0.9 });
    return;
  }
  if (typeof window !== "undefined") {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  }
}

function hasOpenModalDialog(): boolean {
  if (typeof document === "undefined") return false;
  const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]');
  if (dialogs.length > 0) return true;
  return document.body.style.overflow === "hidden";
}

/**
 * Client-only Lenis smooth wheel scroll synced to GSAP ticker & ScrollTrigger.
 * - `syncTouch: false` preserves native iOS/mobile touch momentum.
 * - Pauses automatically when MiniCart or any modal dialog is open.
 * - Disabled on `/admin-portal` (`enabled={false}`) and under `prefers-reduced-motion: reduce`.
 */
export function SmoothScrollProvider({ enabled = true }: { enabled?: boolean }) {
  const cartOpen = useCart((s) => s.open);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!enabled || reducedMotion) {
      if (activeLenis) {
        activeLenis.destroy();
        activeLenis = null;
      }
      return;
    }

    if (!ensureScrollTrigger()) return;

    const lenis = new Lenis({
      smoothWheel: true,
      syncTouch: false,
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    activeLenis = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on("scroll", onScroll);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    const syncPause = () => {
      if (useCart.getState().open || hasOpenModalDialog()) {
        lenis.stop();
      } else {
        lenis.start();
      }
    };

    const observer = new MutationObserver(syncPause);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-modal", "style"],
    });
    syncPause();

    return () => {
      observer.disconnect();
      gsap.ticker.remove(onTick);
      lenis.off("scroll", onScroll);
      lenis.destroy();
      if (activeLenis === lenis) activeLenis = null;
    };
  }, [enabled, reducedMotion]);

  // Keep MiniCart state synced immediately
  useEffect(() => {
    const lenis = activeLenis;
    if (!lenis) return;
    if (cartOpen || hasOpenModalDialog()) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [cartOpen]);

  // Refresh ScrollTrigger & Lenis dimensions cleanly on route transitions
  useEffect(() => {
    if (!enabled || reducedMotion) return;
    const raf = window.requestAnimationFrame(() => {
      activeLenis?.resize();
      if (ensureScrollTrigger()) {
        ScrollTrigger.refresh();
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [pathname, enabled, reducedMotion]);

  return null;
}
