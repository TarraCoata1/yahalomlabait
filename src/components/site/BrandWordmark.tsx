import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type BrandWordmarkProps = {
  /** Override displayed text (defaults to "יהלום לבית" or "YAHALOM LA BAIT"). */
  children?: ReactNode;
  variant?: "he" | "en";
  /** Render a delicate 4-point diamond star glint beside the wordmark. */
  sparkle?: boolean;
  /** Where to place the glint relative to reading direction (use "end" after Hebrew prefixes like "ב"). */
  sparklePosition?: "start" | "end";
  /** Surface context: "auto" adapts via `.dark`, "dark" forces the luminous champagne-copper tone for dark surfaces. */
  tone?: "auto" | "light" | "dark";
  className?: string;
};

/**
 * Quiet Luxury rose-copper champagne wordmark with a diamond glint.
 * - Base `color` (`--wm-base`) guarantees WCAG AA contrast on both light gallery canvas and dark obsidian.
 * - `@supports (background-clip: text)` adds a brushed-metal gradient, a diagonal diamond-white sheen (~4.5s)
 *   and a delicate 4-point diamond glint (`✦`).
 * - Holds the static brushed-metal gradient under `prefers-reduced-motion: reduce`.
 */
export function BrandWordmark({
  children,
  variant = "he",
  sparkle = true,
  sparklePosition = "start",
  tone = "auto",
  className,
}: BrandWordmarkProps) {
  const content = children ?? (variant === "en" ? "YAHALOM LA BAIT" : "יהלום לבית");
  const glint = sparkle ? (
    <svg
      viewBox="0 0 16 16"
      width="11"
      height="11"
      aria-hidden="true"
      className="brand-diamond-glint shrink-0"
    >
      <path
        d="M8 0.5C8.55 4.85 11.15 7.45 15.5 8C11.15 8.55 8.55 11.15 8 15.5C7.45 11.15 4.85 8.55 0.5 8C4.85 7.45 7.45 4.85 8 0.5Z"
        fill="currentColor"
      />
    </svg>
  ) : null;

  return (
    <span
      className={cn(
        "brand-wordmark",
        tone === "dark" && "brand-wordmark-dark",
        tone === "light" && "brand-wordmark-light",
        variant === "en" && "tracking-[0.22em]",
        className,
      )}
    >
      {sparklePosition === "start" && glint}
      <span className="brand-wordmark-text">
        {variant === "en" ? <bdi dir="ltr">{content}</bdi> : content}
      </span>
      {sparklePosition === "end" && glint}
    </span>
  );
}
