import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const calm = (page: Page) => page.emulateMedia({ reducedMotion: "reduce" });

test("the hero says who, what and where within one screen", async ({ page }) => {
  await calm(page);
  await page.goto("");
  await expect(page.getByRole("heading", { level: 1, name: "PRITHIKASHRI KANNAN" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByText("AI engineer building things real people use.")).toBeInViewport({ ratio: 1 });
  for (const name of ["See projects", "Live demo", "Contact"]) await expect(page.locator(".hero").getByRole("link", { name })).toBeInViewport({ ratio: 1 });
});

test("the boot plays once per visit and any key skips it", async ({ page }) => {
  // Freeze the overlay so the skip is what closes it, not the clock.
  await page.addInitScript(() => document.addEventListener("DOMContentLoaded", () => document.head.insertAdjacentHTML("beforeend", "<style>.boot{animation-duration:60s!important}</style>")));
  await page.goto("");
  await expect(page.locator(".boot")).toBeVisible();
  await expect(page.locator("#story-title")).toBeAttached();
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("x");
  await expect(page.locator(".boot")).toBeHidden();
  await page.reload();
  await expect(page.locator(".boot")).toBeHidden();
});

test("the chrome lettering draws, and plain text stands in without it", async ({ page, context }) => {
  await calm(page);
  await page.goto("");
  await expect(page.locator(".chrome[data-ready]")).toBeVisible();
  const other = await context.newPage();
  await other.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await other.goto("");
  await other.waitForLoadState("networkidle");
  await expect(other.locator(".chrome[data-ready]")).toHaveCount(0);
  await expect(other.getByRole("heading", { level: 1, name: "PRITHIKASHRI KANNAN" })).toBeVisible();
});

test("recruiter mode strips the effects, keeps the content and is remembered", async ({ page, isMobile }) => {
  await calm(page);
  await page.goto("");
  const flip = async () => {
    if (isMobile) await page.getByRole("button", { name: "PRI", exact: true }).click();
    await page.getByRole("button", { name: /Recruiter mode/ }).click();
  };
  await flip();
  await expect(page.locator(".marquee")).toBeHidden();
  await expect(page.locator(".bar").first()).toBeHidden();
  await page.reload();
  await expect(page.locator(".marquee")).toBeHidden();
  for (const h of ["AI engineer at Toku", "Fitness Companion", "Distributed Recommendation System", "Notes"]) await expect(page.getByRole("heading", { name: h })).toBeVisible();
  await flip();
  await expect(page.locator(".marquee")).toBeVisible();
});

test("windows minimise, close and come back", async ({ page }) => {
  await calm(page);
  await page.goto("");
  const title = page.getByRole("heading", { name: "Notes" });
  await page.getByRole("button", { name: "Minimise notes.doc" }).click();
  await expect(title).toBeHidden();
  await page.getByRole("button", { name: "Minimise notes.doc" }).click();
  await expect(title).toBeVisible();
  await page.getByRole("button", { name: "Close notes.doc" }).click();
  await expect(page.getByRole("button", { name: "Open notes.doc again" })).toBeFocused();
  await page.getByRole("navigation", { name: "Windows" }).getByRole("link", { name: "notes.doc" }).click();
  await expect(title).toBeInViewport();
});

test("windows drag, stay on the screen, and maximise on double click", async ({ page, isMobile }) => {
  test.skip(isMobile, "phones stack the windows");
  await calm(page);
  await page.goto("#story");
  const win = page.locator("#story .win");
  const bar = page.locator("#story .bar-title");
  await win.scrollIntoViewIfNeeded();
  const a = (await win.boundingBox())!;
  const b = (await bar.boundingBox())!;
  await page.mouse.move(b.x + 40, b.y + 8);
  await page.mouse.down();
  await page.mouse.move(b.x + 100, b.y + 48, { steps: 4 });
  await expect.poll(async () => Math.round((await win.boundingBox())!.x - a.x)).toBe(60);
  await page.mouse.move(5000, b.y + 48, { steps: 4 });
  await page.mouse.up();
  const c = (await win.boundingBox())!;
  expect(c.x + c.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  await bar.dblclick();
  await expect.poll(async () => (await win.boundingBox())!.width).toBeGreaterThan(a.width * 1.3);
});

test("the start menu opens, closes with Escape, and shuts down into the other theme", async ({ page }) => {
  await calm(page);
  await page.goto("");
  const start = page.getByRole("button", { name: "PRI", exact: true });
  await start.click();
  await expect(page.locator("#start-menu")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#start-menu")).toBeHidden();
  await expect(start).toBeFocused();
  await start.click();
  await page.getByRole("button", { name: "Shut down" }).click();
  await page.getByRole("button", { name: "Restart" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("the taskbar follows the scroll and tells the time", async ({ page }) => {
  await calm(page);
  await page.goto("");
  await expect(page.locator(".clock")).toHaveText(/\d\d:\d\d/);
  await page.locator("#demo").scrollIntoViewIfNeeded();
  await page.getByRole("navigation", { name: "Windows" }).getByRole("link", { name: "rep_counter.exe" }).click();
  await expect(page.getByRole("navigation", { name: "Windows" }).getByRole("link", { name: "rep_counter.exe" })).toHaveAttribute("aria-current", "true");
});

test("reduced motion stops the marquee, the sparkles and the boot", async ({ page }) => {
  await calm(page);
  await page.goto("");
  await expect(page.locator(".boot")).toBeHidden();
  await page.waitForTimeout(500);
  expect(await page.locator(".marquee > div").evaluate((e) => e.style.transform)).toBe("");
  await expect(page.locator(".sparkles")).toHaveCount(0);
});

test("windows launch on arrival, and the project steps light up", async ({ page }) => {
  await page.goto("");
  const win = page.locator(".card .win").first();
  await expect(win).toHaveAttribute("data-waiting", "");
  await expect(win).toHaveCSS("opacity", "0");
  await page.locator(".flow").first().evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
  await expect(win).not.toHaveAttribute("data-waiting", "");
  await expect(win).toHaveCSS("opacity", "1");
  await expect(page.locator(".flow").first()).toHaveAttribute("data-run", "");
});

test("nothing below the fold stays hidden when a link jumps past it", async ({ page }) => {
  await page.goto("#contact");
  await expect(page.getByRole("button", { name: "Sign the guestbook" })).toBeVisible();
  await expect(page.locator("#contact .win")).toHaveCSS("opacity", "1");
  await page.locator("#story").evaluate((e) => e.scrollIntoView({ behavior: "instant" }));
  await expect(page.locator("#story .win")).toHaveCSS("opacity", "1");
});

test("the guestbook hands the message to email", async ({ page }) => {
  await calm(page);
  await page.goto("#contact");
  await page.getByLabel("Your name").fill("Ada");
  await page.getByLabel("Your message").fill("Hello & welcome");
  const session = await page.context().newCDPSession(page);
  await session.send("Page.enable");
  const link = new Promise<string>((done) => session.on("Page.frameRequestedNavigation", (e) => done(e.url)));
  await page.getByRole("button", { name: "Sign the guestbook" }).click();
  const url = await link;
  expect(url).toContain("mailto:");
  expect(decodeURIComponent(url)).toContain("hello from Ada");
  expect(url).toContain("Hello%20%26%20welcome");
});

test("the cookie runs out and another gets baked", async ({ page }) => {
  await calm(page);
  await page.goto("");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Take a bite" }).click();
  await page.getByRole("button", { name: "Bake another" }).click();
  await expect(page.getByRole("button", { name: "Take a bite" })).toBeVisible();
  await page.getByRole("button", { name: "Travel" }).click();
  await expect(page.getByRole("button", { name: "Take off" })).toBeVisible();
});

test("the rep counter counts one rep, by button and by slider", async ({ page }) => {
  await calm(page);
  await page.goto("#demo");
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
  await calm(page);
  await page.goto("#demo");
  const arm = page.locator(".arm svg");
  await arm.evaluate((e) => e.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(500);
  const b = (await arm.boundingBox())!;
  await page.mouse.move(b.x + b.width * 0.5, b.y + b.height * 0.85);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.62, b.y + b.height * 0.15, { steps: 6 });
  await page.mouse.up();
  expect(Number(await page.getByLabel("Lift the weight").inputValue())).toBeGreaterThan(90);
});

test("the menu works from a project page", async ({ page }) => {
  await calm(page);
  await page.goto("projects/fitness-companion/");
  await expect(page.getByRole("heading", { name: "My role" })).toBeVisible();
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Contact" }).click();
  await expect(page.locator("#contact h2")).toBeInViewport();
});

test("the keyboard reaches everything, with a visible focus ring", async ({ page }) => {
  await calm(page);
  await page.goto("");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  const unmarked: string[] = [];
  const total = await page.locator("a:visible, button:visible, input:visible, textarea:visible").count();
  const seen = new Set<string>();
  for (let i = 0; i < total + 2; i++) {
    const now = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement;
      return { key: `${e.tagName} ${e.getAttribute("aria-label") ?? e.textContent} ${e.closest("nav, section, footer, .hero")?.className}`, ring: getComputedStyle(e).outlineStyle };
    });
    seen.add(now.key);
    if (now.ring === "none" && !now.key.startsWith("BODY")) unmarked.push(now.key);
    await page.keyboard.press("Tab");
  }
  expect(unmarked).toEqual([]);
  expect([...seen].some((k) => k.includes("Sign the guestbook"))).toBe(true);
  expect([...seen].some((k) => k.includes("Minimise story.txt"))).toBe(true);
});

for (const [path, look] of [["", "dark"], ["", "light"], ["", "recruiter"], ["projects/fitness-companion/", "dark"], ["projects/rec-system/", "light"]]) {
  test(`no accessibility problems, errors or sideways scroll: /${path} ${look}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("response", (r) => r.status() >= 400 && errors.push(r.url()));
    await page.addInitScript((l) => {
      localStorage.setItem("pri-theme", l === "dark" ? "dark" : "light");
      if (l === "recruiter") localStorage.setItem("pri-mode", "recruiter");
    }, look);
    await calm(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect((await new AxeBuilder({ page: page as never }).analyze()).violations.map((v) => [v.id, v.nodes.map((n) => n.html.slice(0, 160))])).toEqual([]);
    const width = page.viewportSize()!.width;
    for (const w of [320, 360, 768, 1024, width, 1920]) {
      await page.setViewportSize({ width: w, height: 800 });
      const wide = () => page.evaluate(() =>
        [...document.querySelectorAll("header *, main *, footer *")]
          .filter((e) => !e.closest("svg, .marquee, .sticker, .chrome, dialog") && e.getBoundingClientRect().right > document.documentElement.clientWidth + 1)
          .map((e) => e.outerHTML.slice(0, 80)),
      );
      await expect.poll(wide, { message: `at ${w}px`, timeout: 5_000 }).toEqual([]);
    }
    expect(errors).toEqual([]);
  });
}
