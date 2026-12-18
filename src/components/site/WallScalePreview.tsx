import { useEffect, useRef, useState } from "react";
import { Eye, Frame } from "lucide-react";
import { cn } from "@/lib/utils";
import { artworkTransitionName, type DisplayMode } from "@/lib/catalog";
import type { Size } from "@/data/pricing";
import { gsap, isFineDesktopPointer, prefersReducedMotion } from "@/lib/gsap";

type WallToneId = "plaster" | "concrete" | "charcoal";

const WALL_TONES: { id: WallToneId; label: string; wallBg: string; baseboard: string; sofaBody: string; sofaShadow: string; textClass: string }[] = [
  {
    id: "plaster",
    label: "טיח שמנת",
    wallBg: "linear-gradient(180deg, oklch(0.955 0.009 78) 0%, oklch(0.925 0.012 76) 100%)",
    baseboard: "oklch(0.86 0.01 75)",
    sofaBody: "oklch(0.82 0.018 75)",
    sofaShadow: "oklch(0.68 0.02 70 / 0.35)",
    textClass: "text-ink-primary",
  },
  {
    id: "concrete",
    label: "אפור בטון",
    wallBg: "linear-gradient(180deg, oklch(0.84 0.006 75) 0%, oklch(0.78 0.008 75) 100%)",
    baseboard: "oklch(0.70 0.008 75)",
    sofaBody: "oklch(0.92 0.008 78)",
    sofaShadow: "oklch(0.32 0.01 60 / 0.25)",
    textClass: "text-ink-primary",
  },
  {
    id: "charcoal",
    label: "פחם כהה",
    wallBg: "linear-gradient(180deg, oklch(0.28 0.01 60) 0%, oklch(0.21 0.01 60) 100%)",
    baseboard: "oklch(0.16 0.008 60)",
    sofaBody: "oklch(0.74 0.022 72)",
    sofaShadow: "oklch(0.08 0.005 60 / 0.5)",
    textClass: "text-gallery-canvas",
  },
];

const SOFA_WIDTH_CM = 240;
const SOFA_STAGE_PCT = 68; // 240cm sofa spans 68% of the room preview stage

