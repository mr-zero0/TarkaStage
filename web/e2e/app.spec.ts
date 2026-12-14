import { expect, test } from "@playwright/test";

const FORBIDDEN_IN_NO_AUDIO =
  "audio, video, track, " +
  "[class*='caption' i], [class*='subtitle' i], [class*='transcript' i], [class*='speaker' i], " +
  "[aria-label*='caption' i], [aria-label*='subtitle' i], [aria-label*='transcript' i], " +
  "[aria-label*='speaker' i]";

test("home renders hero, full-bleed carousel, aligned top-right pills, and zero horizontal overflow", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toContainText("TarkaStage");
  await expect(page.locator(".hero-lead")).toContainText(/Big ideas/);
  await expect(page.getByRole("list", { name: "Philosophies index" })).toBeVisible();

  const itemsCount = await page.locator("ul[aria-label='Philosophies index'] li").count();
  expect(itemsCount).toBe(40);

  // Filter by tradition and return to All.
  await page.getByRole("tab", { name: "Greek" }).click();
  expect(await page.locator("ul[aria-label='Philosophies index'] li").count()).toBe(8);
  await page.getByRole("tab", { name: "All" }).click();
  expect(await page.locator("ul[aria-label='Philosophies index'] li").count()).toBe(40);

  // Verify top-right Mode & Translate pills align cleanly on the same row.
  const modeBox = await page.getByRole("combobox", { name: "Mode" }).boundingBox();
  const translateBox = await page.getByRole("combobox", { name: "Translate Powered by Google" }).boundingBox();
  expect(modeBox).not.toBeNull();
  expect(translateBox).not.toBeNull();
  expect(Math.abs((modeBox?.y ?? 0) - (translateBox?.y ?? 0))).toBeLessThanOrEqual(2);
  expect(Math.abs((modeBox?.height ?? 0) - (translateBox?.height ?? 0))).toBeLessThanOrEqual(2);

  await expect(page.locator(".album-rail canvas")).toBeVisible();

  // No unwanted horizontal page scroll on desktop or mobile.
  const desktopOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(desktopOverflow).toBe(false);

  await page.setViewportSize({ width: 768, height: 1024 });
  const tabletOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(tabletOverflow).toBe(false);

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(mobileOverflow).toBe(false);

  expect(errors).toEqual([]);
});

test("cross-mode lesson walkthrough, slider, Go Deeper drawer, and strict No-audio guard", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?module=ship-of-theseus&mode=no_audio");

  await expect(page.getByRole("heading", { level: 1, name: "The Ship of Theseus" })).toBeVisible();
  await expect(page.locator("canvas.stage")).toBeVisible();
  expect(await page.locator(FORBIDDEN_IN_NO_AUDIO).count()).toBe(0);

  // Go Deeper starts collapsed (FR-3.3) and reveals sources & timeline on explicit click.
  const deeperButton = page.getByRole("button", { name: /Go Deeper/ });
  await expect(deeperButton).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText(/Primary sources/)).toHaveCount(0);

  await deeperButton.click();
  await expect(deeperButton).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByText("Primary sources")).toBeVisible();
  await expect(page.getByText(/De Corpore/)).toBeVisible();
  expect(await page.locator(FORBIDDEN_IN_NO_AUDIO).count()).toBe(0);

  // Walk scenes through slider and decision challenge.
  await page.getByRole("button", { name: "Begin" }).click();
  await expect(page.getByText(/Plutarch tells of the wooden ship/)).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  const slider = page.getByRole("slider");
  await expect(slider).toBeVisible();
  await slider.fill("12");
  await expect(page.locator(".scrub output")).toHaveText("12 / 30");

  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("button", { name: "The repaired ship" }).click();
  await expect(page.getByText(/continuity of history, function, and form/)).toBeVisible();
  expect(await page.locator(FORBIDDEN_IN_NO_AUDIO).count()).toBe(0);

  // Switch modes in mid-lesson: No audio -> Audio only -> Interactive -> No audio.
  const modeSelect = page.getByRole("combobox", { name: "Mode" });
  await modeSelect.selectOption("audio_only");
  await expect(page.getByText(/^Part \d+ of 4$/)).toBeVisible();
  await expect(page.locator("canvas.stage")).toHaveCount(0);
  await expect(page.locator("audio")).toHaveAttribute("src", /\/api\/audio\?slug=ship-of-theseus/);
  await expect(page.getByRole("combobox", { name: "Playback speed" })).toBeVisible();

  await modeSelect.selectOption("interactive");
  await expect(page.locator("canvas.stage")).toBeVisible();
  await expect(page.getByRole("button", { name: "Sound off" })).toBeVisible();

  await modeSelect.selectOption("no_audio");
  await expect(page.locator("canvas.stage")).toBeVisible();
  await expect(page.getByRole("button", { name: /Sound/ })).toHaveCount(0);
  expect(await page.locator(FORBIDDEN_IN_NO_AUDIO).count()).toBe(0);
});

