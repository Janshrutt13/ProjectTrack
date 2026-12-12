import { chromium, expect as baseExpect } from "@playwright/test";
import { readFile, mkdir, writeFile } from "node:fs/promises";
const expect = baseExpect.configure({ timeout: 30000 });
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const home = "http://127.0.0.1:5173";
const errors = [],
  apiCalls = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.route(
  /\/api\/|api\.github\.com|generativelanguage\.googleapis\.com/,
  (route) => {
    apiCalls.push(route.request().url());
    return route.abort();
  },
);
async function section(name) {
  await page
    .getByRole("complementary", { name: "Workspace navigation", exact: true })
    .getByRole("button", { name, exact: true })
    .click();
}
async function saved(key) {
  return page.evaluate(async (key) => {
    const { loadLocal } = await import("/src/services/localStorage.ts");
    return loadLocal(key === "demo");
  }, key);
}
try {
  await mkdir("artifacts", { recursive: true });
  await page.goto(home);
  await expect(page.locator(".nav-cta")).toHaveText("Try a demo");
  await expect(page.locator("#repository")).toBeVisible();
  await expect(
    page
      .locator("main")
      .getByRole("button", { name: /Analyze/ })
      .first(),
  ).toBeVisible();
  // Seed a separate real analysis and an in-memory selection before visiting demo.
  const real = JSON.parse(
    await readFile("public/fixtures/field-notes.json", "utf8"),
  );
  real.fixture = false;
  real.repository = "https://github.com/test/project";
  real.learningProgress.studied = [real.learningModules[0].id];
  await page.evaluate(async (bundle) => {
    const { useWorkspace } = await import("/src/store/workspace.ts");
    const { saveLocal } = await import("/src/services/localStorage.ts");
    useWorkspace.getState().setBundle(bundle);
    useWorkspace.getState().navigate("resources");
    await saveLocal(bundle);
  }, real);
  await page.locator(".nav-cta").click();
  await expect(page).toHaveURL(home + "/analyze/demo");
  await expect(page.locator(".fixture-banner")).toContainText(
    "pre-analyzed example",
  );
  await expect(page.locator(".sidebar-progress strong")).toContainText("0 /");
  await section("Code explorer");
  await page
    .getByText("Explore prewritten explanation", { exact: true })
    .click();
  await expect(page.locator(".ai-result[open]")).toContainText(
    "Practice scenario:",
  );
  await section("Learning path");
  await page
    .getByRole("button", { name: "Mark as studied", exact: true })
    .click();
  await section("Assessments");
  const written = real.assessmentQuestions.find((q) => !q.options.length);
  await page
    .locator(".question-list button")
    .filter({ hasText: written.prompt })
    .click();
  await page
    .getByLabel("Your reasoning")
    .fill("I would trace the caller and inspect the failure boundary.");
  await page
    .getByRole("button", { name: "Save and show reference answer" })
    .click();
  await expect(page.locator(".assessment-feedback")).toContainText(
    "not graded",
  );
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page.getByRole("checkbox").check();
  await expect.poll(() => saved("demo")).not.toBeNull();
  expect(await saved("current")).toEqual(real);
  const downloadWait = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download complete JSON" }).click();
  expect((await downloadWait).suggestedFilename()).toBe(
    "projecttrack-demo-example.json",
  );
  await page.getByRole("link", { name: "Analyze your repository" }).click();
  await expect(page.locator("#repository")).toBeFocused();
  const preserved = await page.evaluate(async () => {
    const { useWorkspace } = await import("/src/store/workspace.ts");
    const s = useWorkspace.getState();
    return { bundle: s.bundle, section: s.section };
  });
  expect(preserved).toEqual({ bundle: real, section: "resources" });
  await page.locator(".nav-cta").click();
  await expect(page.locator(".sidebar-progress strong")).toContainText("1 /");
  await page.reload();
  await expect(page.locator(".fixture-banner")).toBeVisible();
  await expect(page.locator(".sidebar-progress strong")).toContainText("1 /");
  await page.getByRole("button", { name: "Export", exact: true }).click();
  await page
    .getByRole("button", { name: "Clear local analysis and progress" })
    .click();
  await expect.poll(() => saved("demo")).toBeNull();
  expect(await saved("current")).toEqual(real);
  await page.goto(home + "/analyze/demo");
  await expect(page.locator(".fixture-banner")).toBeVisible();
  for (const width of [1440, 768, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ["dark", "light"]) {
      const toggle = page.getByRole("button", {
        name: `Switch to ${theme} theme`,
        exact: true,
      });
      if (await toggle.isVisible()) await toggle.click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(page.locator(".fixture-banner")).toBeVisible();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({ path: `artifacts/demo-${width}-${theme}.png` });
    }
  }
  expect(apiCalls).toEqual([]);
  // A deliberate real submission leaves demo mode and uses the normal API path.
  // Fulfill it locally so this regression test never scans GitHub or uses AI.
  await page.route("**/api/analyze", (route) => route.fulfill({
    status: 200, contentType: "text/event-stream",
    body: `event: complete\ndata: ${JSON.stringify(real)}\n\n`,
  }));
  await page.getByRole("link", { name: "Analyze your repository" }).click();
  await expect(page.locator(".final-cta button")).toHaveText("Analyze your repository");
  await page.locator("#repository").fill("test/project");
  await page.locator(".repository-form button[type=submit]").click();
  await expect(page.locator(".workspace-status")).toHaveText("Analysis ready");
  await expect(page.locator(".fixture-banner")).toHaveCount(0);
  expect(errors).toEqual([]);
  await writeFile(
    "artifacts/demo-results.json",
    JSON.stringify(
      {
        passed: true,
        apiCalls,
        errors,
        checks: [
          "navbar",
          "offline references",
          "written self-review",
          "memory isolation",
          "storage isolation",
          "refresh",
          "export label",
          "focused CTA",
          "responsive themes",
          "real submission exits demo (mocked API)",
        ],
      },
      null,
      2,
    ),
  );
  console.log(
    "Demo checks passed: offline behavior, state isolation, reference answers, export, refresh, responsive themes.",
  );
} finally {
  await browser.close();
}