export function WallScalePreview({
  src,
  alt,
  slug,
  size,
  displayMode,
  defaultMode = "studio",
  compact = false,
  standoffColor = "silver",
}: {
  src: string;
  alt: string;
  slug?: string;
  size: Pick<Size, "w" | "h" | "label">;
  displayMode: DisplayMode;
  defaultMode?: "studio" | "wall";
  compact?: boolean;
  standoffColor?: "silver" | "gold" | "black";
}) {
  const [view, setView] = useState<"studio" | "wall">(defaultMode);
  const [wallTone, setWallTone] = useState<WallToneId>("plaster");
  const stageRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const wallArtRef = useRef<HTMLDivElement>(null);
  const sheenQuickRef = useRef<{
    x: gsap.QuickToFunc;
    y: gsap.QuickToFunc;
    opacity: gsap.QuickToFunc;
  } | null>(null);

  const tone = WALL_TONES.find((t) => t.id === wallTone) ?? WALL_TONES[0];

  // Orient width/height according to artwork display mode so landscape spans horizontally.
  const isLandscape = displayMode === "landscape";
  const artW = isLandscape ? Math.max(size.w, size.h) : Math.min(size.w, size.h);
  const artH = isLandscape ? Math.min(size.w, size.h) : Math.max(size.w, size.h);
  const effectiveW = displayMode === "square" ? size.w : artW;
  const effectiveH = displayMode === "square" ? size.h : artH;

  // True cm-to-sofa percentage scaling
  const widthPct = Math.min(82, (effectiveW / SOFA_WIDTH_CM) * SOFA_STAGE_PCT);
  const sofaRatio = Math.round((effectiveW / SOFA_WIDTH_CM) * 100);
  const isIdealRange = sofaRatio >= 50 && sofaRatio <= 80;

  const pinColor =
    standoffColor === "gold"
      ? "#c8a15a"
      : standoffColor === "black"
        ? "#1f1e1c"
        : "#d0d0d2";

  // GSAP quickTo physics for Studio glass specular sheen (fine desktop pointers only)
  useEffect(() => {
    const sheenEl = sheenRef.current;
    if (view !== "studio" || !sheenEl || prefersReducedMotion() || !isFineDesktopPointer()) {
      sheenQuickRef.current = null;
      return;
    }

    const ctx = gsap.context(() => {
      sheenQuickRef.current = {
        x: gsap.quickTo(sheenEl, "xPercent", { duration: 0.45, ease: "power3.out" }),
        y: gsap.quickTo(sheenEl, "yPercent", { duration: 0.45, ease: "power3.out" }),
        opacity: gsap.quickTo(sheenEl, "opacity", { duration: 0.35, ease: "power2.out" }),
      };
    }, stageRef);

    return () => {
      sheenQuickRef.current = null;
      ctx.revert();
    };
  }, [view]);

  // Smooth GSAP scale settle when switching artwork dimensions in wall preview
  useEffect(() => {
    const el = wallArtRef.current;
    if (view !== "wall" || !el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { scale: 0.94 },
        { scale: 1, duration: 0.38, ease: "power3.out", clearProps: "transform" },
      );
    }, el);

    return () => ctx.revert();
  }, [view, effectiveW, effectiveH]);

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (view !== "studio" || e.pointerType !== "mouse" || !sheenQuickRef.current) return;
    if (prefersReducedMotion() || !isFineDesktopPointer()) return;
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width - 0.5) * 18;
    const yPct = ((e.clientY - rect.top) / rect.height - 0.5) * 10;
    sheenQuickRef.current.x(xPct);
    sheenQuickRef.current.y(yPct);
    sheenQuickRef.current.opacity(0.36);
  };

  const resetSheen = () => {
    if (!sheenQuickRef.current) return;
    sheenQuickRef.current.x(0);
    sheenQuickRef.current.y(0);
    sheenQuickRef.current.opacity(0.22);
  };

  return (
    <div className="space-y-3">
      {/* Mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="מצב תצוגת יצירה" className="rounded-full inline-flex border border-hairline bg-gallery-surface p-0.5">
          <button
            type="button"
            role="tab"
            aria-selected={view === "studio"}
            onClick={() => setView("studio")}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-[color,background-color,scale] duration-200 ease-out active:scale-[0.97] sm:min-h-9",
              view === "studio"
                ? "bg-obsidian text-gallery-canvas dark:bg-copper-deep dark:text-obsidian"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Frame className="h-3.5 w-3.5" aria-hidden="true" />
            תצוגת סטודיו
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "wall"}
            onClick={() => setView("wall")}
            className={cn(
              "inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-[color,background-color,scale] duration-200 ease-out active:scale-[0.97] sm:min-h-9",
              view === "wall"
                ? "bg-obsidian text-gallery-canvas dark:bg-copper-deep dark:text-obsidian"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            תצוגה על קיר (<bdi dir="ltr">{effectiveW}×{effectiveH}</bdi>)
          </button>
        </div>

        {view === "wall" && (
          <div className="flex items-center" role="group" aria-label="גוון קיר">
            {WALL_TONES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setWallTone(t.id)}
                aria-label={`גוון קיר: ${t.label}`}
                aria-pressed={wallTone === t.id}
                title={t.label}
                className="group/swatch grid h-11 w-11 place-items-center rounded-full transition-transform active:scale-[0.97]"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "h-7 w-7 rounded-full border",
                    wallTone === t.id ? "border-copper-deep ring-2 ring-copper-deep/35" : "border-hairline group-hover/swatch:border-copper-deep",
                  )}
                  style={{ background: t.wallBg }}
                />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stage */}
      {view === "studio" ? (
        <div
          ref={stageRef}
          onPointerMove={onPointerMove}
          onPointerLeave={resetSheen}
          className={cn(
            "glass-specular-stage relative grid place-items-center border border-hairline bg-gallery-surface",
            compact ? "aspect-[4/3] p-6" : "aspect-[4/5] p-8 sm:p-12",
          )}
        >
          <div
            className="relative max-h-full max-w-full"
            style={{
              aspectRatio: `${effectiveW} / ${effectiveH}`,
              boxShadow: "var(--shadow-artwork)",
            }}
          >
            <img
              src={src}
              alt={alt}
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              style={
                slug
                  ? ({ viewTransitionName: artworkTransitionName(slug) } as React.CSSProperties)
                  : undefined
              }
              className="block h-full w-full bg-gallery-elevated object-cover"
            />
            {/* Subtle corner stainless-steel standoff bolts */}
            {(["top-2 start-2", "top-2 end-2", "bottom-2 start-2", "bottom-2 end-2"] as const).map((pos) => (
              <span
                key={pos}
                aria-hidden="true"
                className={`absolute ${pos} h-2 w-2 rounded-full ring-1 ring-black/25`}
                style={{ backgroundColor: pinColor }}
              />
            ))}
            <div ref={sheenRef} aria-hidden="true" className="glass-specular-overlay" />
          </div>
          <span className="rounded-full absolute bottom-3 start-3 border border-hairline bg-gallery-elevated/95 px-2.5 py-1 text-[11px] text-muted-foreground tabular-nums-bidi">
            זכוכית 6 מ״מ · <bdi dir="ltr">{effectiveW}×{effectiveH}</bdi> ס״מ
          </span>
        </div>
      ) : (
        <div
          className={cn(
            "relative overflow-hidden border border-hairline select-none",
            compact ? "aspect-[4/3]" : "aspect-[4/3] sm:aspect-[5/4]",
          )}
          style={{ background: tone.wallBg }}
          aria-label={`הדמיית קנה מידה של יצירה במידה ${effectiveW} על ${effectiveH} ס״מ מעל ספה באורך 240 ס״מ`}
        >
          {/* Ambient daylight window falloff */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse 80% 70% at 80% 10%, oklch(0.99 0.01 80 / 0.28) 0%, transparent 65%)",
            }}
          />

          {/* Artwork hung at true ratio above 240cm sofa */}
          <div className="absolute inset-x-0 bottom-[38%] flex justify-center px-4 sm:bottom-[33%]">
            <div
              ref={wallArtRef}
              className="relative transition-[width,aspect-ratio] duration-200 ease-out"
              style={{
                width: `${widthPct}%`,
                minWidth: "28px",
                minHeight: "28px",
                maxWidth: "82%",
                maxHeight: "52vh",
                aspectRatio: `${effectiveW} / ${effectiveH}`,
                boxShadow: "0 18px 34px -10px rgba(0,0,0,0.34), 0 3px 8px rgba(0,0,0,0.14)",
              }}
            >
              <img
                src={src}
                alt={alt}
                draggable={false}
                className="block h-full w-full bg-gallery-elevated object-cover"
              />
              <div aria-hidden="true" className="glass-specular-overlay opacity-15" />
            </div>
          </div>

          {/* Minimalist architectural sofa (240 cm reference) — direction-agnostic centering */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-[6%] mx-auto flex flex-col items-center"
            style={{ width: `${SOFA_STAGE_PCT}%` }}
          >
            {/* Backrest */}
            <div
              className="h-9 w-[96%] rounded-t-md sm:h-11"
              style={{
                background: tone.sofaBody,
                boxShadow: `inset 0 2px 0 rgba(255,255,255,0.22), 0 10px 24px ${tone.sofaShadow}`,
              }}
            />
            {/* Seat cushions */}
            <div className="flex h-6 w-full gap-0.5 sm:h-7">
              <div className="flex-1 rounded-sm" style={{ background: tone.sofaBody, filter: "brightness(0.96)" }} />
              <div className="flex-1 rounded-sm" style={{ background: tone.sofaBody, filter: "brightness(0.98)" }} />
              <div className="flex-1 rounded-sm" style={{ background: tone.sofaBody, filter: "brightness(0.95)" }} />
            </div>
            {/* Wooden legs */}
            <div className="flex w-[92%] justify-between px-1">
              <span className="h-2.5 w-1.5 bg-stone-800/70" />
              <span className="h-2.5 w-1.5 bg-stone-800/70" />
            </div>
            {/* Reference rule */}
            <div className={`mt-1 flex w-full items-center gap-2 text-[10px] opacity-80 ${tone.textClass}`}>
              <span className="h-px flex-1 bg-current opacity-40" />
              <span className="tabular-nums-bidi shrink-0"><bdi>240 ס״מ</bdi> · ספה תלת־מושבית</span>
              <span className="h-px flex-1 bg-current opacity-40" />
            </div>
          </div>

          {/* Floor / baseboard */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[6%]"
            style={{ background: tone.baseboard }}
          />

          {/* Readout pill */}
          <div className="rounded-full absolute top-3 start-3 border border-hairline bg-gallery-elevated/95 px-2.5 py-1 text-[11px] text-foreground tabular-nums-bidi">
            <bdi dir="ltr">{effectiveW}×{effectiveH}</bdi> ס״מ · <bdi dir="ltr">{sofaRatio}%</bdi> מרוחב הספה
          </div>
        </div>
      )}

      {view === "wall" && (
        <p className="text-xs text-muted-foreground tabular-nums-bidi">
          {isIdealRange
            ? `פרופורציה מאוזנת: היצירה מכסה כ־${sofaRatio}% מרוחב ספה סטנדרטית (240 ס״מ). הכלל המומלץ למעצבים: 55%–75%.`
            : sofaRatio < 50
              ? `המידה הנבחרת (${effectiveW}×${effectiveH} ס״מ) אינטימית יחסית לספה רחבה — מתאימה יותר לפינת קריאה, קונסולה או כזוג יצירות.`
              : `נוכחות מרכזית ודומיננטית (${sofaRatio}% מרוחב ספה של 240 ס״מ) — אידיאלית לקיר סלון מרווח.`}
        </p>
      )}
    </div>
  );
}
