import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LogOut,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  EyeOff,
  Eye,
  Search,
  Upload,
  ImageIcon,
  X,
  FileDown,
  AlertTriangle,
  CheckCircle2,
  RotateCcw,
  MessageCircle,
  LayoutDashboard,
  Package,
  Store,
  ShoppingCart,
  Settings,
  Globe,
} from "lucide-react";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useIsAdmin, signOut } from "@/hooks/use-auth";
import {
  categoriesQuery,
  productsQuery,
  isPublicCategory,
  orientationLabel,
  normalizeOrientation,
  stockStatus,
  STOCK_STATUS_LABEL,
  type Orientation,
  type Category,
  type Product,
} from "@/lib/catalog";
import { EditProductDialog } from "@/components/admin/EditProductDialog";
import { LegalPanel } from "@/components/admin/LegalPanel";
import { toast } from "sonner";
import {
  siteSettingsQuery,
  saveSiteSettings,
  uploadSocialImage,
  DEFAULT_SITE_SETTINGS,
  type SiteSettings,
  type PaymentMethodConfig,
  type HeroConfig,
} from "@/lib/site-settings";
import { allPageSeoQuery, savePageSeo, createPageSeo, deletePageSeo, type PageSeo } from "@/lib/page-seo";
import {
  adminOrdersQuery,
  ORDER_STATUSES,
  PAYMENT_STATUSES,
  ORDER_STATUS_LABEL,
  PAYMENT_STATUS_LABEL,
  PAYMENT_METHOD_LABEL,
  type OrderRow,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/orders";
import {
  categorySchema,
  fetchAdminSnapshots,
  fetchCancellationRequests,
  isLegacySlug,
  pricingSettingsSchema,
  safeSlug,
  saveAdminSnapshot,
  whatsappCustomerHref,
  type AdminSnapshotRow,
  type CancellationRequestRow,
} from "@/lib/admin-guardrails";

export const Route = createFileRoute("/admin-portal")({
  head: () => ({
    meta: [
      { title: "פאנל ניהול | יהלום לבית" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPortal,
});

type AdminTab = "overview" | "products" | "storefront" | "orders" | "settings" | "seo_legal";

const TABS: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }[] = [
  { id: "overview", label: "לוח בקרה", icon: LayoutDashboard },
  { id: "products", label: "מוצרים", icon: Package },
  { id: "storefront", label: "דף הבית וקטגוריות", icon: Store },
  { id: "orders", label: "הזמנות וביטולים", icon: ShoppingCart },
  { id: "settings", label: "מחירים והגדרות", icon: Settings },
  { id: "seo_legal", label: "SEO / AEO ומשפטי", icon: Globe },
];

function AdminPortal() {
  const { user, loading } = useSession();
  const { data: isAdmin, isLoading: roleLoading } = useIsAdmin(user);

  if (loading || (user && roleLoading)) {
    return (
      <div className="grid min-h-[60vh] place-items-center">
        <div className="text-sm text-muted-foreground">טוען פאנל ניהול…</div>
      </div>
    );
  }

  if (!user) return <LoginScreen />;
  if (!isAdmin) return <NoAccessScreen email={user.email ?? ""} />;
  return <Dashboard />;
}

function LoginScreen() {
  const [busy, setBusy] = useState(false);

  const signIn = async () => {
    setBusy(true);
    const res = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/admin-portal",
    });
    if (res.error) {
      toast.error("שגיאת התחברות: " + res.error.message);
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-[80vh] place-items-center px-4">
      <div className="w-full max-w-md border border-hairline bg-gallery-elevated p-8 text-center">
        <img src="/favicon-192.png" alt="" width={60} height={60} className="mx-auto rounded-full border border-hairline" />
        <p className="mt-4 text-xs font-medium tracking-[0.18em] text-copper-deep">יהלום לבית</p>
        <h1 className="mt-2 font-display text-3xl text-foreground">כניסת ניהול</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          התחברות מאובטחת באמצעות Google לחשבונות מנהל מורשים בלבד.
        </p>
        <button
          type="button"
          onClick={signIn}
          disabled={busy}
          className="signature-btn signature-btn-primary mt-8 w-full disabled:opacity-50"
        >
          <GoogleIcon className="h-4 w-4" />
          {busy ? "מעביר ל־Google…" : "התחבר עם Google"}
        </button>
        <Link to="/" className="mt-3 inline-flex min-h-11 items-center text-xs text-copper-deep underline underline-offset-4">
          → חזרה לגלריה
        </Link>
      </div>
    </div>
  );
}

function NoAccessScreen({ email }: { email: string }) {
  return (
    <div className="grid min-h-[80vh] place-items-center px-4">
      <div className="w-full max-w-md border border-hairline bg-gallery-elevated p-8 text-center">
        <h1 className="font-display text-2xl text-foreground">אין גישת ניהול</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          החשבון <bdi className="font-medium text-foreground">{email}</bdi> אינו מורשה לגשת לפאנל הניהול.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" onClick={signOut} className="signature-btn signature-btn-primary w-full">
            התנתק
          </button>
          <Link to="/" className="text-xs text-muted-foreground hover:text-foreground">
            חזרה לאתר
          </Link>
        </div>
      </div>
    </div>
  );
}

function Dashboard() {
  const { user } = useSession();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [dirtyGuard, setDirtyGuard] = useState(false);

  const switchTab = (next: AdminTab) => {
    if (dirtyGuard && next !== tab) {
      if (!confirm("יש שינויים שלא נשמרו בטאב הנוכחי. לעבור בכל זאת?")) return;
      setDirtyGuard(false);
    }
    setTab(next);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-8 md:py-14">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-hairline pb-6">
        <div className="flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center border border-hairline bg-gallery-surface text-copper-deep">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-display text-3xl text-foreground">ניהול הגלריה</h1>
            <p className="text-xs text-muted-foreground">מחובר כ־<bdi dir="ltr">{user?.email}</bdi></p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/" className="signature-btn signature-btn-secondary min-h-10 px-4 text-xs">
            צפייה באתר
          </Link>
          <button type="button" onClick={signOut} className="inline-flex min-h-10 items-center gap-1.5 border border-hairline px-4 text-xs text-foreground hover:border-copper-deep">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            התנתק
          </button>
        </div>
      </header>

      <nav aria-label="ניווט ניהול" className="mb-8 flex flex-wrap gap-1 border-b border-hairline pb-3">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => switchTab(t.id)}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-10 items-center gap-2 border px-4 text-sm transition-colors ${
                active
                  ? "border-obsidian bg-obsidian text-gallery-canvas dark:border-copper-deep dark:bg-copper-deep dark:text-obsidian"
                  : "border-transparent text-muted-foreground hover:border-hairline hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {t.label}
            </button>
          );
        })}
      </nav>

      {tab === "overview" && <OverviewPanel onNavigate={switchTab} />}
      {tab === "products" && <ProductsPanel />}
      {tab === "storefront" && <StorefrontPanel editorEmail={user?.email ?? ""} onDirtyChange={setDirtyGuard} />}
      {tab === "orders" && <OrdersPanel />}
      {tab === "settings" && <SiteSettingsPanel editorEmail={user?.email ?? ""} onDirtyChange={setDirtyGuard} />}
      {tab === "seo_legal" && <SeoAndLegalPanel editor={{ userId: user?.id ?? null, email: user?.email ?? "" }} onDirtyChange={setDirtyGuard} />}
    </div>
  );
}

