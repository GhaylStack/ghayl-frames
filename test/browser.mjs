import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright-core";

// Exercise the exact offline files visitors download, with no localhost server.
const home = new URL("../index.html", import.meta.url);
const browser = await chromium.launch({
  ...(process.env.GHAYL_CHROME ? { executablePath: process.env.GHAYL_CHROME } : { channel: "chrome" }),
  headless: true,
  chromiumSandbox: true,
});
const faults = [];

async function openEditor(lang, mobile) {
  const page = await browser.newPage({
    locale: lang,
    acceptDownloads: true,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 },
    isMobile: mobile,
    hasTouch: mobile,
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (error) => faults.push(error.stack || error.message));
  page.on("dialog", async (dialog) => {
    if (!["beforeunload", "confirm"].includes(dialog.type())) faults.push(dialog.message());
    await dialog.accept();
  });
  await page.route(/^https?:/, (route) => {
    faults.push("Unexpected network request " + route.request().url());
    return route.abort();
  });

  await page.goto(home.href + "?lang=" + lang);
  const direction = lang === "ar" ? "rtl" : "ltr";
  assert.equal(await page.locator("html").getAttribute("dir"), direction);
  await checkCanvas(page, 1280, 720);
  await page.locator('[data-template="tutorial"]').click();
  await page.locator('[data-template="story"]').click();
  assert.equal(await page.locator('[data-template="story"]').getAttribute("aria-pressed"), "true");
  await checkCanvas(page, 720, 1280);
  assert.ok(await page.locator("#script li").count());
  const edit = new URL(await page.locator("#edit").getAttribute("href"), home);
  assert.equal(edit.protocol, "file:");
  assert.equal(edit.searchParams.get("lang"), lang);
  assert.equal(edit.searchParams.get("template"), "story");
  await page.locator("#edit").click();
  await page.locator("#projectName").waitFor();
  assert.equal(await page.locator("html").getAttribute("dir"), direction);
  assert.equal(await page.locator("#format").inputValue(), "vertical");
  await checkCanvas(page, 720, 1280);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    "The editor must fit the viewport. Only its timeline scrolls horizontally.");
  return page;
}

async function checkCanvas(page, width, height) {
  const actual = await page.locator("canvas#preview").evaluate((canvas) => {
    const ctx = canvas.getContext("2d");
    const colors = new Set();
    for (let y = 1; y < 10; y++) {
      for (let x = 1; x < 10; x++) {
        const pixel = ctx.getImageData(canvas.width * x / 10, canvas.height * y / 10, 1, 1);
        colors.add(pixel.data.join());
      }
    }
    return { size: [canvas.width, canvas.height], colors: colors.size };
  });
  assert.deepEqual(actual.size, [width, height]);
  assert.ok(actual.colors > 1, "Preview canvas must contain artwork");
}

async function save(page, selector, extension) {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.locator(selector).click(),
  ]);
  assert.match(download.suggestedFilename(), extension);
  assert.equal(await download.failure(), null);
  return readFile(await download.path());
}

async function testMobile() {
  const page = await openEditor("ar", true);
  await page.locator("#newProject").click();
  await page.locator("#scriptText").fill("مرحبا بعمان\nالمشهد الأول\n\nمسقط\nالمشهد الثاني");
  await page.locator("#fromText").click();
  const scenes = page.locator("#timeline button");
  assert.equal(await scenes.count(), 2);
  assert.equal(await page.locator("#title").inputValue(), "مرحبا بعمان");
  await page.locator("#later").click();
  await scenes.first().click();
  assert.equal(await page.locator("#title").inputValue(), "مسقط");
  await page.locator("#copy").click();
  assert.equal(await scenes.count(), 3);
  for (const [id, count] of [["remove", 2], ["undo", 3], ["redo", 2], ["add", 3]]) {
    await page.locator("#" + id).click();
    assert.equal(await scenes.count(), count);
  }
  await page.locator("#lang").click();
  assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
  assert.equal(await page.locator("#language").inputValue(), "ar");
  await page.locator("#format").selectOption("square");
  await checkCanvas(page, 1080, 1080);
  await scenes.first().click();
  await page.locator("#play").click();
  await page.waitForFunction(() => document.querySelector("#scrub").valueAsNumber > 0);
  await page.locator("#play").click();
  await scenes.first().click();
  assert.equal(await page.locator("#scrub").inputValue(), "0");
  await page.close({ runBeforeUnload: true });
}

