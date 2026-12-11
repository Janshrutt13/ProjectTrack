import { chromium, expect } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
await mkdir("artifacts", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage();
// Verify landing-to-analysis routing without making paid provider requests.
await page.route('**/api/analyze',route=>route.fulfill({status:503,contentType:'application/json',body:JSON.stringify({error:{message:'Browser test: analysis service is offline.'}})}));
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const widths = [1920, 1440, 1280, 1024, 768, 390, 375];
const results = [];
for (const width of widths) {
  await page.setViewportSize({ width, height: 900 });
  await page.goto("http://127.0.0.1:5173/");
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1600);
  const dimensions = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    viewport: innerWidth,
  }));
  assert.ok(
    dimensions.scroll <= dimensions.viewport,
    `Overflow at ${width}: ${JSON.stringify(dimensions)}`,
  );
  await page.screenshot({ path: `artifacts/hero-${width}.png` });
  results.push({ width, overflow: false });
}
await page
  .getByRole("button", { name: "Open navigation", exact: true })
  .click();
await page
  .getByRole("navigation", { name: "Mobile navigation", exact: true })
  .getByRole("link", { name: "FAQ", exact: true })
  .click();
await page
  .getByRole("button", { name: "What is ProjectTrack?", exact: true })
  .click();
assert.equal(
  await page
    .getByRole("button", { name: "What is ProjectTrack?", exact: true })
    .getAttribute("aria-expanded"),
  "true",
);
await page
  .getByRole("button", { name: "What is ProjectTrack?", exact: true })
  .press("Enter");
assert.equal(
  await page
    .getByRole("button", { name: "What is ProjectTrack?", exact: true })
    .getAttribute("aria-expanded"),
  "false",
);
await page
  .getByRole("button", { name: "Switch to dark theme", exact: true })
  .click();
await page.reload();
assert.equal(
  await page.locator("html").evaluate((el) => el.classList.contains("dark")),
  true,
);
await page.screenshot({ path: "artifacts/mobile-dark.png" });
await page
  .getByRole("button", { name: "Switch to light theme", exact: true })
  .click();
await page
  .getByLabel("GitHub repository URL")
  .fill("https://example.com/not/github");
await page.getByLabel("GitHub repository URL").press("Enter");
assert.equal(await page.getByRole("alert").count(), 1);
await page.getByLabel("GitHub repository URL").fill("openai/openai-node");
await page.getByLabel("GitHub repository URL").press("Enter");
await page.waitForURL("**/analyze?repo=*");
await expect(page.getByRole('heading',{name:'Let’s get you unstuck.'})).toBeVisible();
await page.reload();
await expect(page.getByText("https://github.com/openai/openai-node", { exact: true })).toBeVisible();
await page.screenshot({ path: "artifacts/analysis-mobile.png" });
await page.goto("http://127.0.0.1:5173/");
await page.setViewportSize({ width: 1440, height: 1000 });
for (const name of ["How it works", "Features", "FAQ"]) {
  await page
    .getByRole("navigation", { name: "Main navigation", exact: true })
    .getByRole("link", { name, exact: true })
    .click();
  await page.waitForTimeout(1500);
  const id = name === "How it works" ? "how-it-works" : name.toLowerCase();
  const top = await page
    .locator(`#${id}`)
    .evaluate((el) => el.getBoundingClientRect().top);
  assert.ok(top >= 0 && top < 180, `Navigation ${name}: ${top}`);
  await page.screenshot({ path: `artifacts/${id}-desktop.png` });
}
await page
  .getByRole("button", { name: "Analyze your repository", exact: true })
  .click();
assert.equal(
  await page
    .getByLabel("GitHub repository URL")
    .evaluate((el) => el === document.activeElement),
  true,
);
await page.waitForTimeout(1500);
await page
  .getByRole("button", { name: "Switch to dark theme", exact: true })
  .click();
await page.waitForTimeout(300);
await page.screenshot({ path: "artifacts/hero-dark-desktop.png" });
await page
  .getByRole("button", { name: "Switch to light theme", exact: true })
  .click();
await page.emulateMedia({ reducedMotion: "reduce" });
await page.reload();
await page.waitForTimeout(200);
assert.equal(
  await page.locator("html").evaluate((el) => el.classList.contains("lenis")),
  false,
);
assert.equal(
  await page
    .locator(".flow-packets")
    .first()
    .evaluate((el) => getComputedStyle(el).display),
  "none",
);
await page.keyboard.press("Tab");
assert.equal(
  await page.evaluate(() => document.activeElement?.textContent),
  "Skip to content",
);
await page.screenshot({ path: "artifacts/reduced-motion-keyboard.png" });
assert.deepEqual(errors, []);
await writeFile(
  "artifacts/browser-results.json",
  JSON.stringify(
    {
      results,
      checks: [
        "mobile menu",
        "FAQ mouse and keyboard",
        "theme persistence",
        "invalid input",
        "valid shorthand and route navigation",
        "route reload",
        "all desktop navigation links",
        "CTA input focus",
        "reduced motion",
        "keyboard skip link",
      ],
      errors,
    },
    null,
    2,
  ),
);
await browser.close();
console.log(
  "Browser checks passed at all seven widths. Screenshots saved in artifacts/.",
);
