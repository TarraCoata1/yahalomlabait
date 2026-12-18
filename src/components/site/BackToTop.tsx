import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";
import { useFooterVisible } from "@/hooks/use-footer-visible";
import { scrollToTopSmooth } from "@/components/site/SmoothScrollProvider";

export function BackToTop() {
  const [show, setShow] = useState(false);
  const footerVisible = useFooterVisible();
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button
      type="button"
      onClick={scrollToTopSmooth}
      aria-label="חזרה למעלה"
      className={`back-to-top-control fixed end-4 z-30 hidden h-12 w-12 place-items-center rounded-full glass-strong text-copper-deep border border-copper-deep/40 shadow-elegant transition-[opacity,transform,border-color] duration-200 ease-out hover:border-copper-deep active:scale-[0.97] sm:grid sm:end-6 ${
        show && !footerVisible ? "opacity-100 translate-y-0 pointer-events-auto" : "opacity-0 translate-y-4 pointer-events-none"
      }`}
    >
      <ChevronUp className="h-5 w-5" />
    </button>
  );
}
