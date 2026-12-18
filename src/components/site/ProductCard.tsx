import { Link } from "@tanstack/react-router";
import { Plus, Pencil, EyeOff, Eye, Trash2, Heart } from "lucide-react";
import { useState } from "react";
import {
  aspectClass,
  aspectDims,
  artworkTransitionName,
  orientationLabel,
  type Product,
} from "@/lib/catalog";
import { trackAddToCart } from "@/lib/analytics";
import { useCart } from "@/lib/cart";
import { sizesFor, fromPriceFor } from "@/data/pricing";
import { useSession, useIsAdmin } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { EditProductDialog } from "@/components/admin/EditProductDialog";
import { useWishlist } from "@/lib/wishlist";
import { QuickViewDialog } from "@/components/site/QuickViewDialog";

export function ProductCard({ product }: { product: Product }) {
  const add = useCart((s) => s.add);
  const { user } = useSession();
  const { data: isAdmin } = useIsAdmin(user);
  const qc = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [quickView, setQuickView] = useState(false);
  const wishlisted = useWishlist((s) => s.ids.includes(product.id));
  const toggleWish = useWishlist((s) => s.toggle);

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const s = sizesFor(product.orientation)[0];
    add({
      productId: product.id,
      sku: product.sku ?? "",
      name: product.name,
      image: product.image,
      sizeId: s.id,
      sizeLabel: s.label,
      basePrice: s.price,
      screwColor: "silver",
      screwColorLabel: "כסוף",
      withInstallation: false,
      orientation: product.orientation,
      installationFee: 0,
      unitPrice: s.price,
    });
    trackAddToCart({
      sku: product.sku,
      name: product.name,
      orientation: product.orientation,
      sizeId: s.id,
      unitPrice: s.price,
    });
    toast.success(`${product.name} נוספה לעגלה`);
  };

  const stop = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const toggleHidden = async (e: React.MouseEvent) => {
    stop(e);
    const { error } = await supabase
      .from("products")
      .update({ is_hidden: !product.isHidden })
      .eq("id", product.id);
    if (error) return toast.error("שגיאה בעדכון: " + error.message);
    toast.success(product.isHidden ? "המוצר הוצג" : "המוצר הוסתר");
    qc.invalidateQueries({ queryKey: ["products"] });
    qc.invalidateQueries({ queryKey: ["product", product.slug] });
  };

  const deleteProduct = async (e: React.MouseEvent) => {
    stop(e);
    if (!confirm(`למחוק את "${product.name}"? פעולה זו לא ניתנת לביטול.`)) return;
    const { error } = await supabase.from("products").delete().eq("id", product.id);
    if (error) return toast.error("שגיאה במחיקה: " + error.message);
    toast.success("המוצר נמחק");
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const dims = aspectDims(product.displayMode);

  return (
    <>
      <article className="group flex flex-col" data-gallery-card>
        <div
          className={`relative overflow-hidden rounded-2xl border border-hairline bg-gallery-surface p-4 sm:p-5 ${product.isHidden ? "opacity-60" : ""}`}
        >
          <Link
            to="/product/$id"
            params={{ id: product.slug }}
            viewTransition
            className="block rounded-xl focus-visible:outline-2 focus-visible:outline-ring"
          >
            <div
              data-gallery-media
              className={`relative ${aspectClass(product.displayMode)} grid place-items-center overflow-hidden rounded-xl bg-gallery-canvas`}
            >
              <img
                src={product.image}
                alt={`${product.name} — תמונת זכוכית מחוסמת 6 מ״מ${product.style ? ` בסגנון ${product.style}` : ""}`}
                loading="lazy"
                width={dims.width}
                height={dims.height}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                style={{
                  viewTransitionName: artworkTransitionName(product.slug),
                  WebkitUserSelect: "none",
                  userSelect: "none",
                  WebkitTouchCallout: "none",
                } as React.CSSProperties}
                data-gallery-img
                className="h-full w-full object-contain transition-transform duration-[250ms] ease-out group-hover:scale-[1.03]"
              />
            </div>
          </Link>

          {/* Wishlist button — always reachable for touch/keyboard */}
          <button
            type="button"
            onClick={(e) => {
              stop(e);
              toggleWish(product.id);
              toast.success(wishlisted ? "הוסר מהמועדפים" : "נוסף למועדפים");
            }}
            aria-label={wishlisted ? `הסר ${product.name} ממועדפים` : `הוסף ${product.name} למועדפים`}
            aria-pressed={wishlisted}
            className={`absolute top-3 end-3 z-10 grid h-11 w-11 place-items-center rounded-full border transition-colors ${
              wishlisted
                ? "border-copper-deep bg-copper-deep text-gallery-canvas"
                : "border-hairline bg-gallery-elevated/95 text-foreground hover:border-copper-deep hover:text-copper-deep"
            }`}
          >
            <Heart className={`h-4 w-4 ${wishlisted ? "fill-current" : ""}`} aria-hidden="true" />
          </button>

          {product.bestSeller && (
            <span className="absolute top-3 start-3 rounded-full border border-hairline bg-gallery-elevated/95 px-2.5 py-1 text-[11px] font-medium text-foreground">
              נבחר הגלריה
            </span>
          )}

          {product.isHidden && (
            <span className="absolute top-14 end-3 rounded-full border border-hairline bg-gallery-elevated px-2.5 py-1 text-[11px] text-amber-700 dark:text-amber-300">
              מוסתר
            </span>
          )}

          {isAdmin && (
            <div className="absolute bottom-3 end-3 z-10 flex gap-1.5">
              <button
                type="button"
                onClick={(e) => { stop(e); setEditing(true); }}
                aria-label="ערוך מוצר"
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-gallery-elevated text-foreground hover:border-copper-deep"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={toggleHidden}
                aria-label={product.isHidden ? "הצג מוצר" : "הסתר מוצר"}
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-gallery-elevated text-foreground hover:border-copper-deep"
              >
                {product.isHidden ? <Eye className="h-3.5 w-3.5" aria-hidden="true" /> : <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={deleteProduct}
                aria-label="מחק מוצר"
                className="grid h-9 w-9 place-items-center rounded-full border border-hairline bg-gallery-elevated text-destructive hover:border-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Metadata & touch-safe actions below the artwork — never obscure the art */}
        <div className="mt-3.5 flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link to="/product/$id" params={{ id: product.slug }} viewTransition className="hover:text-copper-deep transition-colors">
              <h3 className="truncate font-artwork text-lg font-normal leading-snug text-foreground">
                {product.name}
              </h3>
            </Link>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {product.style ? `${product.style} · ` : ""}
              {orientationLabel(product.orientation)}
            </p>
          </div>
          <div className="shrink-0 text-end">
            <div className="text-[11px] text-muted-foreground">החל מ־</div>
            <div className="tabular-nums-bidi text-sm font-semibold text-foreground">
              <bdi dir="ltr">₪{fromPriceFor(product.orientation).toLocaleString("he-IL")}</bdi>
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center gap-2 border-t border-hairline pt-2.5">
          <button
            type="button"
            onClick={handleQuickAdd}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-hairline bg-transparent px-4 text-xs font-medium text-foreground transition-[color,background-color,border-color,scale] duration-200 ease-out sm:min-h-9 hover:border-obsidian hover:bg-obsidian hover:text-gallery-canvas active:scale-[0.97] dark:hover:border-copper-deep dark:hover:bg-copper-deep dark:hover:text-obsidian"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            הוספה מהירה
          </button>
          <button
            type="button"
            onClick={(e) => { stop(e); setQuickView(true); }}
            aria-label={`מבט מהיר — ${product.name}`}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-full border border-hairline px-4 text-xs text-muted-foreground transition-[color,border-color,scale] duration-200 ease-out sm:min-h-9 hover:border-copper-deep hover:text-foreground active:scale-[0.97]"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            מבט מהיר
          </button>
        </div>
      </article>

      {editing && <EditProductDialog product={product} onClose={() => setEditing(false)} />}
      {quickView && <QuickViewDialog product={product} onClose={() => setQuickView(false)} />}
    </>
  );
}
