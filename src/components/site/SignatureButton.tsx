import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { gsap, isFineDesktopPointer, prefersReducedMotion } from "@/lib/gsap";

type CommonProps = {
  variant?: "primary" | "secondary";
  className?: string;
  children: ReactNode;
  magnetic?: boolean;
};

type ButtonProps = CommonProps &
  ButtonHTMLAttributes<HTMLButtonElement> & { to?: undefined; href?: undefined };

type RouterLinkProps = CommonProps & {
  to: string;
  search?: Record<string, unknown>;
  onClick?: () => void;
  href?: undefined;
};

/**
 * Tactile Quiet Luxury CTA button.
 * - `scale(0.97)` press feedback (< 160ms ease-out).
 * - Subtle magnetic pull powered by `gsap.quickTo` on fine desktop pointers only;
 *   disabled on touch, keyboard focus, and `prefers-reduced-motion: reduce`.
 */
export function SignatureButton(props: ButtonProps | RouterLinkProps) {
  const ref = useRef<HTMLElement | null>(null);
  const quickRef = useRef<{
    x: gsap.QuickToFunc;
    y: gsap.QuickToFunc;
  } | null>(null);
  const { variant = "primary", className, children, magnetic = true } = props;

  useEffect(() => {
    const el = ref.current;
    if (!el || !magnetic || prefersReducedMotion() || !isFineDesktopPointer()) {
      quickRef.current = null;
      return;
    }

    const ctx = gsap.context(() => {
      quickRef.current = {
        x: gsap.quickTo(el, "x", { duration: 0.24, ease: "power3.out" }),
        y: gsap.quickTo(el, "y", { duration: 0.24, ease: "power3.out" }),
      };
    }, ref);

    return () => {
      quickRef.current = null;
      ctx.revert();
    };
  }, [magnetic]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!magnetic || !quickRef.current || e.pointerType !== "mouse") return;
    if (prefersReducedMotion() || !isFineDesktopPointer()) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.1;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.14;
    quickRef.current.x(dx);
    quickRef.current.y(dy);
  };

  const resetPointer = () => {
    if (!quickRef.current) return;
    quickRef.current.x(0);
    quickRef.current.y(0);
  };

  const classes = cn(
    "signature-btn",
    variant === "primary" ? "signature-btn-primary" : "signature-btn-secondary",
    "disabled:cursor-not-allowed disabled:opacity-50",
    className,
  );

  if (typeof props.to === "string") {
    return (
      <Link
        ref={ref as React.RefObject<HTMLAnchorElement>}
        to={props.to}
        search={props.search as never}
        onClick={props.onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={resetPointer}
        onBlur={resetPointer}
        className={classes}
      >
        {children}
      </Link>
    );
  }

  const { variant: _v, magnetic: _m, className: _c, children: _ch, ...rest } = props;
  void _v;
  void _m;
  void _c;
  void _ch;

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      {...rest}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
      onBlur={resetPointer}
      className={classes}
    >
      {children}
    </button>
  );
}