/* -------------------- 1. OVERVIEW & CATALOG HEALTH -------------------- */

function OverviewPanel({ onNavigate }: { onNavigate: (t: AdminTab) => void }) {
  const { data: products = [] } = useQuery(productsQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: orders = [] } = useQuery(adminOrdersQuery);
  const { data: cancels = [] } = useQuery({ queryKey: ["cancellation_requests"], queryFn: fetchCancellationRequests });

  const missingImages = products.filter((p) => !p.image);
  const legacySlugs = products.filter((p) => isLegacySlug(p.slug));
  const unsortedCats = categories.filter((c) => !isPublicCategory(c) && /לא ממוין|ייבוא חדש|unsorted/i.test(c.name));
  const pendingOrders = orders.filter((o) => o.status === "pending_payment" || o.status === "under_review");
  const pendingCancels = cancels.filter((c) => c.status === "pending");

  return (
    <section className="space-y-8">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="הזמנות ממתינות" value={pendingOrders.length} onClick={() => onNavigate("orders")} />
        <StatCard label="בקשות ביטול פתוחות" value={pendingCancels.length} highlight={pendingCancels.length > 0} onClick={() => onNavigate("orders")} />
        <StatCard label="מוצרים פעילים" value={products.filter((p) => !p.isHidden).length} onClick={() => onNavigate("products")} />
        <StatCard label="קטגוריות פעילות" value={categories.filter(isPublicCategory).length} onClick={() => onNavigate("storefront")} />
      </div>

      <div className="border border-hairline bg-gallery-elevated p-6">
        <h2 className="font-display text-2xl text-foreground">בריאות קטלוג</h2>
        <p className="mt-1 text-xs text-muted-foreground">בדיקה אוטומטית של תקינות תמונות, קטגוריות וכתובות SEO.</p>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <HealthRow
            ok={missingImages.length === 0}
            title="תמונות חסרות"
            detail={missingImages.length === 0 ? "כל המוצרים כוללים תמונה" : `${missingImages.length} מוצרים ללא תמונה תקינה`}
            onClick={() => onNavigate("products")}
          />
          <HealthRow
            ok={unsortedCats.length === 0}
            title="קטגוריות לא ממוינות"
            detail={unsortedCats.length === 0 ? "אין קטגוריות ייבוא גלויות" : `${unsortedCats.length} קטגוריות ייבוא מוסתרות`}
            onClick={() => onNavigate("storefront")}
          />
          <HealthRow
            ok={legacySlugs.length === 0}
            title="כתובות item-* ישנות"
            detail={legacySlugs.length === 0 ? "כל כתובות המוצרים סמנטיות" : `${legacySlugs.length} מוצרים עם slug ישן (301 אוטומטי בעריכה)`}
            onClick={() => onNavigate("products")}
          />
        </div>
      </div>
    </section>
  );
}

