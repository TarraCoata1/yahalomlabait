/**
 * Independent Playwright E2E + axe-core verification suite (TarraCoata v1.2 Gates).
 *
 * Run once Playwright & @axe-core/playwright are installed against a built preview:
 *   npx playwright test tests/e2e/storefront.spec.ts
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.env.E2E_BASE_URL || "http://localhost:4173";
const ROUTES = ["/", "/shop", "/shop/square", "/shop/rectangle", "/custom", "/faq", "/accessibility", "/cancel-order", "/guides/glass-art-size-guide"];

for (const vp of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
]) {
  test.describe(`Storefront RTL gates (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    for (const route of ROUTES) {
      test(`${route} has 0 console errors, 0 overflow, 0 serious axe violations`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (e) => errors.push(e.message));
        page.on("console", (m) => {
          if (m.type() === "error") errors.push(m.text());
        });

        await page.goto(`${BASE}${route}`, { waitUntil: "networkidle" });

        // Ensure no floating accessibility overlay widget exists
        await expect(page.getByRole("button", { name: /תפריט נגישות/i })).toHaveCount(0);

        // No horizontal overflow
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
        expect(overflow).toBe(false);

        // Broken images check
        const brokenImgs = await page.evaluate(() =>
          Array.from(document.querySelectorAll("img"))
            .filter((img) => !img.complete || img.naturalWidth === 0)
            .map((img) => img.src),
        );
        expect(brokenImgs).toEqual([]);

        // axe-core audit: 0 critical or serious violations
        const axe = await new AxeBuilder({ page }).analyze();
        const severe = axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
        expect(severe).toEqual([]);

        expect(errors).toEqual([]);
      });
    }
  });
}
