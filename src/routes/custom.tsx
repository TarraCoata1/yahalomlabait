import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  Upload,
  Sparkles,
  Check,
  Wrench,
  X,
  FileText,
  Loader2,
  AlertCircle,
  Compass,
  ArrowLeft,
} from "lucide-react";
import {
  CUSTOM_SURCHARGE_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  LEAD_TIME_TEXT,
  PRODUCT_SPECS,
  STANDOFF_OPTIONS,
  customUnitPrice,
  installationFee,
  sizesFor,
  type StandoffColor,
} from "@/data/pricing";
import {
  ORIENTATIONS,
  orientationLabel,
  productsQuery,
  type Orientation,
} from "@/lib/catalog";
import { trackAddToCart } from "@/lib/analytics";
import { useCart } from "@/lib/cart";
import { pageSeoQuery, buildSeoHead } from "@/lib/page-seo";
import { useSession } from "@/hooks/use-auth";
import {
  ACCEPT_ATTR,
  MAX_FILES,
  MAX_FILE_MB,
  evaluatePrintQuality,
  formatSize,
  isImage,
  readImageDimensions,
  toAttachments,
  uploadCustomFile,
  validateFile,
  type UploadItem,
} from "@/lib/custom-uploads";
import { SignUpCard } from "@/components/site/SignUpCard";
import { WallScalePreview } from "@/components/site/WallScalePreview";
import { SignatureButton } from "@/components/site/SignatureButton";
import { ProductCard } from "@/components/site/ProductCard";
import { toast } from "sonner";
import catCustom from "@/assets/cat-custom.jpg";

export const Route = createFileRoute("/custom")({
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData(pageSeoQuery("/custom")),
      context.queryClient.ensureQueryData(productsQuery),
    ]),
  head: ({ loaderData }) =>
    buildSeoHead({
      routePath: "/custom",
      seo: loaderData?.[0] ?? null,
    }),
  component: CustomPage,
});

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

const QUIZ_LIGHT = ["אור טבעי חזק", "תאורה חמה ורכה", "חלל מוצל / פנימי"] as const;
const QUIZ_STYLE = ["מודרני ומינימליסטי", "מופשט ודרמטי", "טבע ונופים", "קודש ויודאיקה"] as const;
const QUIZ_WALL = [
  { label: "קיר צר (עד 120 ס״מ)", orient: "square" as Orientation, recIdx: 2 },
  { label: "מעל ספה בינונית (180–220 ס״מ)", orient: "rectangle" as Orientation, recIdx: 8 },
  { label: "קיר סלון מרכזי (240+ ס״מ)", orient: "rectangle" as Orientation, recIdx: 11 },
] as const;
const QUIZ_PALETTE = ["שחור, לבן וזהב", "גווני אבן ובז׳", "כחול וירוק עמוק", "חם וצבעוני"] as const;

