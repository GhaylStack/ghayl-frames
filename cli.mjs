#!/usr/bin/env node
import { openAsBlob, constants, copyFileSync, lstatSync, mkdirSync, mkdtempSync, readFileSync,
  rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { parseArgs } from "node:util";
import "./core.js";
import "./portable.js";

const core = globalThis.GhaylCore;
const limit = 16 * 1024 * 1024;
const usage = [
  "Ghayl Frames  •  غيل فريمز",
  "node cli.mjs <command>",
  "",
  "  init   demo.json [--lang ar|en] [--template launch|tutorial|story|reel|invite|briefing]",
  "  import brief.txt demo.json [--lang ar|en]",
  "  check  demo.json",
  "  srt    demo.json captions.srt",
  "  build  demo.json player-folder [--audio narration.mp3]",
  "  render demo.json video.mp4 [--audio narration.mp3]",
  "",
  "check, srt, build and render accept .json or .ghayl. --audio overrides embedded sound.",
  "Separate scenes with blank lines. Defaults: ar, launch.",
  "افصل المشاهد بسطر فارغ. اللغة الافتراضية هي العربية.",
  "Choose new paths for all outputs. اختر مسارات جديدة لحفظ النتائج.",
].join("\n");

function assertNew(path) {
  if (lstatSync(path, { throwIfNoEntry: false })) {
    throw new Error("Path already exists / المسار موجود مسبقًا: " + path);
  }
}

function readText(path) {
  const info = statSync(path);
  if (!info.isFile() || info.size > limit) throw new Error("Expected a file up to 16 MiB.");
  return new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(path));
}

function save(path, text) {
  writeFileSync(path, text, { encoding: "utf8", flag: "wx" });
}

function saveProject(path, project) {
  const json = JSON.stringify(core.validate(project), null, 2) + "\n";
  if (Buffer.byteLength(json) > limit) throw new Error("Project exceeds 16 MiB.");
  save(path, json);
}

function audioPath(input) {
  if (input === undefined) return null;
  if (!/\.(mp3|m4a|wav|ogg|opus|aac|flac)$/i.test(input)) {
    throw new Error("Expected local audio in MP3, M4A, WAV, OGG, Opus, AAC or FLAC format.");
  }
  const path = resolve(input);
  const info = statSync(path);
  if (!info.isFile() || !info.size) throw new Error("Audio must be a nonempty local file.");
  return path;
}

// Serialized into the standalone player. All assets are relative to index.html.
async function startPlayer() {
  const byId = (id) => document.getElementById(id);
  const project = JSON.parse(byId("story").textContent);
  const ar = project.lang === "ar";
  const canvas = byId("screen");
  const ctx = canvas.getContext("2d");
  const button = byId("play");
  const slider = byId("seek");
  const audio = byId("audio");
  const status = byId("status");
  const core = globalThis.GhaylCore;
  const total = core.duration(project);
  const media=globalThis.GhaylMedia.create(()=>{if(!playing) paint(t);},unavailable);
  const images = [];
  let t = 0;
  let origin = 0;
  let playing = false;
  let nextFrame = 0;
  let silent = !audio;
  if (audio) audio.volume = (project.volume ?? 100) / 100;
  let totalPixels = 0;

  document.title = project.name;
  byId("name").textContent = project.name;
  slider.max = String(total);
  const clock = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

  function paint(seconds) {
    t = Math.max(0, Math.min(total, seconds));
    media.sync(Math.min(t,total-.00001),playing);
    if(media.available(Math.min(t,total-.00001))) globalThis.GhaylDraw(ctx,project,Math.min(t,total-.00001),images,media);
    slider.value = String(t);
    byId("time").textContent = clock(t) + " / " + clock(total);
    const scene = core.locate(project, Math.min(t, total - 0.001)).scene;
    canvas.setAttribute("aria-label", [scene.title, scene.body].filter(Boolean).join(" — "));
  }

  function unavailable() {
    silent = true;
    audio?.pause();
    status.textContent = ar ? "تعذّر تشغيل الصوت. ستستمر المشاهدة بدونه." :
      "Audio is unavailable. Playback will continue without sound.";
  }

  function syncSound() {
    if (silent) return;
    if (t >= audio.duration) {
      audio.pause();
      return;
    }
    audio.currentTime = t;
    if (playing && audio.paused) {
      audio.play().catch((error) => {
        if (playing && error.name !== "AbortError") unavailable();
      });
    }
  }

  function pause() {
    playing = false;
    media.pause();
    cancelAnimationFrame(nextFrame);
    audio?.pause();
    button.textContent = ar ? "تشغيل" : "Play";
  }

  function advance() {
    if (!playing) return;
    paint((performance.now() - origin) / 1000);
    if (t >= total) return pause();
    if (!silent && !audio.paused && Math.abs(t - audio.currentTime) > 0.35) syncSound();
    nextFrame = requestAnimationFrame(advance);
  }

  try {
    media.set(project);
    await media.loaded();
    for (const scene of project.scenes) {
      if (!scene.image) {
        images.push(null);
        continue;
      }
      const img = new Image();
      img.src = scene.image;
      await img.decode();
      const pixels = img.naturalWidth * img.naturalHeight;
      totalPixels += pixels;
      if (pixels > 16000000 || totalPixels > 64000000) throw new Error("Image limit exceeded.");
      images.push(img);
    }
    paint(0);
  } catch {
    status.textContent = ar ? "تعذّر عرض المشاهد. تأكد من وجود مجلد assets بجانب الصفحة." :
      "Could not display the scenes. Keep the assets folder next to this page.";
    return;
  }
  status.textContent = "";
  if (audio) {
    audio.addEventListener("error", unavailable);
    if (audio.error) unavailable();
  }
  button.disabled = slider.disabled = false;
  button.onclick = () => {
    if (playing) return pause();
    if (t >= total) paint(0);
    playing = true;
    origin = performance.now() - 1000 * t;
    button.textContent = ar ? "إيقاف مؤقت" : "Pause";
    syncSound();
    nextFrame = requestAnimationFrame(advance);
  };
  slider.oninput = () => {
    paint(Number(slider.value));
    origin = performance.now() - t * 1000;
    syncSound();
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing) pause();
  });
}

