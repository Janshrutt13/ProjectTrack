import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
try {
  for (const width of [1440, 768, 375]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("http://127.0.0.1:5173/");
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1200);
    const menu = page.getByRole("navigation", {
      name: "How it works shortcuts",
    });
    await menu.scrollIntoViewIfNeeded();
    await expect(menu).toBeVisible();
    for (const [index, label] of [
      "Enter your repository",
      "Discover the architecture",
      "Learn and master",
    ].entries()) {
      const link = menu.getByRole("link", { name: label, exact: true });
      await menu.scrollIntoViewIfNeeded();
      await page.waitForTimeout(350);
      await link.click();
      await expect
        .poll(
          async () =>
            Math.abs(
              (await page
                .locator(`#step-${index}`)
                .evaluate((el) => el.getBoundingClientRect().top)) - 110,
            ),
          { timeout: 8000 },
        )
        .toBeLessThan(5);
      await expect(link).toHaveAttribute("aria-current", "step");
    }
    await menu.scrollIntoViewIfNeeded();
    const toggle = menu.getByRole("button", {
      name: "How it works",
      exact: true,
    });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(menu.getByRole("link")).toHaveCount(0);
    await toggle.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("link")).toHaveCount(3);
    await page.waitForTimeout(400);
    await page.screenshot({ path: `artifacts/branched-menu-${width}.png` });
    if (
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      )
    )
      throw new Error(`Overflow at ${width}`);
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  const menu = page.getByRole("navigation", { name: "How it works shortcuts" });
  await menu
    .getByRole("link", { name: "Discover the architecture", exact: true })
    .click();
  await expect(
    menu.getByRole("link", { name: "Discover the architecture", exact: true }),
  ).toHaveAttribute("aria-current", "step");
  if (errors.length) throw new Error(errors.join("\n"));
  console.log(
    "Branched menu passed: desktop, tablet, mobile, all stage links, scroll synchronization, collapse, keyboard, reduced motion, no overflow or page errors.",
  );
} finally {
  await browser.close();
}
