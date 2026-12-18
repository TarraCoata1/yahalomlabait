import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  categoriesQuery,
  DISPLAY_MODES,
  ORIENTATIONS,
  displayModesFor,
  normalizeStyleTag,
  type DisplayMode,
  type Orientation,
  type Product,
} from "@/lib/catalog";
import {
  CONTROLLED_STYLE_TAGS,
  recordSlugRedirect,
  safeSlug,
} from "@/lib/admin-guardrails";
import { useSession } from "@/hooks/use-auth";
import { toast } from "sonner";
import { X, AlertTriangle } from "lucide-react";

/**
 * Create + edit dialog with Track E zero-breakage guardrails:
 * - Controlled style taxonomy dropdown (prevents duplicate tags like `טבע`/`טבעי`)
 * - Safe slug generator that records a 301 redirect in `url_redirects` when slug changes
 * - Strict validation + unsaved-changes guard + immediate TanStack Query invalidation
 */
export function EditProductDialog({ product, onClose }: { product: Product | null; onClose: () => void }) {
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { user } = useSession();
  const qc = useQueryClient();
  const isNew = product === null;

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [categoryId, setCategoryId] = useState<string>(product?.categoryId ?? "");
  const [style, setStyle] = useState(normalizeStyleTag(product?.style ?? ""));
  const [sku, setSku] = useState(product?.sku ?? "");
  const [bestSeller, setBestSeller] = useState(product?.bestSeller ?? false);
  const [orientation, setOrientation] = useState<Orientation | "">(product?.orientation ?? "");
  const [displayMode, setDisplayMode] = useState<DisplayMode>(product?.displayMode ?? "portrait");
  const [stockQty, setStockQty] = useState<string>(String(product?.stockQuantity ?? 0));
  const [lowStock, setLowStock] = useState<string>(String(product?.lowStockThreshold ?? 2));
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmClose, setConfirmClose] = useState(false);

  const allowedModes = orientation ? displayModesFor(orientation) : [];
  const effectiveMode: DisplayMode =
    orientation === "square" ? "square" : allowedModes.includes(displayMode) ? displayMode : "portrait";

  const pickOrientation = (o: Orientation) => {
    setOrientation(o);
    setDisplayMode(o === "square" ? "square" : displayMode === "square" ? "portrait" : displayMode);
  };

  const initial = useMemo(
    () =>
      JSON.stringify({
        name: product?.name ?? "",
        slug: product?.slug ?? "",
        description: product?.description ?? "",
        categoryId: product?.categoryId ?? "",
        style: normalizeStyleTag(product?.style ?? ""),
        sku: product?.sku ?? "",
        bestSeller: product?.bestSeller ?? false,
        orientation: product?.orientation ?? "",
        displayMode: product?.displayMode ?? "portrait",
        stockQty: String(product?.stockQuantity ?? 0),
        lowStock: String(product?.lowStockThreshold ?? 2),
      }),
    [product],
  );
  const current = JSON.stringify({
    name, slug, description, categoryId, style, sku, bestSeller, orientation, displayMode, stockQty, lowStock,
  });
  const dirty = current !== initial;

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, []);

  const requestClose = () => {
    if (dirty) return setConfirmClose(true);
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") requestClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const validate = () => {
    const next: Record<string, string> = {};
    if (!name.trim()) next.name = "יש להזין שם מוצר";
    const cleanSlug = safeSlug(slug);
    if (!cleanSlug) next.slug = "יש להזין כתובת (slug) תקינה באנגלית";
    if (!orientation) next.orientation = "יש לבחור פורמט יצירה (מרובע או מלבני)";
    const qty = Number(stockQty);
    if (!Number.isInteger(qty) || qty < 0) next.stockQty = "כמות מלאי חייבת להיות מספר שלם מ־0 ומעלה";
    const low = Number(lowStock);
    if (!Number.isInteger(low) || low < 0) next.lowStock = "רף מלאי נמוך חייב להיות מספר שלם מ־0 ומעלה";
    setErrors(next);
    return { ok: Object.keys(next).length === 0, cleanSlug, qty, low };
  };

  const save = async (): Promise<boolean> => {
    const { ok, cleanSlug, qty, low } = validate();
    if (!ok) {
      toast.error("יש שדות שדורשים תיקון");
      return false;
    }
    setSaving(true);
    const oldSlug = product?.slug ?? "";
    const slugChanged = !isNew && oldSlug && cleanSlug !== oldSlug;

    const payload = {
      name: name.trim(),
      slug: cleanSlug,
      description: description.trim(),
      category_id: categoryId || null,
      style: normalizeStyleTag(style),
      sku: sku.trim() || null,
      best_seller: bestSeller,
      orientation: orientation as Orientation,
      display_mode: effectiveMode,
      stock_quantity: qty,
      low_stock_threshold: low,
    };

    const { error } = isNew
      ? await supabase.from("products").insert(payload)
      : await supabase.from("products").update(payload).eq("id", product.id);

    setSaving(false);
    if (error) {
      toast.error("שגיאה בשמירה: " + error.message);
      return false;
    }

    if (slugChanged) {
      const redirected = await recordSlugRedirect(oldSlug, cleanSlug, user?.email ?? "");
      if (redirected) {
        toast.info(`נוצרה הפניית 301 אוטומטית מ־/product/${oldSlug} ל־/product/${cleanSlug}`);
      }
    }

    toast.success(isNew ? "המוצר נוצר בהצלחה" : "השינויים נשמרו בהצלחה");
    qc.invalidateQueries({ queryKey: ["products"] });
    if (oldSlug) qc.invalidateQueries({ queryKey: ["product", oldSlug] });
    qc.invalidateQueries({ queryKey: ["product", cleanSlug] });
    return true;
  };

  const saveAndClose = async () => {
    if (await save()) onClose();
  };

  const err = (k: string) =>
    errors[k] ? <span className="mt-1 block text-[11px] text-destructive">{errors[k]}</span> : null;
  const fieldCls = (k: string) =>
    `mt-1 h-10 w-full border bg-gallery-canvas px-3 text-sm outline-none ${
      errors[k] ? "border-destructive" : "border-hairline focus:border-copper-deep"
    }`;

  return (
    <div onClick={requestClose} className="fixed inset-0 z-[60] grid place-items-center bg-obsidian/55 p-4 backdrop-blur-[2px]">
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={isNew ? "מוצר חדש" : "עריכת מוצר"}
        className="relative flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden border border-hairline bg-gallery-elevated shadow-2xl"
        dir="rtl"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline px-6 py-4">
          <h2 className="font-display text-2xl text-foreground">{isNew ? "מוצר חדש" : "עריכת מוצר"}</h2>
          <button
            type="button"
            onClick={requestClose}
            aria-label="סגור"
            className="grid h-9 w-9 shrink-0 place-items-center border border-hairline text-foreground hover:border-copper-deep"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="visible-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-4">
          <div className="space-y-3.5 text-sm">
            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">שם המוצר *</span>
              <input value={name} onChange={(e) => setName(e.target.value)} className={fieldCls("name")} />
              {err("name")}
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">כתובת SEO באנגלית (slug) *</span>
              <input
                value={slug}
                onChange={(e) => setSlug(safeSlug(e.target.value))}
                dir="ltr"
                placeholder="golden-leaves-glass-art"
                className={fieldCls("slug")}
              />
              {!isNew && product?.slug && slug !== product.slug && (
                <span className="mt-1 flex items-center gap-1 text-[11px] text-copper-deep">
                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                  שינוי slug ירשום הפניית 301 אוטומטית מהכתובת הישנה.
                </span>
              )}
              {err("slug")}
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">סגנון (רשימה מבוקרת למניעת כפילויות)</span>
              <select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                className="mt-1 h-10 w-full border border-hairline bg-gallery-canvas px-3 text-sm outline-none focus:border-copper-deep"
              >
                <option value="">— בחר סגנון —</option>
                {CONTROLLED_STYLE_TAGS.map((tag) => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">מק״ט (SKU)</span>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                dir="ltr"
                placeholder="YLB-MOD-001"
                className="mt-1 h-10 w-full border border-hairline bg-gallery-canvas px-3 text-sm outline-none focus:border-copper-deep"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">קטגוריה</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 h-10 w-full border border-hairline bg-gallery-canvas px-3 text-sm outline-none focus:border-copper-deep"
              >
                <option value="">— ללא קטגוריה —</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}{!c.is_active ? " (מוסתר)" : ""}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-ink-secondary">תיאור</span>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="mt-1 w-full resize-none border border-hairline bg-gallery-canvas p-3 text-sm outline-none focus:border-copper-deep"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-xs font-medium text-ink-secondary">כמות במלאי</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={stockQty}
                  onChange={(e) => setStockQty(e.target.value)}
                  className={fieldCls("stockQty")}
                />
                {err("stockQty")}
              </label>
              <label className="block">
                <span className="text-xs font-medium text-ink-secondary">רף מלאי נמוך</span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={lowStock}
                  onChange={(e) => setLowStock(e.target.value)}
                  className={fieldCls("lowStock")}
                />
                {err("lowStock")}
              </label>
            </div>

            <fieldset>
              <legend className="text-xs font-medium text-ink-secondary">פורמט היצירה *</legend>
              <div className="mt-1 grid grid-cols-2 gap-2">
                {ORIENTATIONS.map((o) => (
                  <label
                    key={o.id}
                    className={`flex min-h-11 cursor-pointer items-center gap-2 border px-3 text-sm transition-colors ${
                      orientation === o.id ? "border-obsidian bg-gallery-surface font-medium dark:border-copper-deep" : "border-hairline hover:border-copper-deep"
                    }`}
                  >
                    <input
                      type="radio"
                      name="orientation"
                      value={o.id}
                      checked={orientation === o.id}
                      onChange={() => pickOrientation(o.id)}
                      required
                      className="h-4 w-4 accent-copper-deep"
                    />
                    <span aria-hidden="true" className="block w-5 border border-current opacity-70" style={{ aspectRatio: o.ratio }} />
                    <span>{o.label}</span>
                  </label>
                ))}
              </div>
              {err("orientation")}
            </fieldset>

            {orientation === "rectangle" && (
              <div>
                <span className="text-xs font-medium text-ink-secondary">יחס תצוגה</span>
                <div className="mt-1 grid grid-cols-2 gap-2">
                  {DISPLAY_MODES.filter((m) => allowedModes.includes(m.id)).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setDisplayMode(m.id)}
                      aria-pressed={effectiveMode === m.id}
                      className={`border px-2 py-2 text-xs transition-colors ${
                        effectiveMode === m.id ? "border-obsidian bg-gallery-surface font-medium dark:border-copper-deep" : "border-hairline hover:border-copper-deep"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 pt-1">
              <input
                type="checkbox"
                checked={bestSeller}
                onChange={(e) => setBestSeller(e.target.checked)}
                className="h-4 w-4 accent-copper-deep"
              />
              <span>הצג כנבחר הגלריה / רב מכר</span>
            </label>
          </div>
        </div>

        <div className="shrink-0 border-t border-hairline bg-gallery-surface px-6 py-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveAndClose}
              disabled={saving}
              className="signature-btn signature-btn-primary flex-1 disabled:opacity-50"
            >
              {saving ? "שומר…" : isNew ? "יצירת מוצר" : "שמירת שינויים"}
            </button>
            <button type="button" onClick={requestClose} className="signature-btn signature-btn-secondary">
              ביטול
            </button>
          </div>
          {dirty && <p className="mt-2 text-[11px] text-copper-deep">יש שינויים שלא נשמרו.</p>}
        </div>

        {confirmClose && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-obsidian/55 p-4 backdrop-blur-[2px]">
            <div className="w-full max-w-sm border border-hairline bg-gallery-elevated p-6 text-center">
              <h3 className="font-display text-xl text-foreground">יש שינויים שלא נשמרו</h3>
              <p className="mt-2 text-sm text-muted-foreground">מה לעשות עם השינויים?</p>
              <div className="mt-5 space-y-2">
                <button type="button" onClick={() => { setConfirmClose(false); void saveAndClose(); }} disabled={saving} className="signature-btn signature-btn-primary w-full">
                  שמור וצא
                </button>
                <button type="button" onClick={onClose} className="w-full min-h-11 border border-destructive/50 text-sm text-destructive hover:bg-destructive/10">
                  צא בלי לשמור
                </button>
                <button type="button" onClick={() => setConfirmClose(false)} className="signature-btn signature-btn-secondary w-full">
                  המשך לערוך
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