test("Google Translate pill persists selected language across route transitions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const translateSelect = page.getByRole("combobox", { name: "Translate Powered by Google" });
  await translateSelect.selectOption("hi");

  const cookie = await page.evaluate(() => document.cookie);
  expect(cookie).toContain("googtrans=/en/hi");

  // Navigate to a lesson and verify selector state stays synced without shifting layout.
  await page.locator("ul[aria-label='Philosophies index'] a").first().click();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Translate Powered by Google" })).toHaveValue("hi");
});

test("native Language pill serves all 40 Hindi lessons, Hindi audio, and strict /api/audio no_audio guard", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  const langSelect = page.getByRole("combobox", { name: "Language" });
  await expect(langSelect).toBeVisible();
  await langSelect.selectOption("hi");

  await expect(page.getByRole("note")).toHaveCount(0);
  await expect(page.locator("ul[aria-label='Philosophies index']")).toContainText("प्लेटो की गुफा");

  await page.goto("/?module=platos-cave&mode=no_audio&lang=hi");
  await expect(page.getByRole("heading", { level: 1, name: "प्लेटो की गुफा" })).toBeVisible();
  await expect(page.getByRole("note")).toHaveCount(0);

  await page.goto("/?module=platos-cave&mode=audio_only&lang=hi");
  await expect(page.getByRole("heading", { level: 1, name: "प्लेटो की गुफा" })).toBeVisible();
  await expect(page.locator("audio")).toHaveAttribute(
    "src",
    "/api/audio?slug=platos-cave&scene=the-wall&lang=hi",
  );

  const allowedAudio = await request.get("/api/audio?slug=platos-cave&scene=the-wall&lang=hi&mode=interactive");
  expect(allowedAudio.status()).toBe(200);
  const refusedAudio = await request.get("/api/audio?slug=platos-cave&scene=the-wall&lang=hi&mode=no_audio");
  expect(refusedAudio.status()).toBe(403);

  await page.goto("/?module=platos-cave&mode=no_audio&lang=ta");
  await expect(page.getByRole("heading", { level: 1, name: "Plato's Cave" })).toBeVisible();
  await expect(page.getByRole("note")).toContainText("This lesson is not in Tamil yet");
});

