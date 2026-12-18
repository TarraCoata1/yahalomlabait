/**
 * Admin portal smoke tests (run externally with Playwright + @axe-core/playwright).
 * Does NOT require adding Playwright to package.json / bun.lock.
 */
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const BASE = process.env.E2E_BASE_URL || "http://localhost:4173";

test.describe("Admin portal guardrails", () => {
  test("/admin-portal enforces noindex, renders login screen, and isolates storefront chrome", async ({ page }) => {
    await page.goto(`${BASE}/admin-portal`, { waitUntil: "networkidle" });

    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots ?? "").toContain("noindex");

    await expect(page.getByRole("heading", { name: /כניסת ניהול/i })).toBeVisible();
    // Storefront floating WhatsApp & cart drawer must NOT mount on admin route
    await expect(page.getByRole("dialog", { name: /עגלת קניות/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /תפריט נגישות/i })).toHaveCount(0);

    const axe = await new AxeBuilder({ page }).analyze();
    const severe = axe.violations.filter((v) => v.impact === "critical" || v.impact === "serious");
    expect(severe).toEqual([]);
  });
});