function CustomPage() {
  const { data: allProducts } = useSuspenseQuery(productsQuery);
  const { user, loading: sessionLoading } = useSession();

  const [mode, setMode] = useState<"upload" | "quiz">("upload");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [orientation, setOrientation] = useState<Orientation>("rectangle");
  const [sizeIdx, setSizeIdx] = useState(5);
  const [screwColor, setScrewColor] = useState<StandoffColor>("silver");
  const [withInstall, setWithInstall] = useState(false);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Space-Matching Quiz state ("הקשבה לחלל")
  const [quizLight, setQuizLight] = useState<string>("");
  const [quizStyle, setQuizStyle] = useState<string>("");
  const [quizWallIdx, setQuizWallIdx] = useState<number>(1);
  const [quizPalette, setQuizPalette] = useState<string>("");

  const add = useCart((s) => s.add);
  const sessionId = user?.id ?? "guest";

  const sizeList = sizesFor(orientation);
  const size = sizeList[Math.min(sizeIdx, sizeList.length - 1)] ?? sizeList[0];
  const unitBase = customUnitPrice(size); // size.price + CUSTOM_SURCHARGE_ILS (900)
  const installFee = useMemo(() => installationFee(size), [size]);
  const totalPrice = unitBase + (withInstall ? installFee : 0);
  const screw = STANDOFF_OPTIONS.find((s) => s.id === screwColor) ?? STANDOFF_OPTIONS[0];

  const doneUploads = uploads.filter((u) => u.status === "done");
  const hasPending = uploads.some((u) => u.status === "uploading" || u.status === "pending");
  const primaryItem = doneUploads.find((u) => u.previewUrl) ?? uploads.find((u) => u.previewUrl) ?? null;
  const primaryPreview = primaryItem?.previewUrl ?? null;
  const dpiFeedback = evaluatePrintQuality(primaryItem?.dimensions, size);

  // Endowed progress: starts at 25% on Step 1!
  const progressPct = step * 25;

  // Unsaved custom design guard
  useEffect(() => {
    if (uploads.length === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [uploads.length]);

  // Quiz-matched catalog recommendations
  const quizMatches = useMemo(() => {
    const publicItems = allProducts.filter((p) => !p.isHidden);
    const chosenWall = QUIZ_WALL[quizWallIdx] ?? QUIZ_WALL[1];
    let list = publicItems.filter((p) => p.orientation === chosenWall.orient);
    if (quizStyle) {
      const styleKey = quizStyle.split(" ")[0];
      const exact = list.filter((p) => p.style.includes(styleKey) || p.name.includes(styleKey));
      if (exact.length > 0) list = exact;
    }
    if (list.length === 0) list = publicItems;
    return list.slice(0, 3);
  }, [allProducts, quizStyle, quizWallIdx]);

  const handleFiles = async (files: FileList | File[]) => {
    const userId = user?.id;
    if (!userId) {
      toast.error("יש להתחבר לחשבון כדי להעלות קבצים");
      return;
    }
    const arr = Array.from(files);
    if (uploads.length + arr.length > MAX_FILES) {
      toast.error(`ניתן להעלות עד ${MAX_FILES} קבצים`);
      return;
    }
    for (const file of arr) {
      const err = validateFile(file);
      const id = randomId();
      const previewUrl = isImage(file) ? URL.createObjectURL(file) : null;
      const dimensions = previewUrl ? await readImageDimensions(previewUrl) : null;

      if (err) {
        setUploads((u) => [...u, { id, file, previewUrl, dimensions, progress: 0, status: "error", error: err }]);
        continue;
      }

      setUploads((u) => [...u, { id, file, previewUrl, dimensions, progress: 5, status: "uploading" }]);
      try {
        const path = await uploadCustomFile(userId, file, (pct) => {
          setUploads((u) => u.map((it) => (it.id === id ? { ...it, progress: pct } : it)));
        });
        setUploads((u) => u.map((it) => (it.id === id ? { ...it, status: "done", progress: 100, path } : it)));
        if (step === 1) setStep(2);
      } catch (e) {
        setUploads((u) =>
          u.map((it) => (it.id === id ? { ...it, status: "error", error: (e as Error).message } : it)),
        );
        toast.error(`העלאה נכשלה: ${file.name}`);
      }
    }
  };

  const removeUpload = (id: string) => {
    setUploads((u) => {
      const it = u.find((x) => x.id === id);
      if (it?.previewUrl) URL.revokeObjectURL(it.previewUrl);
      return u.filter((x) => x.id !== id);
    });
  };

  const canAdd = doneUploads.length > 0 && !hasPending;

  const addToCart = () => {
    if (!canAdd) return;
    add({
      productId: `custom-print-${sessionId}`,
      sku: "CUSTOM",
      name: "הדפסה בעיצוב אישי",
      image: primaryPreview ?? catCustom,
      orientation,
      sizeId: size.id,
      sizeLabel: size.label,
      basePrice: unitBase,
      screwColor,
      screwColorLabel: screw.label,
      withInstallation: withInstall,
      installationFee: withInstall ? installFee : 0,
      unitPrice: totalPrice,
      attachments: toAttachments(uploads),
    });
    trackAddToCart({
      sku: "CUSTOM",
      name: "הדפסה בעיצוב אישי",
      orientation,
      sizeId: size.id,
      unitPrice: totalPrice,
      withInstallation: withInstall,
    });
    toast.success("ההדפסה האישית נוספה לעגלה");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-8 md:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-medium tracking-[0.18em] text-copper-deep">הקשבה לחלל · עיצוב אישי</p>
        <h1 className="text-display-section mt-3 text-foreground">היצירה שלך, על זכוכית פרימיום</h1>
        <p className="mt-3 text-sm text-ink-secondary md:text-base">
          התחברו והעלו תמונה, או ענו על שאלון קצר להתאמה לחלל. הצוות שלנו בודק כל קובץ ושולח הוכחה דיגיטלית לפני ההדפסה.
        </p>

        {/* 25% Endowed Progress Bar */}
        <div className="mt-8">
          <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums-bidi">
            <span>שלב {step} מתוך 4</span>
            <span className="font-medium text-copper-deep">{progressPct}% הושלם</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPct}
            aria-label="התקדמות התאמת היצירה"
            className="mt-2 h-1.5 w-full overflow-hidden bg-hairline"
          >
            <div
              className="h-full bg-copper-deep transition-[width] duration-300 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Mode Toggle */}
        <div role="tablist" aria-label="בחירת מסלול" className="rounded-full mt-6 inline-flex border border-hairline bg-gallery-surface p-0.5">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "upload"}
            onClick={() => setMode("upload")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors ${
              mode === "upload" ? "bg-obsidian text-gallery-canvas dark:bg-copper-deep dark:text-obsidian" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            העלאת קובץ משלי
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "quiz"}
            onClick={() => setMode("quiz")}
            className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-medium transition-colors ${
              mode === "quiz" ? "bg-obsidian text-gallery-canvas dark:bg-copper-deep dark:text-obsidian" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            שאלון התאמה לחלל
          </button>
        </div>
      </header>

      {mode === "quiz" ? (
        <section className="mx-auto mt-12 max-w-4xl space-y-8 border-t border-hairline pt-10">
          <div className="grid gap-6 md:grid-cols-2">
            <fieldset className="rounded-2xl border border-hairline bg-gallery-elevated p-5">
              <legend className="px-2 text-xs font-medium text-copper-deep">1. תאורה בחלל</legend>
              <div className="mt-2 flex flex-col gap-2">
                {QUIZ_LIGHT.map((l) => (
                  <button
                    key={l}
                    type="button"
                    onClick={() => { setQuizLight(l); setStep((s) => (s < 2 ? 2 : s)); }}
                    aria-pressed={quizLight === l}
                    className={`rounded-full min-h-11 border px-4 text-start text-sm transition-colors ${
                      quizLight === l ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian" : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="rounded-2xl border border-hairline bg-gallery-elevated p-5">
              <legend className="px-2 text-xs font-medium text-copper-deep">2. סגנון עיצוב</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {QUIZ_STYLE.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => { setQuizStyle(s); setStep((prev) => (prev < 3 ? 3 : prev)); }}
                    aria-pressed={quizStyle === s}
                    className={`rounded-full min-h-11 border px-3 text-start text-xs transition-colors ${
                      quizStyle === s ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian" : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="rounded-2xl border border-hairline bg-gallery-elevated p-5">
              <legend className="px-2 text-xs font-medium text-copper-deep">3. רוחב הקיר / הרהיט</legend>
              <div className="mt-2 flex flex-col gap-2">
                {QUIZ_WALL.map((w, idx) => (
                  <button
                    key={w.label}
                    type="button"
                    onClick={() => {
                      setQuizWallIdx(idx);
                      setOrientation(w.orient);
                      setSizeIdx(w.recIdx);
                      setStep(4);
                    }}
                    aria-pressed={quizWallIdx === idx}
                    className={`rounded-full min-h-11 border px-4 text-start text-sm transition-colors ${
                      quizWallIdx === idx ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian" : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <fieldset className="rounded-2xl border border-hairline bg-gallery-elevated p-5">
              <legend className="px-2 text-xs font-medium text-copper-deep">4. פלטת צבעים</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {QUIZ_PALETTE.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setQuizPalette(p); setStep(4); }}
                    aria-pressed={quizPalette === p}
                    className={`rounded-full min-h-11 border px-3 text-start text-xs transition-colors ${
                      quizPalette === p ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian" : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </fieldset>
          </div>

          <div className="border-t border-hairline pt-8">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-copper-deep">המלצות הגלריה לחלל שלך</p>
                <h2 className="font-display text-2xl text-foreground">
                  יצירות מותאמות ({orientationLabel(QUIZ_WALL[quizWallIdx].orient)})
                </h2>
              </div>
              <Link to="/shop" className="link-underline text-xs text-muted-foreground hover:text-foreground">
                לכל הקטלוג <ArrowLeft className="inline h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
            <div className="grid gap-6 sm:grid-cols-3">
              {quizMatches.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      ) : (
        <div className="mt-12 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
          {/* STICKY Live Wall-Scale Preview */}
          <div className="lg:sticky lg:top-24 lg:self-start lg:pb-4">
            <WallScalePreview
              src={primaryPreview ?? catCustom}
              alt={primaryPreview ? "תצוגה מקדימה של היצירה שלך" : "דוגמה להדפסה על זכוכית מחוסמת"}
              size={size}
              displayMode={orientation === "square" ? "square" : "portrait"}
              defaultMode="wall"
              compact
              standoffColor={screwColor}
            />
            {dpiFeedback && (
              <p
                className={`rounded-xl mt-3 border px-3 py-2 text-xs tabular-nums-bidi ${
                  dpiFeedback.level === "warning"
                    ? "border-amber-500/40 bg-amber-500/10 text-foreground"
                    : "border-hairline bg-gallery-surface text-ink-secondary"
                }`}
              >
                {dpiFeedback.message}
              </p>
            )}
          </div>

          {/* 4-Step Configuration Form */}
          <div className="space-y-6">
            {/* Step 1: Upload (signed-in accounts only, so every file has an owner) */}
            <section onFocus={() => setStep(1)} className="rounded-2xl border border-hairline bg-gallery-elevated p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl text-foreground">1. העלאת קבצים</h2>
                <span className="tabular-nums-bidi text-xs text-muted-foreground">{uploads.length}/{MAX_FILES}</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                JPG / PNG / WEBP / HEIC / SVG / PDF / AI / EPS · עד <bdi dir="ltr">{MAX_FILE_MB}MB</bdi> לקובץ
              </p>
              {!user ? (
                sessionLoading ? (
                  <div className="mt-4 grid min-h-28 place-items-center" role="status" aria-label="טוען">
                    <Loader2 className="h-5 w-5 animate-spin text-copper-deep" aria-hidden="true" />
                  </div>
                ) : (
                  <div className="mt-4">
                    <SignUpCard
                      title="התחברות להעלאת קבצים"
                      description="כדי לשמור על הקבצים שלכם, העלאה אפשרית רק מחשבון מחובר. ההתחברות נמשכת כמה שניות."
                      redirectPath="/custom"
                    />
                  </div>
                )
              ) : (
                <>
                <input
                  ref={fileRef}
                  type="file"
                  accept={ACCEPT_ATTR}
                  multiple
                  hidden
                  onChange={(e) => e.target.files && handleFiles(e.target.files)}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
                  }}
                  className={`rounded-full mt-4 flex min-h-28 w-full flex-col items-center justify-center gap-2 border border-dashed px-4 py-6 text-sm transition-colors ${
                    dragOver ? "border-copper-deep bg-copper-tint" : "border-hairline bg-gallery-surface hover:border-copper-deep"
                  }`}
                >
                  <Upload className="h-5 w-5 text-copper-deep" aria-hidden="true" />
                  <span>{uploads.length ? "הוסף קבצים נוספים" : "בחר קבצים או גרור לכאן"}</span>
                </button>
                </>
              )}

              {uploads.length > 0 && (
                <ul className="mt-4 divide-y divide-hairline border-t border-hairline">
                  {uploads.map((u) => (
                    <li key={u.id} className="flex items-center gap-3 py-3">
                      <div className="rounded-xl grid h-12 w-12 shrink-0 place-items-center overflow-hidden border border-hairline bg-gallery-surface">
                        {u.previewUrl ? (
                          <img src={u.previewUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <FileText className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm text-foreground">{u.file.name}</div>
                        <div className="tabular-nums-bidi text-xs text-muted-foreground"><bdi dir="ltr">{formatSize(u.file.size)}</bdi></div>
                        {u.status === "uploading" && (
                          <div className="mt-1.5 h-1 w-full overflow-hidden bg-hairline">
                            <div className="h-full bg-copper-deep transition-all" style={{ width: `${u.progress}%` }} />
                          </div>
                        )}
                        {u.status === "error" && (
                          <div className="mt-1 flex items-center gap-1 text-xs text-destructive">
                            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{u.error}</span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        {u.status === "uploading" && <Loader2 className="h-4 w-4 animate-spin text-copper-deep" aria-hidden="true" />}
                        {u.status === "done" && <Check className="h-4 w-4 text-success" aria-hidden="true" />}
                        <button
                          type="button"
                          onClick={() => removeUpload(u.id)}
                          aria-label={`הסר ${u.file.name}`}
                          className="grid h-9 w-9 place-items-center text-muted-foreground hover:text-destructive"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Step 2: Format & Size */}
            <section onFocus={() => setStep(2)} className="rounded-2xl border border-hairline bg-gallery-elevated p-6">
              <h2 className="font-display text-xl text-foreground">2. בחירת פורמט ומידה</h2>
              <fieldset className="mt-4">
                <legend className="text-xs text-muted-foreground">פורמט היצירה</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {ORIENTATIONS.map((o) => (
                    <label
                      key={o.id}
                      className={`rounded-full flex min-h-11 cursor-pointer items-center gap-2 border px-3 text-sm transition-colors ${
                        orientation === o.id ? "border-obsidian bg-gallery-surface font-medium dark:border-copper-deep" : "border-hairline hover:border-copper-deep"
                      }`}
                    >
                      <input
                        type="radio"
                        name="custom-orientation"
                        value={o.id}
                        checked={orientation === o.id}
                        onChange={() => { setOrientation(o.id); setSizeIdx(0); setStep(2); }}
                        className="h-4 w-4 accent-copper-deep"
                      />
                      <span aria-hidden="true" className="block w-4 border border-current opacity-70" style={{ aspectRatio: o.ratio }} />
                      <span>{o.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {sizeList.map((s, i) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => { setSizeIdx(i); setStep(3); }}
                    aria-pressed={size.id === s.id}
                    className={`rounded-full min-h-14 border px-2.5 py-2 text-center transition-colors active:scale-[0.97] ${
                      size.id === s.id
                        ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
                        : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    <div className="tabular-nums-bidi text-xs font-medium"><bdi dir="ltr">{s.w}×{s.h}</bdi> ס״מ</div>
                    <div className={`tabular-nums-bidi text-[11px] ${size.id === s.id ? "opacity-85" : "text-muted-foreground"}`}>
                      <bdi dir="ltr">₪{customUnitPrice(s).toLocaleString("he-IL")}</bdi>
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Step 3: Standoff Hardware & Installation */}
            <section onFocus={() => setStep(3)} className="rounded-2xl border border-hairline bg-gallery-elevated p-6 space-y-5">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-xl text-foreground">3. ברגי סטנד־אוף והתקנה</h2>
                  <span className="text-xs text-muted-foreground">{screw.label}</span>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  {STANDOFF_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setScrewColor(opt.id); setStep(3); }}
                      aria-label={`ברגי סטנד־אוף בגימור ${opt.label}`}
                      aria-pressed={screwColor === opt.id}
                      className={`rounded-full inline-flex min-h-11 items-center gap-2 border py-1.5 ps-2 pe-4 text-sm transition-colors ${
                        screwColor === opt.id ? "border-obsidian bg-gallery-surface font-medium dark:border-copper-deep" : "border-hairline hover:border-copper-deep"
                      }`}
                    >
                      <span aria-hidden="true" className="h-5 w-5 rounded-full ring-1 ring-black/15" style={{ background: opt.swatch }} />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">{PRODUCT_SPECS.mountingDetail}</p>
              </div>

              <label
                className={`rounded-2xl flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  withInstall ? "border-copper-deep bg-copper-tint/60" : "border-hairline hover:border-copper-deep"
                }`}
              >
                <input
                  type="checkbox"
                  checked={withInstall}
                  onChange={(e) => { setWithInstall(e.target.checked); setStep(4); }}
                  className="mt-1 h-4 w-4 accent-copper-deep"
                />
                <div className="flex-1 text-xs leading-relaxed text-muted-foreground">
                  <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                    <Wrench className="h-4 w-4 text-copper-deep" aria-hidden="true" />
                    הוסף התקנה מקצועית בבית
                  </div>
                  <p className="mt-1 tabular-nums-bidi">
                    עד <bdi dir="ltr">70×100 ס״מ</bdi>: <bdi dir="ltr">₪{INSTALLATION_STANDARD_ILS}</bdi> · מעל <bdi dir="ltr">70×100 ס״מ</bdi>: <bdi dir="ltr">₪{INSTALLATION_LARGE_ILS}</bdi> (כולל מע״מ).
                  </p>
                </div>
                <div className="tabular-nums-bidi text-sm font-semibold text-copper-deep"><bdi dir="ltr">+₪{installFee}</bdi></div>
              </label>
            </section>

            {/* Step 4: Transparent Pricing Breakdown & Order */}
            <section onFocus={() => setStep(4)} className="rounded-2xl border border-hairline bg-gallery-elevated p-6">
              <h2 className="font-display text-xl text-foreground">4. פירוט מחיר והוספה לעגלה</h2>
              <dl className="mt-4 space-y-2 border-b border-hairline pb-4 text-sm tabular-nums-bidi">
                <div className="flex justify-between text-muted-foreground">
                  <dt>הדפסה על זכוכית (<bdi dir="ltr">{size.w}×{size.h} ס״מ</bdi>)</dt>
                  <dd className="text-foreground"><bdi dir="ltr">₪{size.price.toLocaleString("he-IL")}</bdi></dd>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <dt>הכנה מקצועית, איזון צבע והוכחה דיגיטלית (Proof)</dt>
                  <dd className="text-foreground"><bdi dir="ltr">₪{CUSTOM_SURCHARGE_ILS.toLocaleString("he-IL")}</bdi></dd>
                </div>
                {withInstall && (
                  <div className="flex justify-between text-muted-foreground">
                    <dt>התקנה מקצועית בבית</dt>
                    <dd className="text-foreground"><bdi dir="ltr">₪{installFee.toLocaleString("he-IL")}</bdi></dd>
                  </div>
                )}
              </dl>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-muted-foreground">סה״כ (כולל מע״מ 18% · אספקה {LEAD_TIME_TEXT})</div>
                  <div className="tabular-nums-bidi text-2xl font-medium text-foreground">
                    <bdi dir="ltr">₪{totalPrice.toLocaleString("he-IL")}</bdi>
                  </div>
                </div>
                <SignatureButton
                  disabled={!canAdd}
                  onClick={addToCart}
                  variant="primary"
                >
                  {hasPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
                  {hasPending ? "מעלה קבצים…" : "הוסף יצירה אישית לעגלה"}
                </SignatureButton>
              </div>
              {!canAdd && !hasPending && (
                <p className="mt-3 text-xs text-muted-foreground">העלו לפחות קובץ אחד כדי להמשיך לעגלה.</p>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