test("combined Philosophies / Philosophers carousel toggle, spotlight navigation, and prefers-reduced-motion work cleanly", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");

  // Only one carousel is shown initially under Philosophies.
  await page.locator(".carousel-dock").scrollIntoViewIfNeeded();
  await expect(page.locator(".carousel-stage-shell")).toHaveCount(1);
  const firstTitle = await page.locator(".carousel-dock-title").textContent();
  await page.getByRole("button", { name: "Next philosophy" }).click();
  await expect(page.locator(".carousel-dock-title")).not.toHaveText(firstTitle ?? "");

  await page.getByRole("button", { name: "Previous philosophy" }).click();
  await expect(page.locator(".carousel-dock-title")).toHaveText(firstTitle ?? "");

  // Toggle smoothly to Philosophers: only the 20 Philosophers carousel renders.
  await page.getByRole("tab", { name: /Philosophers/ }).click();
  await expect(page.locator(".carousel-stage-shell")).toHaveCount(1);
  await expect(page.locator("ul[aria-label='Philosophies index']")).toHaveCount(0);
  await expect(page.locator("ul[aria-label='Philosophers index'] li")).toHaveCount(20);
  const firstPhilTitle = await page.locator(".carousel-dock-title").textContent();
  await page.getByRole("button", { name: "Next philosopher" }).click();
  await expect(page.locator(".carousel-dock-title")).not.toHaveText(firstPhilTitle ?? "");
  await expect(page.locator(".carousel-dock-hook")).not.toBeEmpty();

  await page.goto("/?module=ship-of-theseus&mode=no_audio");
  await expect(page.locator("canvas.stage")).toBeVisible();
  expect(errors).toEqual([]);
});

test("audio-only mode renders WebGL2 lesson backdrop and live synced word captions", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/?module=socrates-question&mode=audio_only");

  await expect(page.locator(".lesson-backdrop")).toHaveAttribute("data-backdrop", "agora-lantern");
  await expect(page.locator(".listening-atmosphere")).toBeVisible();

  await page.getByRole("checkbox", { name: "Show the words" }).check();
  await expect(page.locator(".caption--synced")).toBeVisible();
  expect(await page.locator(".caption-line").count()).toBeGreaterThanOrEqual(2);
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".caption-line.is-active")).toBeVisible();
  await expect(page.locator(".caption-word.is-word-active")).toBeVisible();
});

const ALL_SLUGS = [
  "ship-of-theseus",
  "stoic-control",
  "karma-and-duty",
  "platos-cave",
  "golden-mean",
  "middle-way",
  "rope-and-snake",
  "wu-wei",
  "ubuntu-bond",
  "universal-rule",
  "greatest-good",
  "existential-choice",
  "socrates-question",
  "confucius-ritual",
  "buddha-impermanence",
  "shankara-nonduality",
  "descartes-doubt",
  "simone-de-beauvoir",
  "atheism-naturalism",
  "theism-sacred-order",
  "nietzsche-overcoming",
  "locke-social-contract",
  "hume-cause-and-habit",
  "diogenes-cynicism",
  "epicurus-garden",
  "skepticism-epoche",
  "agnosticism-humility",
  "secular-humanism",
  "pantheism-nature",
  "charvaka-empiricism",
  "deism-clockwork",
  "pragmatism-action",
  "rationalism-geometry",
  "phenomenology-lived",
  "nagarjuna-emptiness",
  "mahavira-anekantavada",
  "ibn-sina-floating",
  "zhuangzi-butterfly",
  "rawls-veil",
  "zera-yacob-reason",
];

test("all 40 philosophy stages render cleanly in WebGL2 and recover from context loss", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.setViewportSize({ width: 1280, height: 800 });

  const seenBackdrops = new Set<string>();
  for (const slug of ALL_SLUGS) {
    await page.goto(`/?module=${slug}&mode=interactive`);
    await expect(page.locator("canvas.stage")).toBeVisible();
    const backdropId = await page.locator(".lesson-backdrop").getAttribute("data-backdrop");
    expect(backdropId).toBeTruthy();
    if (backdropId) seenBackdrops.add(backdropId);
    await page.getByRole("button", { name: "Begin" }).click();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: "Back" })).toBeVisible();
  }
  expect(seenBackdrops.size).toBe(40);

  // Simulate GPU WebGL context loss and restoration on the final stage.
  const result = await page.evaluate(() => {
    const canvas = document.querySelector("canvas.stage") as HTMLCanvasElement | null;
    if (!canvas) return { found: false, prevented: false };
    const lost = new Event("webglcontextlost", { cancelable: true });
    canvas.dispatchEvent(lost);
    const restored = new Event("webglcontextrestored");
    canvas.dispatchEvent(restored);
    return { found: true, prevented: lost.defaultPrevented };
  });

  expect(result).toEqual({ found: true, prevented: true });
  await page.keyboard.press("ArrowRight");
  expect(errors).toEqual([]);
});

