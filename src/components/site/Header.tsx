import { Link } from "@tanstack/react-router";
import { ShoppingBag, Menu, X, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCart, cartCount } from "@/lib/cart";
import { ThemeToggle } from "./ThemeToggle";
import { BrandWordmark } from "./BrandWordmark";
import { useSession, useIsAdmin } from "@/hooks/use-auth";

const nav = [
  { to: "/", label: "גלריה" },
  { to: "/shop", label: "קטלוג" },
  { to: "/shop/square", label: "מרובעות" },
  { to: "/shop/rectangle", label: "מלבניות" },
  { to: "/custom", label: "הקשבה לחלל" },
  { to: "/about", label: "אודות" },
  { to: "/contact", label: "צור קשר" },
];

export function Header() {
  const items = useCart((s) => s.items);
  const setOpen = useCart((s) => s.setOpen);
  const [mobile, setMobile] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const count = cartCount(items);
  const { user } = useSession();
  const { data: isAdmin } = useIsAdmin(user);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!mobile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobile(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobile]);

  return (
    <header className={`site-header glass-strong sticky top-0 z-40 ${scrolled ? "is-scrolled" : ""}`}>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-obsidian focus:px-4 focus:py-2 focus:text-sm focus:text-gallery-canvas"
      >
        דלג לתוכן המרכזי
      </a>
      <div className="site-header-inner mx-auto grid h-16 max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 md:flex md:h-20 md:justify-between md:px-8">
        <Link to="/" className="flex min-h-11 min-w-0 items-center gap-3 md:shrink-0">
          <img
            src="/favicon-192.png"
            alt=""
            width={40}
            height={40}
            className="h-10 w-10 rounded-full border border-hairline object-cover"
          />
          <div className="min-w-0 leading-tight">
            <div className="font-display text-base sm:text-xl font-bold leading-none">
              <BrandWordmark />
            </div>
            <div className="hidden sm:block text-[11px] tracking-[0.14em] text-muted-foreground" dir="ltr">
              Glass Art Gallery
            </div>
          </div>
        </Link>

        <nav aria-label="ניווט ראשי" className="hidden md:flex items-center gap-7 text-sm">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="link-underline py-1 text-foreground/80 transition-colors hover:text-foreground"
              activeProps={{ className: "text-foreground font-medium" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {isAdmin && (
            <Link
              to="/admin-portal"
              aria-label="פאנל ניהול"
              title="פאנל ניהול"
              className="grid h-11 w-11 place-items-center rounded-full border border-hairline text-foreground transition-colors hover:border-copper-deep hover:text-copper-deep"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            </Link>
          )}
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`${count} פריטים בעגלת הקניות — פתיחת עגלה`}
            data-cart-trigger
            className="relative grid h-11 w-11 place-items-center rounded-full border border-hairline text-foreground transition-colors hover:border-copper-deep hover:text-copper-deep"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            {count > 0 && (
              <span aria-hidden="true" className="tabular-nums-bidi absolute -top-1 -end-1 grid h-5 min-w-5 place-items-center rounded-full bg-obsidian px-1 text-[11px] font-medium text-gallery-canvas dark:bg-copper-deep dark:text-obsidian">
                {count}
              </span>
            )}
          </button>
          <button
            ref={menuBtnRef}
            type="button"
            onClick={() => setMobile((v) => !v)}
            aria-label={mobile ? "סגור תפריט" : "פתח תפריט"}
            aria-expanded={mobile}
            aria-controls="mobile-nav"
            className="md:hidden grid h-11 w-11 place-items-center rounded-full border border-hairline text-foreground"
          >
            {mobile ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobile && (
        <nav id="mobile-nav" aria-label="תפריט נייד" className="md:hidden border-t border-hairline bg-gallery-canvas px-6 py-4">
          <div className="flex flex-col divide-y divide-hairline">
            {nav.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={() => setMobile(false)}
                className="flex min-h-12 items-center text-base text-foreground/85 hover:text-foreground"
                activeProps={{ className: "text-copper-deep font-medium" }}
                activeOptions={{ exact: n.to === "/" }}
              >
                {n.label}
              </Link>
            ))}
            {isAdmin && (
              <Link
                to="/admin-portal"
                onClick={() => setMobile(false)}
                className="flex min-h-12 items-center text-base text-copper-deep"
              >
                פאנל ניהול
              </Link>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}