function StatCard({ label, value, highlight, onClick }: { label: string; value: number; highlight?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border p-5 text-start transition-colors hover:border-copper-deep ${
        highlight ? "border-copper-deep bg-copper-tint/50" : "border-hairline bg-gallery-elevated"
      }`}
    >
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="tabular-nums-bidi mt-2 font-display text-4xl font-medium text-foreground">{value}</div>
    </button>
  );
}

function HealthRow({ ok, title, detail, onClick }: { ok: boolean; title: string; detail: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex items-start gap-3 border border-hairline bg-gallery-surface p-4 text-start hover:border-copper-deep">
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-copper-deep" aria-hidden="true" />
      )}
      <div>
        <div className="text-sm font-medium text-foreground">{title}</div>
        <div className="mt-0.5 text-xs text-muted-foreground">{detail}</div>
      </div>
    </button>
  );
}

/* -------------------- 2. PRODUCTS PANEL -------------------- */

function ProductsPanel() {
  const { data: products = [], isLoading } = useQuery(productsQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [orient, setOrient] = useState<"all" | "square" | "rectangle">("all");
  const [editing, setEditing] = useState<Product | null>(null);
  const [creating, setCreating] = useState(false);

  const q = search.trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (orient !== "all" && p.orientation !== orient) return false;
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.slug.toLowerCase().includes(q) ||
      orientationLabel(p.orientation).includes(q) ||
      p.style.toLowerCase().includes(q) ||
      (p.sku ?? "").toLowerCase().includes(q)
    );
  });

  // Safe soft-hide default with 5-second Undo Toast
  const toggleHidden = async (p: Product) => {
    const nextHidden = !p.isHidden;
    const { error } = await supabase.from("products").update({ is_hidden: nextHidden }).eq("id", p.id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["products"] });
    toast(nextHidden ? `${p.name} הועבר לארכיון (מוסתר)` : `${p.name} הוצג בחנות`, {
      duration: 5000,
      action: {
        label: "ביטול",
        onClick: async () => {
          await supabase.from("products").update({ is_hidden: !nextHidden }).eq("id", p.id);
          qc.invalidateQueries({ queryKey: ["products"] });
        },
      },
    });
  };

  const exportCsv = () => {
    const head = ["id", "slug", "sku", "name", "orientation", "display_mode", "style", "category_slug", "best_seller", "is_hidden", "stock_quantity", "low_stock_threshold"];
    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = filtered.map((p) =>
      [p.id, p.slug, p.sku, p.name, p.orientation, p.displayMode, p.style, p.categorySlug ?? "", p.bestSeller, p.isHidden, p.stockQuantity, p.lowStockThreshold].map(esc).join(","),
    );
    const blob = new Blob(["\uFEFF" + [head.join(","), ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `products-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="חיפוש לפי שם, slug, מק״ט או סגנון…"
            className="h-10 w-full border border-hairline bg-gallery-elevated ps-9 pe-4 text-sm outline-none focus:border-copper-deep"
          />
        </div>
        <div className="inline-flex border border-hairline bg-gallery-surface p-0.5 text-xs">
          {([["all", "הכל"], ["square", "מרובעות"], ["rectangle", "מלבניות"]] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setOrient(id)}
              className={`min-h-8 px-3 transition-colors ${orient === id ? "bg-obsidian text-gallery-canvas dark:bg-copper-deep dark:text-obsidian" : "text-muted-foreground hover:text-foreground"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="tabular-nums-bidi text-xs text-muted-foreground">{filtered.length} / {products.length}</span>
        <button type="button" onClick={() => setCreating(true)} className="signature-btn signature-btn-primary min-h-10 px-4 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          מוצר חדש
        </button>
        <button type="button" onClick={exportCsv} className="signature-btn signature-btn-secondary min-h-10 px-4 text-xs">
          ייצוא CSV
        </button>
      </div>

      <div className="overflow-x-auto border border-hairline bg-gallery-elevated">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">טוען…</div>
        ) : (
          <table className="w-full min-w-[780px] text-sm">
            <thead className="border-b border-hairline bg-gallery-surface text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-3 text-start">תמונה</th>
                <th className="px-3 py-3 text-start">שם וכתובת</th>
                <th className="px-3 py-3 text-start">קטגוריה</th>
                <th className="px-3 py-3 text-start">סגנון</th>
                <th className="px-3 py-3 text-start">פורמט</th>
                <th className="px-3 py-3 text-start">מלאי</th>
                <th className="px-3 py-3 text-start">סטטוס</th>
                <th className="px-3 py-3 text-end">פעולות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((p) => {
                const catName = categories.find((c) => c.id === p.categoryId)?.name ?? "—";
                const legacy = isLegacySlug(p.slug);
                return (
                  <tr key={p.id} className="hover:bg-gallery-surface/60">
                    <td className="px-3 py-2.5">
                      {p.image ? (
                        <img src={p.image} alt="" className="h-12 w-12 border border-hairline object-cover" />
                      ) : (
                        <div className="grid h-12 w-12 place-items-center border border-destructive/40 text-destructive">
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-medium text-foreground">{p.name}</div>
                      <div className={`text-[11px] ${legacy ? "text-copper-deep font-medium" : "text-muted-foreground"}`} dir="ltr">
                        <bdi>/product/{p.slug}</bdi>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs">{catName}</td>
                    <td className="px-3 py-2.5 text-xs">{p.style || "—"}</td>
                    <td className="px-3 py-2.5 text-xs">{orientationLabel(p.orientation)}</td>
                    <td className="px-3 py-2.5"><StockCell product={p} /></td>
                    <td className="px-3 py-2.5 text-xs">
                      {p.isHidden ? <span className="text-muted-foreground">מוסתר</span> : <span className="text-success font-medium">פעיל</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => setEditing(p)} aria-label={`ערוך ${p.name}`} className="grid h-8 w-8 place-items-center border border-hairline hover:border-copper-deep">
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={() => toggleHidden(p)} aria-label={p.isHidden ? `הצג ${p.name}` : `העבר לארכיון ${p.name}`} className="grid h-8 w-8 place-items-center border border-hairline hover:border-copper-deep">
                          {p.isHidden ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {editing && <EditProductDialog product={editing} onClose={() => setEditing(null)} />}
      {creating && <EditProductDialog product={null} onClose={() => setCreating(false)} />}
    </section>
  );
}

function StockCell({ product }: { product: Product }) {
  const qc = useQueryClient();
  const [value, setValue] = useState(String(product.stockQuantity));
  useEffect(() => setValue(String(product.stockQuantity)), [product.stockQuantity]);
  const status = stockStatus(product);

  const commit = async () => {
    const qty = Number(value);
    if (!Number.isInteger(qty) || qty < 0) {
      toast.error("כמות מלאי חייבת להיות מספר שלם >= 0");
      setValue(String(product.stockQuantity));
      return;
    }
    if (qty === product.stockQuantity) return;
    const { error } = await supabase.from("products").update({ stock_quantity: qty }).eq("id", product.id);
    if (error) {
      toast.error(error.message);
      setValue(String(product.stockQuantity));
      return;
    }
    toast.success("מלאי עודכן");
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  return (
    <div className="flex items-center gap-2">
      <input
        type="number"
        min={0}
        step={1}
        aria-label={`מלאי ${product.name}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        className="tabular-nums-bidi h-8 w-14 border border-hairline bg-gallery-canvas px-2 text-xs outline-none focus:border-copper-deep"
      />
      <span className="text-[11px] text-muted-foreground">{STOCK_STATUS_LABEL[status]}</span>
    </div>
  );
}

/* -------------------- 3. STOREFRONT & CATEGORIES -------------------- */

function StorefrontPanel({ editorEmail, onDirtyChange }: { editorEmail: string; onDirtyChange: (d: boolean) => void }) {
  const { data: settings } = useQuery(siteSettingsQuery);
  const { data: categories = [] } = useQuery(categoriesQuery);
  const { data: products = [] } = useQuery(productsQuery);
  const qc = useQueryClient();
  const [hero, setHero] = useState<HeroConfig>(DEFAULT_SITE_SETTINGS.hero_config);
  const [savingHero, setSavingHero] = useState(false);
  const [creatingCat, setCreatingCat] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [snapshots, setSnapshots] = useState<AdminSnapshotRow[]>([]);

  useEffect(() => {
    if (settings?.hero_config) setHero({ ...DEFAULT_SITE_SETTINGS.hero_config, ...settings.hero_config });
  }, [settings]);

  useEffect(() => {
    void fetchAdminSnapshots("hero_config", 5).then(setSnapshots);
  }, []);

  const dirty = JSON.stringify(hero) !== JSON.stringify({ ...DEFAULT_SITE_SETTINGS.hero_config, ...(settings?.hero_config ?? {}) });
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  const saveHero = async () => {
    if (!hero.headline?.trim()) return toast.error("כותרת ה־Hero היא שדה חובה");
    setSavingHero(true);
    try {
      await saveAdminSnapshot("hero_config", "home", settings?.hero_config ?? {}, editorEmail);
      await saveSiteSettings({ hero_config: hero });
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("תוכן דף הבית נשמר");
      setSnapshots(await fetchAdminSnapshots("hero_config", 5));
    } catch (e) {
      toast.error("שמירת Hero דורשת הרצת מיגרציית Track E: " + (e as Error).message);
    } finally {
      setSavingHero(false);
    }
  };

  const restoreHero = async (snap: AdminSnapshotRow) => {
    try {
      await saveSiteSettings({ hero_config: snap.snapshot as HeroConfig });
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("הגרסה הקודמת שוחזרה");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  // Block deleting a category that still has active products!
  const deleteCategory = async (c: Category) => {
    const activeCount = products.filter((p) => p.categoryId === c.id && !p.isHidden).length;
    if (activeCount > 0) {
      toast.error(`לא ניתן למחוק את "${c.name}" — יש בה עדיין ${activeCount} מוצרים פעילים. העבירו או הסתירו אותם קודם.`);
      return;
    }
    if (!confirm(`למחוק את הקטגוריה "${c.name}"?`)) return;
    const { error } = await supabase.from("categories").delete().eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("הקטגוריה נמחקה");
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  const toggleCat = async (c: Category) => {
    const { error } = await supabase.from("categories").update({ is_active: !c.is_active }).eq("id", c.id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["categories"] });
  };

  return (
    <section className="space-y-10">
      {/* Hero Editor + Live Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 border border-hairline bg-gallery-elevated p-6">
          <h2 className="font-display text-2xl text-foreground">עריכת Hero בדף הבית</h2>
          <Field label="שורת פתיחה (Eyebrow)"><input value={hero.eyebrow ?? ""} onChange={(e) => setHero((h) => ({ ...h, eyebrow: e.target.value }))} className={inputCls} dir="ltr" /></Field>
          <Field label="כותרת ראשית (H1)"><input value={hero.headline ?? ""} onChange={(e) => setHero((h) => ({ ...h, headline: e.target.value }))} className={inputCls} /></Field>
          <Field label="שורת הדגשה בצבע ברונזה"><input value={hero.headlineAccent ?? ""} onChange={(e) => setHero((h) => ({ ...h, headlineAccent: e.target.value }))} className={inputCls} /></Field>
          <Field label="תת־כותרת"><textarea value={hero.subtitle ?? ""} onChange={(e) => setHero((h) => ({ ...h, subtitle: e.target.value }))} rows={2} className={inputCls + " h-auto py-2"} /></Field>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={saveHero} disabled={savingHero} className="signature-btn signature-btn-primary">
              {savingHero ? "שומר…" : "שמירת Hero"}
            </button>
            {snapshots[0] && (
              <button type="button" onClick={() => restoreHero(snapshots[0])} className="signature-btn signature-btn-secondary gap-1.5 text-xs">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                שחזר גרסה קודמת
              </button>
            )}
          </div>
        </div>

        {/* Live Side-by-Side Hero Preview */}
        <div className="flex flex-col justify-center border border-hairline bg-gallery-surface p-8">
          <p className="text-[11px] font-medium tracking-[0.2em] text-copper-deep">{hero.eyebrow}</p>
          <h3 className="mt-3 font-display text-3xl leading-tight text-foreground">
            {hero.headline}
            <span className="text-metallic-copper mt-1 block">{hero.headlineAccent}</span>
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-ink-secondary">{hero.subtitle}</p>
          <div className="mt-5 flex gap-2">
            <span className="inline-flex min-h-9 items-center bg-obsidian px-4 text-xs text-gallery-canvas">{hero.primaryCtaLabel || "לצפייה בקולקציה"}</span>
            <span className="inline-flex min-h-9 items-center border border-hairline px-4 text-xs text-foreground">{hero.secondaryCtaLabel || "עיצוב אישי"}</span>
          </div>
        </div>
      </div>

      {/* Categories */}
      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-2xl text-foreground">קטגוריות וקאברים</h2>
          <button type="button" onClick={() => setCreatingCat(true)} className="signature-btn signature-btn-primary min-h-10 px-4 text-xs">
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            קטגוריה חדשה
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {categories.map((c) => {
            const count = products.filter((p) => p.categoryId === c.id && !p.isHidden).length;
            return (
              <div key={c.id} className="flex items-center gap-4 border border-hairline bg-gallery-elevated p-4">
                <img src={c.image} alt="" className="h-14 w-14 border border-hairline object-cover" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-foreground">{c.name}</div>
                  <div className="tabular-nums-bidi text-[11px] text-muted-foreground">
                    <bdi>/shop/{c.slug}</bdi> · {count} מוצרים · {c.is_active ? "פעילה" : "מוסתרת"}
                  </div>
                </div>
                <div className="flex gap-1">
                  <button type="button" onClick={() => setEditingCat(c)} aria-label={`ערוך ${c.name}`} className="grid h-9 w-9 place-items-center border border-hairline hover:border-copper-deep"><Pencil className="h-3.5 w-3.5" aria-hidden="true" /></button>
                  <button type="button" onClick={() => toggleCat(c)} aria-label={c.is_active ? "הסתר קטגוריה" : "הצג קטגוריה"} className="grid h-9 w-9 place-items-center border border-hairline hover:border-copper-deep">{c.is_active ? <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> : <Eye className="h-3.5 w-3.5" aria-hidden="true" />}</button>
                  <button type="button" onClick={() => deleteCategory(c)} aria-label={`מחק ${c.name}`} className="grid h-9 w-9 place-items-center border border-hairline text-destructive hover:border-destructive"><Trash2 className="h-3.5 w-3.5" aria-hidden="true" /></button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {creatingCat && <CategoryDialog onClose={() => setCreatingCat(false)} onSaved={() => qc.invalidateQueries({ queryKey: ["categories"] })} />}
      {editingCat && <CategoryDialog category={editingCat} onClose={() => setEditingCat(null)} onSaved={() => qc.invalidateQueries({ queryKey: ["categories"] })} />}
    </section>
  );
}

function CategoryDialog({ category, onClose, onSaved }: { category?: Category; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(category?.name ?? "");
  const [slug, setSlug] = useState(category?.slug ?? "");
  const [tagline, setTagline] = useState(category?.tagline ?? "");
  const [imageKey, setImageKey] = useState(category?.image_key || "catModern");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    const parsed = categorySchema.safeParse({ name, slug: safeSlug(slug), tagline, image_key: imageKey });
    if (!parsed.success) {
      return toast.error(parsed.error.issues[0]?.message ?? "בדקו את השדות");
    }
    setSaving(true);
    const { error } = category
      ? await supabase.from("categories").update(parsed.data).eq("id", category.id)
      : await supabase.from("categories").insert(parsed.data);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success(category ? "הקטגוריה עודכנה" : "הקטגוריה נוצרה");
    onSaved();
    onClose();
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[60] grid place-items-center bg-obsidian/55 p-4">
      <div onClick={(e) => e.stopPropagation()} dir="rtl" className="w-full max-w-md space-y-4 border border-hairline bg-gallery-elevated p-6">
        <h2 className="font-display text-2xl">{category ? "עריכת קטגוריה" : "קטגוריה חדשה"}</h2>
        <Field label="שם תצוגה *"><input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} /></Field>
        <Field label="slug באנגלית *"><input value={slug} onChange={(e) => setSlug(safeSlug(e.target.value))} className={inputCls} dir="ltr" /></Field>
        <Field label="תיאור קצר"><input value={tagline} onChange={(e) => setTagline(e.target.value)} className={inputCls} /></Field>
        <Field label="תמונת כיסוי *">
          <select value={imageKey} onChange={(e) => setImageKey(e.target.value)} className={inputCls}>
            <option value="catModern">מודרני</option>
            <option value="catLandscape">טבע ונופים</option>
            <option value="catAbstract">מופשט</option>
            <option value="catKodesh">קודש ויודאיקה</option>
            <option value="catCustom">פרימיום / אישי</option>
          </select>
        </Field>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={save} disabled={saving} className="signature-btn signature-btn-primary flex-1">{saving ? "שומר…" : "שמור"}</button>
          <button type="button" onClick={onClose} className="signature-btn signature-btn-secondary">ביטול</button>
        </div>
      </div>
    </div>
  );
}

/* -------------------- 4. ORDERS & CANCELLATIONS -------------------- */

function OrdersPanel() {
  const { data: orders = [], isLoading } = useQuery(adminOrdersQuery);
  const { data: cancels = [] } = useQuery({ queryKey: ["cancellation_requests"], queryFn: fetchCancellationRequests });
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [viewing, setViewing] = useState<OrderRow | null>(null);

  const q = search.trim().toLowerCase();
  const filtered = orders.filter((o) =>
    !q ||
    String(o.order_number).includes(q) ||
    (o.customer_name ?? "").toLowerCase().includes(q) ||
    (o.customer_email ?? "").toLowerCase().includes(q) ||
    (o.customer_phone ?? "").toLowerCase().includes(q),
  );

  const setStatus = async (o: OrderRow, status: OrderStatus) => {
    const { error } = await supabase.from("orders").update({ status }).eq("id", o.id);
    if (error) return toast.error(error.message);
    toast.success("סטטוס עודכן");
    qc.invalidateQueries({ queryKey: ["admin_orders"] });
  };

  const setPayment = async (o: OrderRow, payment_status: PaymentStatus) => {
    const { error } = await supabase.from("orders").update({ payment_status }).eq("id", o.id);
    if (error) return toast.error(error.message);
    toast.success("סטטוס תשלום עודכן");
    qc.invalidateQueries({ queryKey: ["admin_orders"] });
  };

  const updateCancelStatus = async (c: CancellationRequestRow, status: CancellationRequestRow["status"]) => {
    const client = supabase as unknown as { from: (t: string) => { update: (v: Record<string, unknown>) => { eq: (k: string, val: string) => Promise<{ error: { message: string } | null }> } } };
    const { error } = await client.from("cancellation_requests").update({ status }).eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("סטטוס ביטול עודכן");
    qc.invalidateQueries({ queryKey: ["cancellation_requests"] });
  };

  return (
    <section className="space-y-10">
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="חיפוש לפי מס׳ הזמנה, שם, אימייל או טלפון…" className="h-10 w-full border border-hairline bg-gallery-elevated ps-9 pe-4 text-sm outline-none focus:border-copper-deep" />
          </div>
          <span className="tabular-nums-bidi text-xs text-muted-foreground">{filtered.length} הזמנות</span>
        </div>

        <div className="overflow-x-auto border border-hairline bg-gallery-elevated">
          {isLoading ? (
            <div className="p-8 text-center text-sm text-muted-foreground">טוען…</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">אין הזמנות להצגה.</div>
          ) : (
            <table className="w-full min-w-[860px] text-sm">
              <thead className="border-b border-hairline bg-gallery-surface text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-3 text-start">מס׳</th>
                  <th className="px-3 py-3 text-start">תאריך</th>
                  <th className="px-3 py-3 text-start">לקוח</th>
                  <th className="px-3 py-3 text-start">אמצעי תשלום</th>
                  <th className="px-3 py-3 text-start">תשלום</th>
                  <th className="px-3 py-3 text-start">סטטוס הזמנה</th>
                  <th className="px-3 py-3 text-end">סה״כ</th>
                  <th className="px-3 py-3 text-end">פעולות</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((o) => (
                  <tr key={o.id} className="align-top hover:bg-gallery-surface/50">
                    <td className="tabular-nums-bidi px-3 py-3 text-xs font-medium"><bdi dir="ltr">#{o.order_number}</bdi></td>
                    <td className="tabular-nums-bidi whitespace-nowrap px-3 py-3 text-xs text-muted-foreground">
                      {new Date(o.created_at).toLocaleDateString("he-IL")}
                    </td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-foreground">{o.customer_name || "—"}</div>
                      <div className="text-xs text-muted-foreground"><bdi dir="ltr">{o.customer_phone}</bdi></div>
                    </td>
                    <td className="px-3 py-3 text-xs">{PAYMENT_METHOD_LABEL[o.payment_method] ?? o.payment_method}</td>
                    <td className="px-3 py-3">
                      <select value={o.payment_status} onChange={(e) => setPayment(o, e.target.value as PaymentStatus)} className="h-8 border border-hairline bg-gallery-canvas px-2 text-xs">
                        {PAYMENT_STATUSES.map((s) => <option key={s} value={s}>{PAYMENT_STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <select value={o.status} onChange={(e) => setStatus(o, e.target.value as OrderStatus)} className="h-8 border border-hairline bg-gallery-canvas px-2 text-xs">
                        {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABEL[s]}</option>)}
                      </select>
                    </td>
                    <td className="tabular-nums-bidi whitespace-nowrap px-3 py-3 text-end font-semibold">
                      <bdi dir="ltr">₪{o.total.toLocaleString("he-IL")}</bdi>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-1.5">
                        {o.customer_phone && (
                          <a
                            href={whatsappCustomerHref(o.customer_phone, `שלום ${o.customer_name || ""}, פנייה בנוגע להזמנה #${o.order_number} מיהלום לבית.`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="WhatsApp ללקוח"
                            className="grid h-8 w-8 place-items-center border border-hairline text-copper-deep hover:border-copper-deep"
                          >
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <button type="button" onClick={() => setViewing(o)} className="min-h-8 border border-hairline px-3 text-xs hover:border-copper-deep">
                          פרטים
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Cancellation Requests Inbox */}
      <div className="border-t border-hairline pt-8">
        <h2 className="font-display text-2xl text-foreground">בקשות ביטול עסקה</h2>
        {cancels.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">אין בקשות ביטול פתוחות כרגע.</p>
        ) : (
          <div className="mt-4 space-y-2">
            {cancels.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 border border-hairline bg-gallery-elevated p-4 text-sm">
                <div>
                  <div className="font-medium text-foreground">
                    הזמנה <bdi dir="ltr">#{c.order_number}</bdi> — {c.customer_name}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    <bdi dir="ltr">{c.customer_email}</bdi> · <bdi dir="ltr">{c.customer_phone}</bdi> · {c.item_type === "custom_print" ? "עיצוב אישי" : "פריט קטלוג"}
                  </div>
                  {c.reason && <p className="mt-1 text-xs text-ink-secondary">{c.reason}</p>}
                </div>
                <select value={c.status} onChange={(e) => updateCancelStatus(c, e.target.value as CancellationRequestRow["status"])} className="h-9 border border-hairline bg-gallery-canvas px-3 text-xs">
                  <option value="pending">ממתין לטיפול</option>
                  <option value="reviewed">בבדיקה</option>
                  <option value="approved">אושר</option>
                  <option value="rejected">נדחה</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>

      {viewing && <OrderDetailDialog order={viewing} onClose={() => setViewing(null)} />}
    </section>
  );
}

function OrderDetailDialog({ order, onClose }: { order: OrderRow; onClose: () => void }) {
  const { data: items = [], isLoading } = useQuery({
    queryKey: ["admin_order_items", order.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("order_items")
        .select("id, product_name, product_image, sku, size_label, orientation, with_installation, installation_fee, quantity, line_total, customization")
        .eq("order_id", order.id);
      if (error) throw error;
      return (data ?? []) as Array<{
        id: string;
        product_name: string;
        product_image: string | null;
        size_label: string;
        orientation: string | null;
        with_installation: boolean;
        installation_fee: number;
        quantity: number;
        line_total: number;
        customization: { attachments?: Array<{ path: string; name: string; size: number }> } | null;
      }>;
    },
  });

  // Fetch with the admin's own session on every click, so access ends the moment the admin role is removed
  // (no shareable signed link is created).
  const openFile = async (path: string, name: string) => {
    const { data, error } = await supabase.storage.from("custom-uploads").download(path);
    if (error || !data) return toast.error("לא ניתן לפתוח את הקובץ");
    const url = URL.createObjectURL(data);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-obsidian/55 p-4">
      <div onClick={(e) => e.stopPropagation()} dir="rtl" className="my-8 w-full max-w-2xl space-y-5 border border-hairline bg-gallery-elevated p-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="font-display text-2xl">הזמנה <bdi dir="ltr">#{order.order_number}</bdi></h2>
            <p className="text-xs text-muted-foreground">{order.customer_name} · <bdi dir="ltr">{order.customer_email}</bdi></p>
          </div>
          <button type="button" onClick={onClose} aria-label="סגור" className="grid h-9 w-9 place-items-center border border-hairline"><X className="h-4 w-4" aria-hidden="true" /></button>
        </div>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">טוען פריטים…</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {items.map((it) => (
              <li key={it.id} className="flex gap-3 py-3 text-sm">
                {it.product_image && <img src={it.product_image} alt="" className="h-14 w-14 border border-hairline object-cover" />}
                <div className="flex-1">
                  <div className="font-medium">{it.product_name}</div>
                  <div className="tabular-nums-bidi text-xs text-muted-foreground">
                    {orientationLabel(normalizeOrientation(it.orientation))} · <bdi dir="ltr">{it.size_label}</bdi> · ×{it.quantity}
                  </div>
                  {it.with_installation && <div className="text-xs text-copper-deep">כולל התקנה (+₪{it.installation_fee})</div>}
                  {it.customization?.attachments?.map((a) => (
                    <button key={a.path} type="button" onClick={() => openFile(a.path, a.name)} className="mt-1 inline-flex items-center gap-1 border border-hairline px-2 py-0.5 text-xs hover:border-copper-deep">
                      <FileDown className="h-3 w-3" aria-hidden="true" />
                      <bdi>{a.name}</bdi>
                    </button>
                  ))}
                </div>
                <div className="tabular-nums-bidi font-medium"><bdi dir="ltr">₪{it.line_total}</bdi></div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* -------------------- 5. PRICING & SETTINGS (with 1-Click Rollback) -------------------- */

function SiteSettingsPanel({ editorEmail, onDirtyChange }: { editorEmail: string; onDirtyChange: (d: boolean) => void }) {
  const { data, isLoading } = useQuery(siteSettingsQuery);
  const qc = useQueryClient();
  const router = useRouter();
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [snapshots, setSnapshots] = useState<AdminSnapshotRow[]>([]);

  useEffect(() => { if (data) setForm(data); }, [data]);
  useEffect(() => { void fetchAdminSnapshots("site_settings", 5).then(setSnapshots); }, []);

  const dirty = Boolean(data && JSON.stringify(form) !== JSON.stringify(data));
  useEffect(() => { onDirtyChange(dirty); }, [dirty, onDirtyChange]);

  const setField = <K extends keyof SiteSettings>(k: K, v: SiteSettings[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    const validated = pricingSettingsSchema.safeParse({
      shipping_fee_ils: Number(form.shipping_fee_ils),
      free_shipping_threshold_ils: Number(form.free_shipping_threshold_ils),
      installation_standard_ils: Number(form.installation_standard_ils),
      installation_large_ils: Number(form.installation_large_ils),
      custom_surcharge_ils: Number(form.custom_surcharge_ils),
      contact_email: form.contact_email.trim(),
      contact_phone: form.contact_phone.trim(),
    });
    if (!validated.success) {
      return toast.error(validated.error.issues[0]?.message ?? "בדקו את ערכי המחירים");
    }

    setSaving(true);
    try {
      if (data) await saveAdminSnapshot("site_settings", "global", data, editorEmail);
      await saveSiteSettings({ ...form, ...validated.data });
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      router.invalidate();
      setSnapshots(await fetchAdminSnapshots("site_settings", 5));
      toast.success("ההגדרות והמחירים נשמרו");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const restore = async (snap: AdminSnapshotRow) => {
    if (!confirm("לשחזר את ההגדרות לגרסה הקודמת?")) return;
    try {
      await saveSiteSettings(snap.snapshot as Partial<SiteSettings>);
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      router.invalidate();
      toast.success("הגרסה הקודמת שוחזרה");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">טוען הגדרות…</div>;

  return (
    <section className="max-w-3xl space-y-6">
      <div className="space-y-4 border border-hairline bg-gallery-elevated p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl text-foreground">מחירים, משלוחים והתקנה (כולל מע״מ 18%)</h2>
          {snapshots[0] && (
            <button type="button" onClick={() => restore(snapshots[0])} className="signature-btn signature-btn-secondary min-h-9 px-3 text-xs">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              שחזר גרסה קודמת
            </button>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="עלות משלוח מבוטח (₪)"><input type="number" min={0} value={form.shipping_fee_ils} onChange={(e) => setField("shipping_fee_ils", Number(e.target.value))} className={inputCls} dir="ltr" /></Field>
          <Field label="רף משלוח חינם (₪)"><input type="number" min={0} value={form.free_shipping_threshold_ils} onChange={(e) => setField("free_shipping_threshold_ils", Number(e.target.value))} className={inputCls} dir="ltr" /></Field>
          <Field label="התקנה עד 70×100 ס״מ (₪)"><input type="number" min={0} value={form.installation_standard_ils} onChange={(e) => setField("installation_standard_ils", Number(e.target.value))} className={inputCls} dir="ltr" /></Field>
          <Field label="התקנה מעל 70×100 ס״מ (₪)"><input type="number" min={0} value={form.installation_large_ils} onChange={(e) => setField("installation_large_ils", Number(e.target.value))} className={inputCls} dir="ltr" /></Field>
          <Field label="תוספת עיצוב אישי / Proof (₪)"><input type="number" min={0} value={form.custom_surcharge_ils} onChange={(e) => setField("custom_surcharge_ils", Number(e.target.value))} className={inputCls} dir="ltr" /></Field>
          <Field label="זמן אספקה מוצג"><input value={form.shipping_lead_time_text} onChange={(e) => setField("shipping_lead_time_text", e.target.value)} className={inputCls} /></Field>
        </div>

        <label className="flex cursor-pointer items-center gap-2 pt-2 text-sm">
          <input type="checkbox" checked={form.pickup_enabled} onChange={(e) => setField("pickup_enabled", e.target.checked)} className="h-4 w-4 accent-copper-deep" />
          <span>אפשר איסוף עצמי ממודיעין ב־Checkout</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" checked={form.show_warranty} onChange={(e) => setField("show_warranty", e.target.checked)} className="h-4 w-4 accent-copper-deep" />
          <span>הצג טקסט אחריות באתר</span>
        </label>
      </div>

      <div className="space-y-4 border border-hairline bg-gallery-elevated p-6">
        <h2 className="font-display text-2xl text-foreground">פרטי קשר ואמצעי תשלום</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="אימייל ממותג"><input type="email" value={form.contact_email} onChange={(e) => setField("contact_email", e.target.value)} className={inputCls} dir="ltr" /></Field>
          <Field label="טלפון"><input value={form.contact_phone} onChange={(e) => setField("contact_phone", e.target.value)} className={inputCls} dir="ltr" /></Field>
        </div>
        <div className="space-y-2">
          {(form.payment_methods ?? []).map((m, i) => (
            <label key={m.id} className="flex items-center justify-between border border-hairline p-3 text-sm">
              <span>{m.label} <span className="text-xs text-muted-foreground" dir="ltr">({m.id})</span></span>
              <input
                type="checkbox"
                checked={m.enabled}
                onChange={(e) => {
                  const next: PaymentMethodConfig[] = form.payment_methods.map((x, idx) =>
                    idx === i ? { ...x, enabled: e.target.checked } : x,
                  );
                  setField("payment_methods", next);
                }}
                className="h-4 w-4 accent-copper-deep"
              />
            </label>
          ))}
        </div>
        <button type="button" onClick={save} disabled={saving} className="signature-btn signature-btn-primary">
          {saving ? "שומר…" : "שמירת הגדרות ומחירים"}
        </button>
      </div>
    </section>
  );
}

/* -------------------- 6. SEO / AEO / GEO & LEGAL -------------------- */

function SeoAndLegalPanel({ editor, onDirtyChange }: { editor: { userId: string | null; email: string }; onDirtyChange: (d: boolean) => void }) {
  const [sub, setSub] = useState<"pages" | "global" | "legal">("pages");
  useEffect(() => { onDirtyChange(false); }, [onDirtyChange]);

  return (
    <section className="space-y-6">
      <div className="inline-flex border border-hairline bg-gallery-surface p-0.5 text-xs">
        {([["pages", "SEO לפי עמוד + SERP"], ["global", "OG ואנליטיקס"], ["legal", "מסמכים משפטיים"]] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`min-h-9 px-4 transition-colors ${sub === id ? "bg-obsidian text-gallery-canvas dark:bg-copper-deep dark:text-obsidian" : "text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {sub === "pages" && <PagesSeoPanel />}
      {sub === "global" && <GlobalSeoPanel />}
      {sub === "legal" && <LegalPanel editor={editor} />}
    </section>
  );
}

function GlobalSeoPanel() {
  const { data } = useQuery(siteSettingsQuery);
  const qc = useQueryClient();
  const [form, setForm] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { if (data) setForm(data); }, [data]);

  const handleUpload = async (file: File) => {
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      return toast.error("תמונה תקינה עד 5MB בלבד");
    }
    setUploading(true);
    try {
      const url = await uploadSocialImage(file);
      setForm((f) => ({ ...f, social_image_url: url }));
      toast.success("תמונת שיתוף הועלתה");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    try {
      await saveSiteSettings({
        site_title: form.site_title,
        site_description: form.site_description,
        social_image_url: form.social_image_url,
        ga4_measurement_id: form.ga4_measurement_id,
        gtm_container_id: form.gtm_container_id,
        facebook_pixel_id: form.facebook_pixel_id,
        gsc_verification: form.gsc_verification,
      });
      await qc.invalidateQueries({ queryKey: ["site_settings"] });
      toast.success("הגדרות SEO נשמרו");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  return (
    <div className="max-w-3xl space-y-5 border border-hairline bg-gallery-elevated p-6">
      <Field label="כותרת ברירת מחדל" hint={`${form.site_title.length}/60`}>
        <input value={form.site_title} onChange={(e) => setForm((f) => ({ ...f, site_title: e.target.value.slice(0, 60) }))} className={inputCls} />
      </Field>
      <Field label="תיאור ברירת מחדל" hint={`${form.site_description.length}/155`}>
        <textarea value={form.site_description} onChange={(e) => setForm((f) => ({ ...f, site_description: e.target.value.slice(0, 155) }))} rows={2} className={inputCls + " h-auto py-2"} />
      </Field>
      <div className="flex items-center gap-4">
        <div className="grid h-20 w-36 place-items-center border border-hairline bg-gallery-surface">
          {form.social_image_url ? <img src={form.social_image_url} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />}
        </div>
        <div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleUpload(f); }} />
          <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="signature-btn signature-btn-secondary min-h-9 px-4 text-xs">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {uploading ? "מעלה…" : "העלאת תמונת OG"}
          </button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="GA4 Measurement ID"><input value={form.ga4_measurement_id} onChange={(e) => setForm((f) => ({ ...f, ga4_measurement_id: e.target.value.trim() }))} className={inputCls} dir="ltr" /></Field>
        <Field label="GTM Container ID"><input value={form.gtm_container_id} onChange={(e) => setForm((f) => ({ ...f, gtm_container_id: e.target.value.trim() }))} className={inputCls} dir="ltr" /></Field>
      </div>
      <p className="text-xs text-muted-foreground">כלי המדידה נטענים אך ורק לאחר הסכמת המשתמש בבאנר העוגיות (תיקון 13).</p>
      <button type="button" onClick={save} className="signature-btn signature-btn-primary">שמירת SEO ואנליטיקס</button>
    </div>
  );
}

function PagesSeoPanel() {
  const { data: pages = [], isLoading } = useQuery(allPageSeoQuery);
  const qc = useQueryClient();
  const [editing, setEditing] = useState<PageSeo | null>(null);
  const [creating, setCreating] = useState(false);

  const refresh = () => qc.invalidateQueries({ queryKey: ["page_seo"] });

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button type="button" onClick={() => setCreating(true)} className="signature-btn signature-btn-primary min-h-10 px-4 text-xs">
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          עמוד SEO חדש
        </button>
      </div>
      <div className="overflow-x-auto border border-hairline bg-gallery-elevated">
        {isLoading ? (
          <div className="p-8 text-center text-sm text-muted-foreground">טוען…</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="border-b border-hairline bg-gallery-surface text-xs text-muted-foreground">
              <tr>
                <th className="px-3 py-3 text-start">נתיב</th>
                <th className="px-3 py-3 text-start">כותרת</th>
                <th className="px-3 py-3 text-start">אינדקס</th>
                <th className="px-3 py-3 text-end">פעולות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {pages.map((p) => (
                <tr key={p.id}>
                  <td className="px-3 py-2.5 text-xs" dir="ltr"><bdi>{p.route_path}</bdi></td>
                  <td className="px-3 py-2.5 text-xs">{p.title || "ברירת מחדל"}</td>
                  <td className="px-3 py-2.5 text-xs">{p.robots_index ? "פתוח" : "noindex"}</td>
                  <td className="px-3 py-2.5 text-end">
                    <button type="button" onClick={() => setEditing(p)} className="min-h-8 border border-hairline px-3 text-xs hover:border-copper-deep me-1">עריכה</button>
                    <button type="button" onClick={async () => { if (!confirm(`למחוק את ${p.route_path}?`)) return; await deletePageSeo(p.id); refresh(); }} className="min-h-8 border border-hairline px-2 text-xs text-destructive hover:border-destructive">מחק</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {editing && <PageSeoDialog page={editing} onClose={() => setEditing(null)} onSaved={refresh} />}
      {creating && <PageSeoDialog onClose={() => setCreating(false)} onSaved={refresh} />}
    </div>
  );
}

function PageSeoDialog({ page, onClose, onSaved }: { page?: PageSeo; onClose: () => void; onSaved: () => void }) {
  const [form, setForm] = useState<Partial<PageSeo>>(
    page ?? { route_path: "", page_label: "", title: "", description: "", robots_index: true, robots_follow: true, is_active: true },
  );
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.route_path?.trim()) return toast.error("נתיב הוא שדה חובה");
    setSaving(true);
    try {
      if (page) await savePageSeo(page.id, form);
      else await createPageSeo({ ...(form as PageSeo), route_path: form.route_path.trim() });
      toast.success("נשמר");
      onSaved();
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div onClick={onClose} className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-obsidian/55 p-4">
      <div onClick={(e) => e.stopPropagation()} dir="rtl" className="my-8 w-full max-w-xl space-y-4 border border-hairline bg-gallery-elevated p-6">
        <h2 className="font-display text-2xl">{page ? `עריכת SEO: ${page.route_path}` : "עמוד SEO חדש"}</h2>
        {/* Live Google SERP Preview */}
        <div className="border border-hairline bg-gallery-surface p-4 text-start">
          <div className="text-[11px] text-muted-foreground" dir="ltr">https://www.yahalom-la-bait.com{form.route_path || "/"}</div>
          <div className="mt-1 text-base font-medium text-[#1a0dab] dark:text-copper-deep">{form.title || "יהלום לבית | תמונות זכוכית"}</div>
          <div className="mt-1 text-xs leading-relaxed text-ink-secondary">{form.description || "תיאור העמוד כפי שיופיע בתוצאות החיפוש בגוגל."}</div>
        </div>
        <Field label="נתיב (route)"><input value={form.route_path ?? ""} onChange={(e) => setForm((f) => ({ ...f, route_path: e.target.value }))} disabled={!!page} className={inputCls} dir="ltr" /></Field>
        <Field label="Meta Title" hint={`${(form.title ?? "").length}/60`} warn={(form.title ?? "").length > 60}>
          <input value={form.title ?? ""} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} className={inputCls} />
        </Field>
        <Field label="Meta Description" hint={`${(form.description ?? "").length}/155`} warn={(form.description ?? "").length > 155}>
          <textarea value={form.description ?? ""} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} rows={2} className={inputCls + " h-auto py-2"} />
        </Field>
        <div className="flex gap-2 pt-2">
          <button type="button" onClick={save} disabled={saving} className="signature-btn signature-btn-primary flex-1">{saving ? "שומר…" : "שמור"}</button>
          <button type="button" onClick={onClose} className="signature-btn signature-btn-secondary">ביטול</button>
        </div>
      </div>
    </div>
  );
}

/* -------------------- SHARED PRIMITIVES -------------------- */

const inputCls = "h-10 w-full border border-hairline bg-gallery-canvas px-3 text-sm outline-none transition-colors focus:border-copper-deep";

function Field({ label, hint, warn, children }: { label: string; hint?: string; warn?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="font-medium text-ink-secondary">{label}</span>
        {hint && <span className={`tabular-nums-bidi ${warn ? "text-destructive font-medium" : "text-muted-foreground"}`}>{hint}</span>}
      </div>
      {children}
    </label>
  );
}

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#FFC107" d="M21.8 10.2H12v3.9h5.6c-.5 2.6-2.8 4.4-5.6 4.4-3.4 0-6.1-2.7-6.1-6.1S8.6 6.3 12 6.3c1.5 0 2.9.5 4 1.5l2.7-2.7C16.9 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12S6.8 21.5 12 21.5c5.5 0 9.4-3.9 9.4-9.4 0-.6-.1-1.2-.2-1.9z" />
      <path fill="#FF3D00" d="M3.6 7.4l3.2 2.4c.9-2 2.9-3.5 5.2-3.5 1.5 0 2.9.5 4 1.5l2.7-2.7C16.9 3.4 14.6 2.5 12 2.5 8.2 2.5 4.9 4.6 3.6 7.4z" />
      <path fill="#4CAF50" d="M12 21.5c2.5 0 4.8-.9 6.5-2.4l-3-2.5c-1 .7-2.2 1.1-3.5 1.1-2.7 0-5.1-1.8-5.6-4.4l-3.1 2.4C4.7 19.2 8.1 21.5 12 21.5z" />
      <path fill="#1976D2" d="M21.8 10.2H12v3.9h5.6c-.3 1.3-1 2.4-2.1 3.2l3 2.5c1.8-1.7 3.1-4.2 3.1-7.7 0-.6-.1-1.2-.2-1.9z" />
    </svg>
  );
}
