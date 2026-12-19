import { test, expect } from "@playwright/test";

test("LF storefront loads and shows the catch", async ({ page }) => {
  await page.goto("/lf");
  await expect(page).toHaveTitle(/Lake Fresh/i);
  await expect(page.getByRole("link", { name: /the catch/i }).first()).toBeVisible();
});

test("LF checkout supports guests with an empty cart", async ({ page }) => {
  await page.goto("/lf/checkout");
  await expect(page.locator("body")).toBeVisible();
  await expect(page).not.toHaveURL(/auth/);
});

test("LF admin redirects unauthenticated users to sign in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/auth/);
});

// SB mobile QA: compact 320–390px viewports must not scroll sideways.
const sbRoutes = ["/", "/shop", "/product/sb-vest-002", "/checkout", "/faq"];
for (const route of sbRoutes) {
  for (const width of [320, 375, 390]) {
    test(`SB ${route} has no horizontal overflow at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 780 });
      await page.goto(route);
      await expect(page.locator("body")).toBeVisible();
      const size = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(size.scrollWidth).toBeLessThanOrEqual(size.clientWidth + 1);
    });
  }
}

test("SB home shows real buying mechanisms on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto("/");
  await expect(page.getByText(/paychangu/i).first()).toBeVisible();
  await expect(page.getByText(/whatsapp/i).first()).toBeVisible();
});
