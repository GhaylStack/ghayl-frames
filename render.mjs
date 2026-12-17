// Local frame-by-frame MP4 backend. Only the render command needs a browser driver.
import { spawn, execFile } from "node:child_process";
import { once } from "node:events";
import { stat, mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { promisify } from "node:util";
import { join, extname, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import "./core.js";

const fps = 30;
const demuxers = new Map([
  [".mp3", "mp3"],
  [".m4a", "mov"],
  [".wav", "wav"],
  [".ogg", "ogg"],
  [".opus", "ogg"],
  [".aac", "aac"],
  [".flac", "flac"],
]);

async function encoderArgs(output, audio, duration, p, files) {
  const args = [
    "-hide_banner", "-loglevel", "error", "-nostdin", "-n",
    "-f", "image2pipe", "-framerate", String(fps), "-c:v", "png", "-i", "pipe:0",
  ];
  const filters=[];
  if (audio) {
    const demuxer = demuxers.get(extname(audio).toLowerCase());
    if (!demuxer || !isAbsolute(audio) || !(await stat(audio)).isFile()) {
      throw new Error("Choose a local MP3, M4A, WAV, OGG, Opus, AAC or FLAC audio file.");
    }
    // Select exactly one local demuxer. Never interpret playlists or network inputs.
    args.push("-protocol_whitelist", "file", "-f", demuxer, "-i", audio);
  }
  if(audio) filters.push("[1:a:0]volume="+(p.volume??100)/100+"[m0]");
  for(const {path,format,t} of files) {
    if(!t.volume) continue;
    const input=["-protocol_whitelist","file","-f",format,"-i",path];
    if(t.kind==="video") {
      const {stdout}=await promisify(execFile)("ffprobe",["-v","error","-select_streams","a:0",
        "-show_entries","stream=index","-of","csv=p=0",...input],{windowsHide:true,timeout:30000});
      if(!stdout.trim()) continue;
    }
    args.push(...input);
    const n=filters.length;
    filters.push("["+(n+1)+":a:0]atrim=start="+t.offset/30+":duration="+t.length/30+
      ",asetpts=PTS-STARTPTS,volume="+t.volume/100+",aresample=48000,adelay="+(t.start*1600)+"S:all=1[m"+n+"]");
  }
  args.push("-map","0:v:0");
  if(filters.length) {
    const inputs=filters.map((_,i)=>"[m"+i+"]").join("");
    args.push("-filter_complex",filters.join(";")+";"+inputs+"amix=inputs="+filters.length+
      ":normalize=0,apad[mix]","-map","[mix]","-c:a","aac","-ar","48000","-ac","2","-b:a","192k");
  }
  return args.concat(
    "-map_metadata", "-1", "-map_chapters", "-1", "-t", String(duration),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", ({compact:"25",balanced:"18",high:"15"}[p.quality]||"18"), "-pix_fmt", "yuv420p",
    "-movflags", "+faststart", "-f", "mp4", output,
  );
}

async function prepare(browser, project, files) {
  const page = await browser.newPage({ offline: true, serviceWorkers: "block" });
  await page.setContent(
    '<!doctype html><meta charset="utf-8">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; ' +
      'img-src data:; media-src blob:; script-src \'unsafe-inline\'"><canvas></canvas><input type="file" multiple>',
  );
  for (const script of ["./core.js", "./draw.js", "./media.js"]) {
    await page.addScriptTag({ path: fileURLToPath(new URL(script, import.meta.url)) });
  }

  if(files.length) await page.locator("input").setInputFiles(files.map(f=>f.path),{timeout:60000});
  // Structured arguments keep author text out of HTML and JavaScript source.
  await page.evaluate(async (p) => {
    const media=globalThis.GhaylMedia.create();
    const inputs=document.querySelector("input").files;
    let i=0;
    for(const t of p.tracks||[]) if(t.kind!=="text") t.file=inputs[i++];
    media.set(p);
    await media.loaded();
    const canvas = document.querySelector("canvas");
    [canvas.width, canvas.height] = globalThis.GhaylCore.size(p);
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) throw new Error("Cannot initialize a 2D canvas.");
    const images = await globalThis.GhaylCore.loadImages(p);
    await document.fonts.ready;
    globalThis.drawFrame = async (seconds) => {
      await media.seek(seconds);
      globalThis.GhaylDraw(context,p,seconds,images,media);
      const png = canvas.toDataURL("image/png");
      if (!png.startsWith("data:image/png;base64,")) throw new Error("PNG encoding failed.");
      return png.slice(png.indexOf(",") + 1);
    };
  }, globalThis.GhaylCore.metadata(project));
  return page;
}

async function encode(page, args, frames, signal) {
  const child = spawn("ffmpeg", args, { stdio: ["pipe", "ignore", "pipe"], windowsHide: true });
  const closed = new Promise((resolve) => child.once("close", resolve));
  const stop = () => {
    if (child.pid && child.exitCode === null && child.signalCode === null) child.kill("SIGKILL");
  };
  signal.addEventListener("abort", stop, { once: true });
  let errors = "";
  let streamError;
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (text) => {
    errors = (errors + text).slice(-2048);
  });
  child.stdin.on("error", (err) => {
    streamError = err;
  });
  try {
    await once(child, "spawn");
    for (let i = 0; i < frames; i++) {
      signal.throwIfAborted();
      if (streamError || child.stdin.destroyed) throw streamError ?? new Error("Encoder stopped.");
      const png = await page.evaluate((seconds) => globalThis.drawFrame(seconds), i / fps);
      // Do not queue the next canvas read until this frame has reached the pipe.
      await new Promise((resolve, reject) => {
        child.stdin.write(Buffer.from(png, "base64"), (err) => (err ? reject(err) : resolve()));
      });
    }
    child.stdin.end();
    if ((await closed) !== 0 || streamError) throw streamError ?? new Error("Encoder stopped.");
  } catch (err) {
    stop();
    await closed;
    signal.throwIfAborted();
    if (err.code === "ENOENT") throw new Error("Install FFmpeg and add ffmpeg to PATH.");
    if (errors.trim()) throw new Error("FFmpeg: " + errors.trim(), { cause: err });
    throw err;
  } finally {
    signal.removeEventListener("abort", stop);
    child.stdin.destroy();
  }
}