function playerPage(project, audioName) {
  const [width, height] = core.size(project);
  const ar = project.lang === "ar";
  // Prevent any text, including HTML closing tags, from ending the JSON block.
  const data = JSON.stringify(project).replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="${project.lang}" dir="${ar ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Ghayl Frames</title>
<style>
* { box-sizing:border-box }
body { margin:0; background:#080f20; color:#f3fafb; font:100%/1.5 system-ui,sans-serif }
main { max-width:86rem; margin:auto; padding:clamp(12px,2vw,26px); display:grid; gap:14px }
header,nav { display:flex; align-items:center; gap:clamp(8px,2vw,20px) }
header { justify-content:space-between }
header strong { color:#59f7d6; white-space:nowrap }
#name { overflow:hidden; white-space:nowrap; text-overflow:ellipsis }
#screen { display:block; background:#030812; border-radius:14px; width:100%; height:calc(100vh - 12rem); height:calc(100dvh - 12rem); min-height:12rem; object-fit:contain }
button { padding:10px 16px; background:#59f7d6; color:#080f20; border:0; border-radius:10px; font:inherit; font-weight:bold; cursor:pointer }
button:focus-visible,input:focus-visible { outline:3px solid white; outline-offset:3px }
input { flex:1; min-width:30px; height:40px; cursor:pointer; accent-color:#59f7d6 }
output { font-variant-numeric:tabular-nums; white-space:nowrap; font-size:.9rem }
#status { margin:0; color:#b3c9dd }
@media(max-width:420px) { button { padding:8px; font-size:.85rem } }
</style>
</head>
<body>
<main>
  <header><strong dir="ltr">Ghayl Frames</strong><bdi id="name"></bdi></header>
  <canvas id="screen" width="${width}" height="${height}" role="img"></canvas>
  <nav aria-label="${ar ? "التحكم بالمشغّل" : "Playback controls"}">
    <button id="play" disabled>${ar ? "تشغيل" : "Play"}</button>
    <input id="seek" type="range" dir="ltr" step="0.01" min="0" value="0" aria-label="${ar ? "موضع العرض" : "Position in seconds"}" disabled>
    <output id="time" dir="ltr" aria-live="off"></output>
  </nav>
  <p id="status" role="status">${ar ? "جارٍ تحميل المشاهد…" : "Loading scenes…"}</p>
  ${audioName ? '<audio id="audio" preload="auto" src="assets/' + audioName + '"></audio>' : ""}
</main>
<script id="story" type="application/json">${data}</script>
<script src="assets/core.js"></script>
<script src="assets/draw.js"></script>
<script src="assets/media.js"></script>
<script>(${startPlayer.toString()})();</script>
</body>
</html>
`;
}

async function build(project, dir, audio) {
  const assets = join(dir, "assets");
  mkdirSync(dir);
  mkdirSync(assets);
  const copy = (src, filename) => copyFileSync(src, join(assets, filename), constants.COPYFILE_EXCL);
  for (const name of ["core.js", "draw.js", "media.js"]) copy(new URL("./" + name, import.meta.url), name);
  const audioName = audio && "audio" + extname(audio).toLowerCase();
  if (audio) copy(audio, audioName);
  const scenes = project.scenes.map((scene, index) => {
    if (!scene.image) return scene;
    const match = /^data:image\/(png|jpeg|webp);base64,/i.exec(scene.image);
    if (!match) throw new Error("Invalid image in scene " + (index + 1));
    const filename = "shot-" + (index + 1) + "." + match[1].toLowerCase();
    const bytes = Buffer.from(scene.image.slice(match[0].length), "base64");
    writeFileSync(join(assets, filename), bytes, { flag: "wx" });
    return { ...scene, image: "assets/" + filename };
  });
  const data=core.metadata(project);
  for(const [i,v] of (project.tracks||[]).entries()) if(v.file) {
    const name="track-"+i+extname(v.file.name).toLowerCase();
    writeFileSync(join(assets,name),Buffer.from(await v.file.arrayBuffer()),{flag:"wx"});
    data.tracks[i].asset="assets/"+name;
  }
  save(join(dir, "index.html"), playerPage({ ...data, scenes }, audioName));
}

async function render(project, output, audio) {
  if (extname(output).toLowerCase() !== ".mp4") throw new Error("Expected an .mp4 output path.");
  const { renderMP4 } = await import("./render.mjs");
  const temp = mkdtempSync(join(tmpdir(), "ghayl-frames-"));
  try {
    const target = join(temp, "video.mp4");
    await renderMP4(project, target, audio);
    if (!statSync(target).size) throw new Error("The encoder produced an empty file.");
    copyFileSync(target, output, constants.COPYFILE_EXCL);
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

async function main([command, ...args]) {
  if (!command || command === "--help" || command === "-h" || command === "help") {
    console.log(usage);
    return;
  }
  const string = { type: "string" };
  const options = {
    init: { lang: string, template: string },
    import: { lang: string },
    check: {},
    srt: {},
    build: { audio: string },
    render: { audio: string },
  };
  if (!Object.hasOwn(options, command)) throw new Error(usage);
  const { values, positionals } = parseArgs({ args, options: options[command], allowPositionals: true });
  const count = command === "init" || command === "check" ? 1 : 2;
  if (positionals.length !== count || positionals.some((arg) => !arg.trim())) throw new Error(usage);
  const lang = values.lang ?? "ar";
  const template = values.template ?? "launch";
  if (!["ar", "en"].includes(lang)) throw new Error("Use --lang ar or --lang en.");
  if (!core.templates.includes(template)) throw new Error("Unknown template.");
  const [input, output] = positionals;
  if (command === "init") {
    saveProject(input, core.sample(lang, template));
    return;
  }
  if (command !== "check") assertNew(output);
  if (command === "import") {
    saveProject(output, core.fromText(readText(input), lang));
    return;
  }
  const portable = /\.ghayl$/i.test(input);
  const { project, audio } = portable
    ? await globalThis.GhaylPortable.open(await openAsBlob(input))
    : { project: core.validate(JSON.parse(readText(input))) };
  async function withAudio(run) {
    if (!audio || values.audio !== undefined) return run(audioPath(values.audio));
    const dir = mkdtempSync(join(tmpdir(), "ghayl-track-"));
    try {
      const path = join(dir, "audio" + extname(audio.name).toLowerCase());
      writeFileSync(path, Buffer.from(await audio.arrayBuffer()), { flag: "wx" });
      return await run(audioPath(path));
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  switch (command) {
    case "check": {
      const [width, height] = core.size(project);
      console.log(JSON.stringify({
        ok: true, scenes: project.scenes.length, duration: core.duration(project), width, height,
      }));
      break;
    }
    case "srt":
      save(output, core.srt(project));
      break;
    case "build":
      await withAudio(path => build(project, output, path));
      break;
    case "render":
      await withAudio(path => render(project, output, path));
      break;
  }
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  const message = String(error?.message ?? error).replace(/[\x00-\x08\x0b-\x1f\x7f]/g, " ");
  console.error("Ghayl Frames: " + message);
  process.exitCode = 1;
}