test("all 40 philosophy stages draw non-empty visuals in non-WebGL 2D flat fallback", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.addInitScript(() => {
    const originalGetContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type: string,
      options?: unknown,
    ) {
      if (type === "webgl2" || type === "webgl") {
        return null;
      }
      return originalGetContext.call(this, type as "2d", options);
    } as typeof HTMLCanvasElement.prototype.getContext;
  });

  await page.setViewportSize({ width: 1280, height: 800 });

  for (const slug of ALL_SLUGS) {
    await page.goto(`/?module=${slug}&mode=no_audio`);
    await page.getByRole("button", { name: "Begin" }).click();
    await expect(page.locator("canvas.stage")).toBeVisible();

    await expect
      .poll(async () =>
        page.evaluate(() => {
          const canvas = document.querySelector("canvas.stage") as HTMLCanvasElement | null;
          const ctx = canvas?.getContext("2d");
          if (!canvas || !ctx || canvas.width < 2 || canvas.height < 2) {
            return 0;
          }
          const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          const firstR = data[0];
          const firstG = data[1];
          const firstB = data[2];
          let distinct = 0;
          for (let i = 0; i < data.length; i += 40) {
            if (data[i] !== firstR || data[i + 1] !== firstG || data[i + 2] !== firstB) {
              distinct += 1;
            }
          }
          return distinct;
        }),
      )
      .toBeGreaterThan(20);
  }

  expect(errors).toEqual([]);
});

test("SEO routes (/robots.txt, /sitemap.xml, /lessons/<slug>, /og-card.svg) and dynamic document metadata work", async ({
  page,
  request,
}) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap:");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain("/lessons/ship-of-theseus");
  expect(xml).toContain("/lessons/wu-wei");

  const og = await request.get("/og-card.svg");
  expect(og.status()).toBe(200);

  // Direct crawler/reader hit to clean SSR SEO URL hydrates into the interactive stage.
  const ssrHtml = await (await request.get("/lessons/ship-of-theseus")).text();
  expect(ssrHtml).toContain("The Ship of Theseus — TarkaStage | Greek Philosophy");
  expect(ssrHtml).toMatch(/"@type":\s*"LearningResource"/);

  await page.goto("/lessons/ship-of-theseus");
  await expect(page).toHaveTitle("The Ship of Theseus — TarkaStage | Greek Philosophy");
  await expect(page.locator("canvas.stage")).toBeVisible();
  await expect(page.getByRole("button", { name: "Begin" })).toBeVisible();
});