// The CLI supplies a private staging path, publishes a completed file exclusively,
// and removes its staging directory on both success and failure.
export async function renderMP4(project, output, audio = null) {
  if (!isAbsolute(output) || extname(output).toLowerCase() !== ".mp4") {
    throw new Error("Use an absolute MP4 output path.");
  }
  const executablePath = process.env.GHAYL_CHROME;
  if (executablePath && !isAbsolute(executablePath)) {
    throw new Error("GHAYL_CHROME must point to an absolute Chrome or Chromium executable.");
  }
  const p = globalThis.GhaylCore.validate(project);
  const duration = globalThis.GhaylCore.duration(p);
  const { chromium } = await import("playwright-core").catch((error) => {
    if (error.code !== "ERR_MODULE_NOT_FOUND") throw error;
    throw new Error("Install playwright-core alongside the CLI to export MP4.");
  });
  const controller = new AbortController();
  const { signal } = controller;
  let browser, staging;
  const interrupt = () => {
    controller.abort(new Error("Render interrupted."));
    void browser?.close().catch(() => {});
  };
  const signals = ["SIGINT", "SIGTERM", "SIGHUP"];
  for (const name of signals) process.once(name, interrupt);
  try {
    const files=[];
    if(p.tracks?.some(t=>t.file)) {
      staging=await mkdtemp(join(tmpdir(),"ghayl-media-"));
      for(const t of p.tracks) if(t.file) {
        const ext=extname(t.file.name).toLowerCase();
        const format=t.kind==="video" ? (ext===".webm"?"matroska":[".mp4",".mov",".m4v"].includes(ext)?"mov":null) : demuxers.get(ext);
        if(!format) throw Error("Unsupported media extension");
        const path=join(staging,files.length+ext);
        await writeFile(path,t.file.stream(),{flag:"wx"});
        files.push({path,format,t});
      }
    }
    const args=await encoderArgs(output,audio,duration,p,files);
    browser = await chromium.launch({
      ...(executablePath ? { executablePath } : { channel: "chrome" }),
      headless: true,
      chromiumSandbox: true,
      handleSIGINT: false,
      handleSIGTERM: false,
      handleSIGHUP: false,
    });
    signal.throwIfAborted();
    const page = await prepare(browser,p,files);
    signal.throwIfAborted();
    await encode(page, args, Math.round(duration * fps), signal);
  } catch (err) {
    signal.throwIfAborted();
    throw err;
  } finally {
    for (const name of signals) process.off(name, interrupt);
    await browser?.close();
    if(staging) await rm(staging,{recursive:true,force:true,maxRetries:3});
  }
}
