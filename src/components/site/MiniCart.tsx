import { Link } from "@tanstack/react-router";
import { X, Minus, Plus, Trash2, ShoppingBag, Truck, Check, ArrowLeft } from "lucide-react";
import { useEffect, useRef } from "react";
import { orientationLabel } from "@/lib/catalog";
import {
  useCart,
  cartTotal,
  cartInstallationTotal,
  type CartItem,
} from "@/lib/cart";
import {
  FREE_SHIPPING_THRESHOLD_ILS,
  SHIPPING_FEE_ILS,
  calculateShippingFee,
  remainingForFreeShipping,
} from "@/data/pricing";
import { toast } from "sonner";

export function MiniCart() {
  const { items, open, setOpen, remove, add, setQty } = useCart();
  const drawerRef = useRef<HTMLElement>(null);

  const totalWithInstall = cartTotal(items);
  const installTotal = cartInstallationTotal(items);
  const productSubtotal = totalWithInstall - installTotal;
  const shippingFee = calculateShippingFee(productSubtotal, "shipping");
  const remaining = remainingForFreeShipping(productSubtotal);
  const progressPct = Math.min(
    100,
    Math.round((productSubtotal / FREE_SHIPPING_THRESHOLD_ILS) * 100),
  );
  const estimatedGrandTotal = totalWithInstall + shippingFee;

  useEffect(() => {
    void useCart.persist.rehydrate();
  }, []);

  // Keyboard Escape close + focus return to trigger button
  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const firstBtn = drawerRef.current?.querySelector<HTMLElement>("button, a");
    firstBtn?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !drawerRef.current) return;
      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      prevFocus?.focus?.();
    };
  }, [open, setOpen]);

  const handleRemove = (it: CartItem) => {
    remove(it.key);
    toast(`${it.name} הוסרה מהעגלה`, {
      duration: 5000,
      action: {
        label: "ביטול",
        onClick: () => {
          add({
            productId: it.productId,
            sku: it.sku,
            name: it.name,
            image: it.image,
            orientation: it.orientation,
            sizeId: it.sizeId,
            sizeLabel: it.sizeLabel,
            basePrice: it.basePrice,
            screwColor: it.screwColor,
            screwColorLabel: it.screwColorLabel,
            withInstallation: it.withInstallation,
            installationFee: it.installationFee,
            unitPrice: it.unitPrice,
            qty: it.qty,
            attachments: it.attachments,
          });
        },
      },
    });
  };

  return (
    <>
      <div
        onClick={() => setOpen(false)}
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-obsidian/45 backdrop-blur-[2px] transition-opacity duration-200 ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />
      <aside
        ref={drawerRef}
        className={`fixed inset-y-0 end-0 z-50 flex w-full max-w-md flex-col border-s border-hairline bg-gallery-elevated shadow-2xl transition-transform duration-250 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="עגלת קניות"
        role="dialog"
        aria-modal={open}
        inert={!open}
      >
        <header className="flex items-center justify-between border-b border-hairline px-5 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-4 w-4 text-copper-deep" aria-hidden="true" />
            <h2 className="font-display text-xl font-medium text-foreground">העגלה שלך</h2>
            {items.length > 0 && (
              <span className="tabular-nums-bidi text-xs text-muted-foreground">({items.length})</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="סגור עגלה"
            className="grid h-10 w-10 place-items-center rounded-full border border-hairline text-foreground transition-colors hover:border-copper-deep"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        {/* Goal-Gradient Free Shipping Progress Bar */}
        {items.length > 0 && (
          <div className="border-b border-hairline bg-gallery-surface px-5 py-3.5 sm:px-6">
            <div aria-live="polite" className="flex items-center gap-2 text-xs text-foreground tabular-nums-bidi">
              {remaining === 0 ? (
                <>
                  <Check className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  <span className="font-medium">המשלוח המבוטח שלך חינם!</span>
                </>
              ) : (
                <>
                  <Truck className="h-4 w-4 shrink-0 text-copper-deep" aria-hidden="true" />
                  <span>
                    עוד <bdi dir="ltr" className="font-semibold text-foreground">₪{remaining.toLocaleString("he-IL")}</bdi> למשלוח מבוטח חינם
                  </span>
                </>
              )}
            </div>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={FREE_SHIPPING_THRESHOLD_ILS}
              aria-valuenow={Math.min(productSubtotal, FREE_SHIPPING_THRESHOLD_ILS)}
              aria-label="התקדמות למשלוח חינם"
              className="mt-2 h-1.5 w-full overflow-hidden bg-hairline"
            >
              <div
                className={`h-full transition-[width,background-color] duration-300 ease-out ${
                  remaining === 0 ? "bg-success" : "bg-copper-deep"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Items */}
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <ShoppingBag className="mb-4 h-9 w-9 text-copper-deep/70" strokeWidth={1.3} aria-hidden="true" />
              <p className="font-display text-xl text-foreground">העגלה שלך ריקה</p>
              <p className="mt-2 max-w-xs text-sm text-muted-foreground">
                התחילו מהיצירות הנבחרות שלנו או התאימו תמונת זכוכית אישית לחלל.
              </p>
              <div className="mt-6 flex flex-col gap-2 w-full max-w-[220px]">
                <Link
                  to="/shop"
                  onClick={() => setOpen(false)}
                  className="signature-btn signature-btn-primary w-full"
                >
                  לקטלוג היצירות
                </Link>
                <Link
                  to="/custom"
                  onClick={() => setOpen(false)}
                  className="signature-btn signature-btn-secondary w-full"
                >
                  הקשבה לחלל / עיצוב אישי
                </Link>
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-hairline">
              {items.map((it) => (
                <li key={it.key} className="flex gap-3.5 py-4">
                  <img
                    src={it.image}
                    alt={it.name}
                    className="rounded-xl h-20 w-20 shrink-0 border border-hairline bg-gallery-surface object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="truncate font-artwork text-base font-normal leading-snug text-foreground">
                          {it.name}
                        </h3>
                        <p className="mt-0.5 text-xs text-muted-foreground tabular-nums-bidi">
                          {orientationLabel(it.orientation)} · <bdi dir="ltr">{it.sizeLabel.replace(' ס"מ', "").replace(" ס״מ", "")}</bdi> ס״מ
                        </p>
                        <p className="text-xs text-muted-foreground">
                          ברגי סטנד־אוף: {it.screwColorLabel}
                        </p>
                        {it.withInstallation && (
                          <p className="mt-0.5 text-xs text-copper-deep tabular-nums-bidi">
                            כולל התקנה מקצועית (<bdi dir="ltr">+₪{it.installationFee}</bdi>)
                          </p>
                        )}
                        {it.attachments && it.attachments.length > 0 && (
                          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums-bidi">
                            {it.attachments.length} קבצים מצורפים
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemove(it)}
                        aria-label={`הסר ${it.name}`}
                        className="grid h-9 w-9 shrink-0 place-items-center text-muted-foreground transition-colors hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <div className="rounded-full overflow-hidden inline-flex items-center border border-hairline">
                        <button
                          type="button"
                          onClick={() => setQty(it.key, it.qty - 1)}
                          aria-label="הפחת כמות"
                          className="grid h-9 w-9 place-items-center text-foreground hover:bg-gallery-surface active:scale-[0.97]"
                        >
                          <Minus className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <span aria-live="polite" className="tabular-nums-bidi w-8 text-center text-sm font-medium">
                          {it.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => setQty(it.key, it.qty + 1)}
                          aria-label="הוסף כמות"
                          className="grid h-9 w-9 place-items-center text-foreground hover:bg-gallery-surface active:scale-[0.97]"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="tabular-nums-bidi text-sm font-semibold text-foreground">
                        <bdi dir="ltr">₪{(it.unitPrice * it.qty).toLocaleString("he-IL")}</bdi>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Upfront Summary Footer (Zero Negative RPE) */}
        {items.length > 0 && (
          <footer className="space-y-3 border-t border-hairline bg-gallery-surface/60 px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:px-6">
            <div className="space-y-1.5 text-sm tabular-nums-bidi">
              <div className="flex justify-between text-muted-foreground">
                <span>מוצרים</span>
                <span className="text-foreground"><bdi dir="ltr">₪{productSubtotal.toLocaleString("he-IL")}</bdi></span>
              </div>
              {installTotal > 0 && (
                <div className="flex justify-between text-muted-foreground">
                  <span>התקנה מקצועית</span>
                  <span className="text-foreground"><bdi dir="ltr">₪{installTotal.toLocaleString("he-IL")}</bdi></span>
                </div>
              )}
              <div className="flex justify-between text-muted-foreground">
                <span>משלוח מבוטח</span>
                <span className={shippingFee === 0 ? "font-medium text-success" : "text-foreground"}>
                  {shippingFee === 0 ? "חינם" : <bdi dir="ltr">₪{SHIPPING_FEE_ILS}</bdi>}
                </span>
              </div>
              <div className="flex justify-between border-t border-hairline pt-2.5 text-base font-medium text-foreground">
                <span>סה״כ משוער (כולל מע״מ)</span>
                <span className="tabular-nums-bidi"><bdi dir="ltr">₪{estimatedGrandTotal.toLocaleString("he-IL")}</bdi></span>
              </div>
            </div>

            <Link
              to="/checkout"
              onClick={() => setOpen(false)}
              className="signature-btn signature-btn-primary w-full"
            >
              להשלמת הזמנה מאובטחת
              <ArrowLeft className="cta-arrow h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="w-full rounded-full py-1.5 text-center text-xs text-muted-foreground hover:text-foreground"
            >
              המשך בגלריה
            </button>
          </footer>
        )}
      </aside>
    </>
  );
}
