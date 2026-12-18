import { useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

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
 * - Optional subtle magnetic pull restricted to fine desktop pointers only;
 *   automatically disabled on touch, keyboard focus, and `prefers-reduced-motion`.
 */
export function SignatureButton(props: ButtonProps | RouterLinkProps) {
  const ref = useRef<HTMLElement | null>(null);
  const { variant = "primary", className, children, magnetic = true } = props;

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!magnetic || e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.08;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.12;
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
  };

  const resetPointer = () => {
    if (ref.current) ref.current.style.transform = "";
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
  void _v; void _m; void _c; void _ch;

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
