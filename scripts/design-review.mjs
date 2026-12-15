import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const phase = process.argv[2] === "before" ? "before" : "after";
const dir = "artifacts/design/" + phase;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({ channel: "chrome" });
try {
  const measures = [];
  for (const width of [1920, 1440, 1280, 1024, 768, 390, 375]) {
    const page = await browser.newPage({
      viewport: { width, height: 900 },
      reducedMotion: "reduce",
    });
    await page.goto("http://127.0.0.1:5173/", {
      waitUntil: "domcontentloaded",
    });
    await page.locator("h1").waitFor();
    await page.evaluate(() => document.fonts.ready);
    if (phase === "after") {
      const staleCopy =
        /phase\s*(?:1|one)\b|in this preview|not yet available/i;
      assert.doesNotMatch(await page.locator(".cover").innerText(), staleCopy);
      for (const question of await page.locator(".faq-trigger").all()) {
        await question.click();
        assert.doesNotMatch(await page.locator("#faq").innerText(), staleCopy);
        await question.click();
      }
      const storage = page.getByRole("button", {
        name: "Storage",
        exact: true,
      });
      await storage.focus();
      await storage.press("Enter");
      assert.match(
        await page.locator(".cutaway p").innerText(),
        /Prisma client/,
      );
      await page
        .getByRole("button", { name: "Interface", exact: true })
        .click();
      await page
        .getByRole("button", { name: "Source files", exact: true })
        .click();
      assert.match(
        await page.locator(".trace-sheet ol").innerText(),
        /notes.service.ts/,
      );
      await page
        .getByRole("button", { name: "Request path", exact: true })
        .click();
      await page.evaluate(() => window.scrollTo(0, 0));
    }
    for (const theme of ["light", "dark"]) {
      if (theme === "dark")
        await page
          .getByRole("button", { name: "Switch to dark theme" })
          .click();
      await page.screenshot({
        path: dir + "/" + width + "-" + theme + ".png",
        fullPage: true,
      });
    }
    measures.push(
      await page.evaluate(() => ({
        width: innerWidth,
        overflow: document.documentElement.scrollWidth - innerWidth,
        firstContentfulPaint: performance.getEntriesByName(
          "first-contentful-paint",
        )[0]?.startTime,
        inputBottom: document
          .querySelector("#repository")
          .getBoundingClientRect().bottom,
      })),
    );
    await page.close();
  }
  assert.ok(measures.every((m) => m.overflow === 0));
  await writeFile(dir + "/render.json", JSON.stringify(measures, null, 2));
  console.log(measures);
} finally {
  await browser.close();
}