test("accessibility landmarks, control names, keyboard carousel/slider flow, and live rAF pacing pass", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/");
  await expect(page.getByRole("list", { name: "Philosophies index" })).toBeVisible();

  const auditControls = () =>
    page.evaluate(() => {
      const unnamed: string[] = [];
      const controls = document.querySelectorAll(
        'button, a[href], select, input:not([type="hidden"]), canvas[role="img"]',
      );
      for (const el of controls) {
        if (el.closest("#google_translate_element") || el.classList.contains("skiptranslate")) {
          continue;
        }
        const style = window.getComputedStyle(el);
        if (style.display === "none" || style.visibility === "hidden") continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;

        const ariaLabel = el.getAttribute("aria-label")?.trim();
        const labelledById = el.getAttribute("aria-labelledby");
        const labelledByText = labelledById
          ? document.getElementById(labelledById)?.textContent?.trim()
          : "";
        const text = el.textContent?.trim();
        if (!ariaLabel && !labelledByText && !text) {
          unnamed.push(`${el.tagName}.${el.className}`);
        }
      }
      return {
        lang: document.documentElement.lang,
        h1Count: document.querySelectorAll("h1").length,
        mainCount: document.querySelectorAll("main").length,
        unnamed,
      };
    });

  const homeAudit = await auditControls();
  expect(homeAudit.lang).toBe("en");
  expect(homeAudit.h1Count).toBe(1);
  expect(homeAudit.mainCount).toBe(1);
  expect(homeAudit.unnamed).toEqual([]);

  // Measure live requestAnimationFrame pacing across Antigravity hero + AlbumRail.
  const homeTiming = await page.evaluate(
    () =>
      new Promise<{ frames: number; avgMs: number }>((resolve) => {
        const stamps: number[] = [];
        const sample = (now: number) => {
          stamps.push(now);
          if (stamps.length >= 20) {
            const total = stamps[stamps.length - 1] - stamps[0];
            resolve({ frames: stamps.length - 1, avgMs: total / (stamps.length - 1) });
            return;
          }
          requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }),
  );
  expect(homeTiming.frames).toBe(19);
  expect(homeTiming.avgMs).toBeLessThan(80);

  // Navigate to lesson slider scene and verify keyboard + ARIA compliance.
  await page.goto("/?module=ship-of-theseus&scene=all-planks&mode=interactive");
  await expect(page.getByRole("slider")).toBeVisible();
  const lessonAudit = await auditControls();
  expect(lessonAudit.unnamed).toEqual([]);
  expect(lessonAudit.mainCount).toBe(1);

  const slider = page.getByRole("slider");
  await slider.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator(".scrub output")).toHaveText("29 / 30");
});

test("CPU-throttled (4x) mobile FPS telemetry stays smooth across Antigravity, AlbumRail, and WebGL stage", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  const measureFps = () =>
    page.evaluate(
      () =>
        new Promise<{ frames: number; fps: number; avgMs: number; p95Ms: number; maxMs: number }>(
          (resolve) => {
            const deltas: number[] = [];
            let last = 0;
            const step = (now: number) => {
              if (last > 0) {
                deltas.push(now - last);
              }
              last = now;
              if (deltas.length >= 30) {
                const total = deltas.reduce((acc, d) => acc + d, 0);
                const sorted = [...deltas].sort((a, b) => a - b);
                const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
                resolve({
                  frames: deltas.length,
                  fps: Number(((deltas.length * 1000) / total).toFixed(1)),
                  avgMs: Number((total / deltas.length).toFixed(2)),
                  p95Ms: Number(p95.toFixed(2)),
                  maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
                });
                return;
              }
              requestAnimationFrame(step);
            };
            requestAnimationFrame(step);
          },
        ),
    );

  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await expect(page.locator(".hero-field canvas")).toBeVisible();
    const heroTelemetry = await measureFps();

    await page.locator(".carousel-stage-shell").scrollIntoViewIfNeeded();
    await expect(page.locator(".philosophy-carousel")).toBeVisible();
    const carouselTelemetry = await measureFps();

    await page.goto("/?module=ship-of-theseus&mode=interactive");
    await expect(page.locator("canvas.stage")).toBeVisible();
    await page.getByRole("button", { name: "Begin" }).click();
    const stageTelemetry = await measureFps();

    console.info(
      `[FPS 4x CPU @ 390x844] hero=${JSON.stringify(heroTelemetry)} carousel=${JSON.stringify(carouselTelemetry)} stage=${JSON.stringify(stageTelemetry)}`,
    );

    for (const metric of [heroTelemetry, carouselTelemetry, stageTelemetry]) {
      expect(metric.frames).toBe(30);
      expect(metric.avgMs).toBeLessThan(80);
      expect(metric.fps).toBeGreaterThanOrEqual(15);
    }
  } finally {
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  }

  expect(errors).toEqual([]);
});
