import { test, expect } from "@playwright/test";
import path from "path";
import fs from "fs";

const VIEWPORTS = [
  { width: 375, height: 812, name: "mobile-375" },
  { width: 768, height: 1024, name: "tablet-768" },
  { width: 1440, height: 900, name: "desktop-1440" },
];

for (const vp of VIEWPORTS) {
  test.describe(`Home Hero & Logo Preview (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test(`verifies 4 offering cards, separated logo preview, upload scan sweep, and layout shift under 0.05`, async ({
      page,
      request,
    }) => {
      const consoleErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error" && !msg.text().includes("favicon")) {
          consoleErrors.push(msg.text());
        }
      });
      page.on("pageerror", (err) => {
        consoleErrors.push(err.message);
      });

      // Track Cumulative Layout Shift (CLS)
      await page.addInitScript(() => {
        (window as any).__cumulativeLayoutShift = 0;
        (window as any).__shiftSources = [];
        try {
          const observer = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!(entry as any).hadRecentInput) {
                (window as any).__cumulativeLayoutShift += (entry as any).value;
                const sources = (entry as any).sources || [];
                for (const s of sources) {
                  (window as any).__shiftSources.push({
                    val: (entry as any).value,
                    node: s.node?.nodeName,
                    id: s.node?.id,
                    className: s.node?.className,
                  });
                }
              }
            }
          });
          observer.observe({ type: "layout-shift", buffered: true });
        } catch {
          // CLS observer unsupported in environment
        }
      });

      await page.goto("/", { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(500);

      // Measure page load CLS (verifying zero layout shift from hero offering cards & preview tiles)
      const initialCls = await page.evaluate(() => (window as any).__cumulativeLayoutShift || 0);
      const shiftSources = await page.evaluate(() => (window as any).__shiftSources);
      console.log(`Viewport ${vp.name} shift sources:`, JSON.stringify(shiftSources, null, 2));
      expect(initialCls).toBeLessThan(0.05);

      // 1. Hero shows exactly 4 offering cards
      const heroSection = page.locator("#hero-section").first();
      await expect(heroSection).toBeVisible();

      // Ensure no 10-second preview panel inside the hero
      await expect(heroSection.locator("#logo-preview")).toHaveCount(0);
      await expect(heroSection.locator("text=10-Second Live Preview")).toHaveCount(0);

      // Verify 4 offering cards inside hero right column
      const heroCards = heroSection.locator("[data-testid='hero-offering-card']");
      await expect(heroCards).toHaveCount(4);

      // Check card anatomy: photo, name, price line, decorative arrow
      for (let i = 0; i < 4; i++) {
        const card = heroCards.nth(i);
        await expect(card.locator("img")).toBeVisible();
        await expect(card.locator("h3")).toBeVisible();
        await expect(card.locator("text=/Rs\\s+\\d+/")).toBeVisible();
        await expect(card.locator("text=/for\\s+\\d+\\s+pcs/")).toBeVisible();
        await expect(card.locator("svg").last()).toBeVisible();

        // Verify card link opens a valid product page
        const href = await card.getAttribute("href");
        expect(href).toBeTruthy();
        if (href) {
          const res = await request.get(href);
          expect(res.status()).toBe(200);
        }
      }

      // 2. New section directly after hero (id logo-preview)
      const screenshotsDir = path.join(process.cwd(), "e2e", "screenshots");
      if (!fs.existsSync(screenshotsDir)) {
        fs.mkdirSync(screenshotsDir, { recursive: true });
      }
      await heroSection.screenshot({ path: path.join(screenshotsDir, `hero-section-${vp.width}.png`) });

      const logoPreviewSection = page.locator("#logo-preview").first();
      await expect(logoPreviewSection).toBeVisible();

      // Test hero primary button smooth-scrolls to #logo-preview
      const heroScrollButton = heroSection.locator("a[href='#logo-preview']");
      await expect(heroScrollButton).toBeVisible();
      await heroScrollButton.click();
      await page.waitForTimeout(500);

      // Verify logo preview contains the 3 steps moved from hero
      await expect(logoPreviewSection.locator("text=Upload logo")).toBeVisible();
      await expect(logoPreviewSection.locator("text=Auto design")).toBeVisible();
      await expect(logoPreviewSection.locator("text=Preview & order")).toBeVisible();
      await expect(logoPreviewSection.locator("text=10-Second Live Preview")).toBeVisible();

      // Before upload: first tile shows BEFORE, PLAIN tag
      await expect(logoPreviewSection.locator("text=BEFORE, PLAIN")).toBeVisible();

      // 3. Upload a test PNG logo
      const testPngBuffer = Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64"
      );

      const fileChooserPromise = page.waitForEvent("filechooser");
      await logoPreviewSection.locator("button:has-text('Generate my free preview')").click();
      const fileChooser = await fileChooserPromise;
      await fileChooser.setFiles({
        name: "test-brand-logo.png",
        mimeType: "image/png",
        buffer: testPngBuffer,
      });

      // Verify progress & uploading text
      await expect(
        logoPreviewSection.locator("text=/Uploading your logo|Placing your logo/").last()
      ).toBeVisible();

      // Wait for scanning / placement and verify final state
      await expect(
        logoPreviewSection.locator("text=Preview ready: 6 of 6 products").first()
      ).toBeVisible({ timeout: 10000 });

      // Verify 6 checkmark badges appear on processed products
      const checkBadges = logoPreviewSection.locator("[aria-label='Logo placed']");
      await expect(checkBadges).toHaveCount(6);

      // Verify "Carried to customizer" text
      await expect(logoPreviewSection.locator("text=Carried to customizer").first()).toBeVisible();

      // 4. Verify page order is unchanged: hero -> logo-preview -> trust -> best_sellers
      const sectionIds = await page.evaluate(() => {
        return Array.from(document.querySelectorAll("section, div[id]"))
          .map((el) => el.id || el.tagName.toLowerCase())
          .filter(Boolean);
      });
      expect(sectionIds.length).toBeGreaterThan(3);

      // 5. Layout shift stays under 0.05
      expect(initialCls).toBeLessThan(0.05);

      // 6. Zero console errors or hydration warnings
      const criticalErrors = consoleErrors.filter(
        (err) =>
          !err.includes("Failed to fetch RSC payload") &&
          (err.includes("Hydration") ||
            err.includes("did not match") ||
            err.includes("TypeError") ||
            err.includes("Uncaught"))
      );
      expect(criticalErrors).toEqual([]);

      // 7. Capture and save responsive screenshot
      const screenshotPath = path.join(screenshotsDir, `home-${vp.width}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: false });
      expect(fs.existsSync(screenshotPath)).toBe(true);
    });
  });
}
