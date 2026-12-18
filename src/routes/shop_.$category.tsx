import { createFileRoute, notFound } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { categoriesQuery, isPublicCategory, productsQuery } from "@/lib/catalog";
import { breadcrumbSchema, canonicalLink, localizedMeta } from "@/lib/seo";
import { ShopCatalogView } from "./shop";

export const Route = createFileRoute("/shop_/$category")({
  loader: async ({ params, context }) => {
    const [categories, products] = await Promise.all([
      context.queryClient.ensureQueryData(categoriesQuery),
      context.queryClient.ensureQueryData(productsQuery),
    ]);
    const match = categories.find((c) => c.slug === params.category && isPublicCategory(c));
    if (!match) throw notFound();
    return { category: match, count: products.filter((p) => !p.isHidden && p.categorySlug === match.slug).length };
  },
  head: ({ loaderData, params }) => {
    if (!loaderData?.category) {
      return { meta: [{ title: "קולקציה לא נמצאה | יהלום לבית" }, { name: "robots", content: "noindex" }] };
    }
    const c = loaderData.category;
    const path = `/shop/${params.category}`;
    const title = `${c.name} | תמונות זכוכית מחוסמת — יהלום לבית`;
    const description =
      c.tagline || `גלו את קולקציית ${c.name} של יהלום לבית — הדפסת UV ישירה על זכוכית מחוסמת אקסטרה קליר 6 מ״מ.`;
    return {
      meta: localizedMeta({ title, description, path, image: c.image || undefined }),
      links: canonicalLink(path),
      scripts: [
        breadcrumbSchema([
          { name: "בית", path: "/" },
          { name: "קטלוג", path: "/shop" },
          { name: c.name, path },
        ]),
      ],
    };
  },
  component: CategoryShopPage,
});

function CategoryShopPage() {
  const { category } = Route.useParams();
  const { data: categories } = useSuspenseQuery(categoriesQuery);
  const { data: products } = useSuspenseQuery(productsQuery);
  const [orient, setOrient] = useState<"all" | "square" | "rectangle">("all");
  const [sort, setSort] = useState<"featured" | "price-asc" | "price-desc" | "newest" | "title-asc">("featured");

  return (
    <ShopCatalogView
      categories={categories}
      products={products}
      cat={category}
      orient={orient}
      sort={sort}
      onSearchChange={(patch) => {
        if (patch.orient) setOrient(patch.orient);
        if (patch.sort) setSort(patch.sort);
      }}
    />
  );
}
