import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
import "../core.js";

const dir = mkdtempSync(join(tmpdir(), "frames-film-"));
try {
  const audio = join(dir, "track.wav");
  const project = join(dir, "test.json");
  const output = resolve(process.argv[2] || join(dir, "out.mp4"));
  const p = globalThis.GhaylCore.sample("ar","launch");
  p.scenes.forEach(scene => scene.seconds = 2);
  writeFileSync(project,JSON.stringify(p));
  execFileSync("ffmpeg",["-loglevel","error","-f","lavfi","-i","sine=frequency=440:duration=0.12","-af","volume=0.04",audio]);
  execFileSync(process.execPath,["cli.mjs","render",project,output,"--audio",audio],{stdio:"inherit"});
  const probe = JSON.parse(execFileSync("ffprobe",["-v","error","-show_streams","-of","json",output]));
  const v = probe.streams.find(s => s.codec_type==="video");
  const a = probe.streams.find(s => s.codec_type==="audio");
  assert.equal(v.codec_name,"h264");
  assert.equal(a.codec_name,"aac");
  assert.equal(v.width,1280);
  assert.equal(v.height,720);
  assert.equal(v.pix_fmt,"yuv420p");
  assert.equal(Number(v.nb_frames),180);
  assert.ok(Math.abs(Number(a.duration)-6)<0.1);
  const file = readFileSync(output);
  assert.ok(file.indexOf("moov") < file.indexOf("mdat"));
  const hashes = execFileSync("ffmpeg",["-loglevel","error","-i",output,"-vf","fps=1","-f","framemd5","-an","-"],{encoding:"utf8"});
  assert.equal(new Set(hashes.trim().split("\n").filter(s=>s.startsWith("0,")).map(s=>s.split(",").pop())).size,6);
  console.log("180 frames at 30 fps, 1280×720 H.264, 6s AAC, fast start, six distinct samples");
} finally {
  rmSync(dir,{recursive:true,force:true});
}
