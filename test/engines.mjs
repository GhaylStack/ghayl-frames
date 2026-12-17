// Use a real origin and a fresh, isolated profile. No external service is involved.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { once } from "node:events";
import { chromium, firefox, webkit } from "playwright-core";
import "../core.js";
import "../portable.js";

const engines = { chromium, firefox, webkit };
const html = await readFile(new URL("../Ghayl-Frames.html", import.meta.url));
const server = createServer((req, res) => {
  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
  res.end(html);
});
server.listen(0, "127.0.0.1");
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/?lang=ar";
const core = globalThis.GhaylCore;
const pack = globalThis.GhaylPortable;
const project = { ...core.sample("ar"), volume: 37 };
const wav = Buffer.alloc(1644);
wav.write("RIFF"); wav.writeUInt32LE(1636, 4); wav.write("WAVEfmt ", 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28); wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(1600, 40);
const audio = new File([wav], "voice.wav", { type: "audio/wav" });
const bytes = Buffer.from(await pack.pack(project, audio).arrayBuffer());

async function exercise(engine) {
  const browser = await engines[engine].launch({ headless: true });
  console.log(engine, browser.version(), process.platform);
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "ar" });
    ctx.setDefaultTimeout(18000);
    const errors = [];
    ctx.on("page", page => {
      page.on("pageerror", e => errors.push(e.message));
      page.on("dialog", d => d.accept());
    });
    async function open() {
      const p = await ctx.newPage();
      await p.goto(url);
      await p.locator("#timeline button").first().waitFor();
      assert.equal(await p.locator("html").getAttribute("dir"), "rtl");
      assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      return p;
    }
    async function saved(p) {
      await p.locator("#draftState").filter({ hasText: "محفوظ على الجهاز" }).waitFor();
    }
    let page = await open();
    await page.locator("#projectFile").setInputFiles({
      name: "test.ghayl", mimeType: "application/octet-stream", buffer: bytes,
    });
    await page.locator("#clearAudio").waitFor();
    await page.locator("#title").fill("الإصدار الأول");
    await saved(page);
    await page.locator("#title").fill("الإصدار الثاني");
    await saved(page);
    // Close without a manual download or a beforeunload prompt.
    await page.close({ runBeforeUnload: false });
    page = await open();
    await page.locator("#resume").click();
    await page.locator("#clearAudio").waitFor();
    assert.equal(await page.locator("#title").inputValue(), "الإصدار الثاني");
    assert.equal(await page.locator("#volume").inputValue(), "37");
    const actual = await page.evaluate(async () => {
      const { audio } = await GhaylDrafts.read((await GhaylDrafts.list())[0].id);
      return Array.from(new Uint8Array(await audio.arrayBuffer()));
    });
    assert.deepEqual(Buffer.from(actual), wav);
    await page.locator("#library").click();
    await page.locator(".previous").click();
    await page.locator("#projects").waitFor({state:"hidden"});
    assert.equal(await page.locator("#title").inputValue(), "الإصدار الأول");
    await saved(page);
    assert.equal(await page.evaluate(async () => (await GhaylDrafts.list()).length), 2);

    // Opening the same draft twice must preserve both sets of changes.
    const peer = await open();
    await peer.locator("#resume").click();
    await peer.locator("#clearAudio").waitFor();
    await page.locator("#title").fill("النافذة الأولى");
    await saved(page);
    await peer.locator("#title").fill("النافذة الثانية");
    await saved(peer);
    const titles = await peer.evaluate(async () => {
      const rows = await GhaylDrafts.list();
      return Promise.all(rows.map(async r => (await GhaylDrafts.read(r.id)).project.scenes[0].title));
    });
    assert.deepEqual(titles.sort(), ["الإصدار الثاني", "النافذة الأولى", "النافذة الثانية"].sort());
    await peer.close();

    await page.locator("#library").click();
    await page.locator("#auto").uncheck();
    await page.locator("#closeProjects").click();
    await page.locator("#lang").click();
    assert.equal(await page.locator("html").getAttribute("dir"), "ltr");
    await page.locator("#appearance").click();
    const large = await page.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 1024; c.height = 768;
      const image = c.toDataURL("image/png");
      const sample = GhaylCore.sample("ar");
      const scenes = Array.from({ length:40 }, (_, i) =>
        ({ ...sample.scenes[0], image, seconds:30, title:"Scene " + (i + 1) }));
      const project = GhaylCore.validate({ ...sample, scenes });
      const decoded = await GhaylCore.loadImages(project);
      return { count:new Set(decoded).size, project };
    });
    assert.equal(large.count, 1);
    await page.locator("#projectFile").setInputFiles({
      name:"large.json", mimeType:"application/json", buffer:Buffer.from(JSON.stringify(large.project)),
    });
    await page.locator("#timeline button").nth(39).waitFor({state:"attached"});
    assert.equal(await page.locator("#scrub").getAttribute("max"), "1200");
    assert.ok(await page.locator("#copy").isDisabled());
    await page.locator("#timeline button").last().click();
    assert.equal(await page.locator("#title").inputValue(), "Scene 40");
    assert.equal(await page.locator("#draftState").innerText(), "Autosave off");
    // Exercise error handling even when this host has a working encoder.
    await page.evaluate(() => Object.defineProperty(window,"MediaRecorder",{value:undefined}));
    await page.locator("#export").click();
    await page.locator("#saveFallback").waitFor();
    assert.match(await page.locator("#renderGuide").getAttribute("href"), /docs\/en\/export/);
    await page.locator("#closeExport").click();
    // Version 1.1 used the draft id as its only project key. Check
    // that an old project survives the first save in the new layout.
    const migrated = await page.evaluate(async () => {
      const model = GhaylCore.sample("en");
      const db = await new Promise((ok,fail) => {
        const r = indexedDB.open("ghayl-frames-library", 1);
        r.onsuccess = () => ok(r.result);
        r.onerror = () => fail(r.error);
      });
      const key = "old-layout";
      await new Promise((ok,fail) => {
        const tx = db.transaction(["index","project"],"readwrite");
        tx.objectStore("index").put({ id:key,version:1,name:model.name,sound:false,time:1 },key);
        tx.objectStore("project").put(model,key);
        tx.oncomplete = ok;
        tx.onabort = () => fail(tx.error);
      });
      db.close();
      await GhaylDrafts.change(key,1,{project:{...model,name:"edited"},cursor:1});
      const prior = await GhaylDrafts.read(key,true);
      await GhaylDrafts.change(key,2,null);
      return [prior.project.name,(await GhaylDrafts.list()).some(row => row.id === key)];
    });
    assert.deepEqual(migrated, ["Ghayl Frames",false]);
    assert.deepEqual(errors, []);
    console.log("Recovery, audio, rollback, conflicting edits, 40 scenes and export fallback passed");
  } finally { await browser.close(); }
}
try {
  for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(engines))
    await exercise(name);
} finally { server.close(); }