async function testDesktop() {
  const page = await openEditor("en", false);
  const upload = (buffer) => page.locator("#projectFile").setInputFiles({
    name: "test.json", mimeType: "application/json", buffer,
  });
  const project = {
    version: 1,
    name: "Offline demo",
    lang: "en",
    format: "wide",
    theme: "lagoon",
    scenes: [{ title: "Opening", body: "One second", seconds: 1, style: "title" }],
  };
  await upload(Buffer.from(JSON.stringify(project)));
  await page.waitForFunction(() => document.querySelector("#projectName").value === "Offline demo");
  assert.ok(await page.locator("#remove").isDisabled());
  await checkCanvas(page, 1280, 720);
  await upload(Buffer.from("{broken"));
  await page.locator("#status").waitFor({ state: "visible" });
  assert.equal(await page.locator("#title").inputValue(), "Opening");
  await page.locator("#title").fill("Opening · غيل");
  await page.locator("#theme").selectOption("dusk");
  await page.locator("#style").selectOption("quote");

  const png = await save(page, "#png", /\.png$/i);
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1280, 720]);
  const srt = await save(page, "#srt", /\.srt$/i);
  assert.match(srt.toString(), /00:00:00,000 --> 00:00:01,000/);

  await page.locator("#imageFile").setInputFiles({
    name: "frame.png", mimeType: "image/png", buffer: png,
  });
  await page.locator("#clearImage").waitFor();
  const json = await save(page, "#save", /\.json$/i);
  const data = JSON.parse(json.toString());
  assert.equal(data.scenes[0].title, "Opening · غيل");
  assert.equal(data.scenes[0].style, "quote");
  assert.equal(data.theme, "dusk");
  assert.ok(data.scenes[0].image.startsWith("data:image/png;base64,"));
  await page.locator("#clearImage").click();
  await upload(json);
  await page.locator("#clearImage").waitFor();

  await page.locator("#export").click();
  try {
    await page.locator("#videoLink").waitFor({ state: "visible", timeout: 30000 });
  } catch (error) {
    throw new Error(await page.locator("#exportMessage").innerText(), { cause: error });
  }
  const video = await save(page, "#videoLink", /\.(webm|mp4)$/i);
  assert.ok(video.length > 512, "Video download is empty or truncated");
  assert.ok(video.subarray(0, 4).toString("hex") === "1a45dfa3" ||
    video.subarray(4, 8).toString("ascii") === "ftyp", "Unexpected media container");
  await page.waitForFunction(() => {
    const video = document.querySelector("#result");
    return video.readyState >= 2 && video.videoWidth === 1280 && video.videoHeight === 720;
  });
  await page.locator("#closeExport").click();
  await page.close();
}

async function testStudio() {
  const page = await openEditor("ar", false);
  const el = id => page.locator("#" + id);
  const first = page.locator("#timeline button").first();
  const last = page.locator("#timeline button").last();
  const mode = await page.locator("html").getAttribute("data-mode");
  await el("appearance").click();
  assert.notEqual(await page.locator("html").getAttribute("data-mode"), mode);
  await first.dragTo(last);
  await page.waitForFunction(() => document.getElementById("sceneNo").textContent === "03");
  assert.equal(await el("title").inputValue(),"قبل أن تشتدّ الشمس");
  await el("undo").click();
  await last.click();
  await el("transition").selectOption("dissolve");
  await el("tryTransition").click();
  await page.waitForFunction(() => document.querySelector("#playMark").hasAttribute("hidden") === false);
  await first.click();
  await el("scrub").fill("2");
  await el("split").click();
  assert.equal(await page.locator("#timeline button").count(), 4);
  assert.equal(await el("seconds").inputValue(), "2");
  assert.equal(await el("scrub").getAttribute("max"), "13");
  await el("title").fill("مراجعة الصوت");
  // 100 ms of mono PCM silence.
  const wav = Buffer.alloc(1644);
  wav.write("RIFF"); wav.writeUInt32LE(1636,4); wav.write("WAVEfmt ",8);
  wav.writeUInt32LE(16,16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
  wav.writeUInt32LE(8000,24); wav.writeUInt32LE(16000,28); wav.writeUInt16LE(2,32);
  wav.writeUInt16LE(16,34); wav.write("data",36); wav.writeUInt32LE(1600,40);
  await el("audioFile").setInputFiles({name:"صوت.wav",mimeType:"audio/wav",buffer:wav});
  await el("volume").fill("34");
  const file = await save(page,"#save",/\.ghayl$/);
  assert.deepEqual(file.subarray(-wav.length), wav);
  await el("library").click();
  await page.locator("#draftList bdi").waitFor();
  await page.reload();
  await el("library").click();
  await page.locator("#draftList button").first().click();
  await page.waitForFunction(() => document.getElementById("title").value === "مراجعة الصوت");
  assert.equal(await el("audioName").textContent(), "صوت.wav");
  assert.equal(await el("volume").inputValue(), "34");
  assert.deepEqual(await save(page,"#save",/\.ghayl$/), file);
  await el("clearAudio").click();
  await el("projectFile").setInputFiles({name:"demo.ghayl",mimeType:"application/octet-stream",buffer:file});
  await el("clearAudio").waitFor();
  const json = JSON.parse(await save(page,"#json",/\.json$/));
  assert.equal(json.scenes.at(-1).transition, "dissolve");
  assert.equal(json.volume, 34);
  assert.equal(json.scenes.length,4);
  await el("library").click();
  await page.locator("#draftList button").last().click();
  await page.waitForFunction(() => !document.querySelector("#draftList button"));
  await page.close();
}

try {
  for (const lang of ["ar", "en"]) {
    const page = await browser.newPage({ viewport: {width:320,height:780} });
    await page.goto(new URL("../docs/" + lang + "/index.html",import.meta.url).href);
    await page.locator("input").fill(lang === "ar" ? "تصدير الفيديو" : "Export video");
    await page.locator("input").press("Enter");
    await page.waitForURL("**/export/index.html", {timeout:10000});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    await page.close();
  }
  await testStudio();
  await testMobile();
  await testDesktop();
  assert.deepEqual(faults, []);
  console.log("Offline Arabic mobile and English desktop editor checks passed.");
} finally {
  await browser.close();
}
