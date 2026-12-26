import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const ready = async (page: Page, path = "") => {
  await page.goto(path);
  await expect(page.locator('.city[data-state="ready"][data-at]')).toBeVisible();
};
const at = async (page: Page) => ((await page.locator(".city").getAttribute("data-at")) ?? "0,0").split(",").map(Number);
const lens = (page: Page) => page.locator(".city").evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue("--lens-r")));

test("walks with the keyboard", async ({ page, isMobile }) => {
  test.skip(isMobile);
  await ready(page);
  const [, z] = await at(page);
  await page.keyboard.down("KeyW");
  await expect.poll(async () => (await at(page))[1]).toBeLessThan(z - 3);
  await page.keyboard.up("KeyW");
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test("walks with the touch stick", async ({ page, isMobile }) => {
  test.skip(!isMobile);
  await ready(page);
  const [, z] = await at(page);
  const b = (await page.getByTestId("stick").boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + 5);
  await expect.poll(async () => (await at(page))[1]).toBeLessThan(z - 3);
  await page.mouse.up();
});

for (const name of ["Story", "Projects", "Notes", "Contact"]) {
  test(`walking to ${name} opens that section`, async ({ page, isMobile }) => {
    await ready(page);
    // On a phone some signs start off screen, so this asks the button directly.
    await page.getByRole("button", { name: `Walk to ${name}`, includeHidden: true }).evaluate((b: HTMLElement) => b.click());
    const open = page.getByRole("button", { name: `Open ${name}` });
    await expect(open).toBeVisible({ timeout: process.env.CI ? 80_000 : 40_000 });
    if (isMobile) await open.tap();
    else await page.keyboard.press("Enter");
    await expect(page.locator(`#${name.toLowerCase()}`)).toBeFocused();
    await expect(page.locator(`#${name.toLowerCase()} h2`)).toBeInViewport();
  });
}

test("the resting lens leaves the intro readable", async ({ page }) => {
  await ready(page);
  const gap = () =>
    page.locator(".city").evaluate((e) => {
      const css = (n: string) => parseFloat(getComputedStyle(e).getPropertyValue(n));
      const p = e.querySelector<HTMLElement>(".city-copy p")!;
      const r = css("--lens-r");
      if (r < 50) return -1; // still opening
      return Math.max(css("--lens-x") - r - (p.offsetLeft + p.offsetWidth), css("--lens-y") - r - (p.offsetTop + p.offsetHeight));
    });
  await expect.poll(gap).toBeGreaterThan(0);
});

test("the lens follows the mouse, and the switch opens it fully", async ({ page, isMobile }) => {
  await ready(page);
  if (!isMobile) {
    await page.mouse.move(400, 500);
    await expect.poll(() => page.locator(".city").evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue("--lens-x")))).toBeLessThan(410);
  }
  const small = await lens(page);
  await page.getByRole("button", { name: "See me off duty" }).click();
  await expect.poll(() => lens(page)).toBeGreaterThan(small * 3);
  await page.getByRole("button", { name: "Back to work" }).click();
  await expect.poll(() => lens(page)).toBeLessThan(small * 1.5);
});

test("the rep counter counts one rep, by button and by slider", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("#projects");
  await page.locator(".reps").scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "Do a rep" }).click();
  await expect(page.getByTestId("reps")).toHaveText("1");
  const slider = page.getByLabel("Lift the weight");
  await expect(slider).toHaveValue("0");
  await page.waitForTimeout(800);
  await slider.press("End");
  await expect(page.getByTestId("reps")).toHaveText("2");
  await page.getByRole("button", { name: "Reset" }).click();
  await expect(page.getByTestId("reps")).toHaveText("0");
});

test("dragging the weight bends the arm", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("#projects");
  const arm = page.locator(".arm svg");
  await arm.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const b = (await arm.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.85);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.62, b.y + b.height * 0.15, { steps: 6 });
  await page.mouse.up();
  expect(Number(await page.getByLabel("Lift the weight").inputValue())).toBeGreaterThan(90);
});

test("the menu works from a project page", async ({ page }) => {
  await page.goto("projects/fitness-companion/");
  await expect(page.getByRole("heading", { name: "My role" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Contact" }).click();
  await expect(page.locator("#contact h2")).toBeInViewport();
});

test("still works without 3D", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("");
  await expect(page.locator('.city[data-state="failed"]')).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Prithika" })).toBeVisible();
  await page.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(page.locator("#projects h2")).toBeInViewport();
});

for (const path of ["", "projects/fitness-companion/", "projects/rec-system/"]) {
  test(`no accessibility problems, errors or sideways scroll: /${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => r.status() >= 400 && errors.push(r.url()));
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (path) await page.goto(path);
    else await ready(page);
    expect((await new AxeBuilder({ page: page as never }).analyze()).violations.map((v) => [v.id, v.nodes.map((n) => n.html)])).toEqual([]);
    const width = page.viewportSize()!.width;
    for (const w of [320, width, 1920]) {
      await page.setViewportSize({ width: w, height: 800 });
      const wide = await page.evaluate(() =>
        [...document.querySelectorAll("header *, main > :not(.city) *")].filter((e) => !e.closest("svg") && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.outerHTML.slice(0, 80)),
      );
      expect(wide, `at ${w}px`).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}
