import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  BRAND_INFO,
  CUSTOM_SURCHARGE_ILS,
  FREE_SHIPPING_THRESHOLD_ILS,
  INSTALLATION_LARGE_ILS,
  INSTALLATION_STANDARD_ILS,
  ISRAEL_VAT_RATE,
  RECT_SIZES,
  SHIPPING_FEE_ILS,
  SQUARE_SIZES,
  calculateShippingFee,
  customUnitPrice,
  findSize,
  installationFee,
  remainingForFreeShipping,
} from "./pricing.ts";
import { resolveRedirectTarget } from "./redirects.ts";

describe("pricing SSOT & consistency rules", () => {
  it("uses Israeli 18% VAT rate and branded domain email", () => {
    assert.equal(ISRAEL_VAT_RATE, 0.18);
    assert.equal(BRAND_INFO.email, "info@yahalom-la-bait.com");
  });

  it("matches installation fees (₪300 <= 70x100, ₪420 > 70x100)", () => {
    assert.equal(installationFee({ w: 15, h: 20 }), INSTALLATION_STANDARD_ILS);
    assert.equal(installationFee({ w: 70, h: 100 }), INSTALLATION_STANDARD_ILS);
    assert.equal(installationFee({ w: 70, h: 70 }), INSTALLATION_STANDARD_ILS);
    assert.equal(installationFee({ w: 80, h: 80 }), INSTALLATION_LARGE_ILS);
    assert.equal(installationFee({ w: 100, h: 100 }), INSTALLATION_LARGE_ILS);
    assert.equal(installationFee({ w: 80, h: 120 }), INSTALLATION_LARGE_ILS);
    assert.equal(installationFee({ w: 60, h: 120 }), INSTALLATION_LARGE_ILS);
    assert.equal(INSTALLATION_STANDARD_ILS, 300);
    assert.equal(INSTALLATION_LARGE_ILS, 420);
  });

  it("charges ₪59 shipping below ₪1,800 and free at >= ₪1,800 or pickup", () => {
    assert.equal(SHIPPING_FEE_ILS, 59);
    assert.equal(FREE_SHIPPING_THRESHOLD_ILS, 1800);
    assert.equal(calculateShippingFee(1799, "shipping"), 59);
    assert.equal(calculateShippingFee(1800, "shipping"), 0);
    assert.equal(calculateShippingFee(2400, "shipping"), 0);
    assert.equal(calculateShippingFee(300, "pickup"), 0);
    assert.equal(remainingForFreeShipping(420), 1380);
    assert.equal(remainingForFreeShipping(1800), 0);
  });

  it("applies transparent custom print surcharge matching DB migration", () => {
    const s = findSize("rectangle", "15x20");
    assert.ok(s);
    assert.equal(CUSTOM_SURCHARGE_ILS, 900);
    assert.equal(customUnitPrice(s), 1200);
  });

  it("keeps llms.txt and llms-full.txt free of stale pricing and unshown warranty claims", () => {
    const llms = readFileSync(resolve("public/llms.txt"), "utf8");
    const full = readFileSync(resolve("public/llms-full.txt"), "utf8");
    for (const content of [llms, full]) {
      assert.ok(content.includes("info@yahalom-la-bait.com"));
      assert.ok(content.includes("₪59"));
      assert.ok(content.includes("₪1,800"));
      assert.ok(content.includes("₪300"));
      assert.ok(content.includes("₪420"));
      assert.ok(!content.includes("₪250"));
      assert.ok(!content.includes("₪350"));
      assert.ok(!content.includes("₪49"));
      assert.ok(!content.includes("5 שנים"));
      assert.ok(!content.includes("תלייה סמויה"));
    }
  });

  it("keeps the guest-checkout Edge Function price tables identical to RECT_SIZES / SQUARE_SIZES", () => {
    const fn = readFileSync(resolve("supabase/functions/guest-checkout/index.ts"), "utf8");
    const table = (name: string) =>
      [...(fn.split(`const ${name}`)[1]?.split("};")[0] ?? "").matchAll(/"(\d+x\d+)": \{ w: (\d+), h: (\d+), price: (\d+) \}/g)]
        .map(([, id, w, h, price]) => ({ id, w: +w, h: +h, price: +price }));
    const ssot = (sizes: typeof RECT_SIZES) => sizes.map(({ id, w, h, price }) => ({ id, w, h, price }));
    assert.deepEqual(table("RECT_PRICE"), ssot(RECT_SIZES));
    assert.deepEqual(table("SQUARE_PRICE"), ssot(SQUARE_SIZES));
  });

  it("normalizes trailing hyphens/underscores on legacy product slugs", () => {
    assert.equal(resolveRedirectTarget("/product/item-15nc8s_"), "/product/item-15nc8s");
    assert.equal(resolveRedirectTarget("/product/item-15nc8s-"), "/product/item-15nc8s");
    assert.equal(resolveRedirectTarget("/shop/all"), "/shop");
    assert.equal(resolveRedirectTarget("/product/clean-slug"), null);
  });
});
