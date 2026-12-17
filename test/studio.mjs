import {chromium} from "playwright-core";
import {execFileSync} from "node:child_process";
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import assert from "node:assert/strict";
import "../core.js";
import "../portable.js";
const run=(cmd,...args)=>execFileSync(cmd,args,{windowsHide:true,encoding:"utf8",timeout:180000});
const dir=mkdtempSync(join(tmpdir(),"frames-studio-"));
const clip=join(dir,"clip.mp4"),wave=join(dir,"tone.wav"),file=join(dir,"studio.ghayl");
const browser=await chromium.launch({channel:"chrome",chromiumSandbox:true});
try {
  run("ffmpeg","-v","error","-f","lavfi","-i","testsrc2=size=320x180:rate=30:duration=2",
    "-f","lavfi","-i","sine=frequency=330:duration=2","-c:v","libx264","-pix_fmt","yuv420p","-c:a","aac",clip);
  run("ffmpeg","-v","error","-f","lavfi","-i","sine=frequency=710:duration=2",wave);
  const p=await browser.newPage({viewport:{width:390,height:840},locale:"ar"});
  p.setDefaultTimeout(15000);
  const errors=[];
  p.on("pageerror",e=>{errors.push(e.message);console.error(e.message);});
  p.on("dialog",d=>d.accept());
  const el=id=>p.locator("#"+id);
  const fill=async(id,v)=>{
    await el(id).fill(String(v));
    await el(id).dispatchEvent("change");
  };
  const url=new URL("../Ghayl-Frames.html?lang=ar",import.meta.url).href;
  await p.goto(url);
  const model=GhaylCore.fromText("المشهد الأول","ar");
  model.scenes[0].seconds=1.5;
  await el("projectFile").setInputFiles({name:"short.json",mimeType:"application/json",buffer:Buffer.from(JSON.stringify(model))});
  await p.waitForFunction(()=>document.querySelector("#seconds").value==="1.5");
  await el("videoFile").setInputFiles(clip);
  await el("clipOffset").waitFor();
  await fill("clipOffset",.5);
  await fill("clipLength",1.5);
  await fill("clipVolume",15);
  for (const kind of ["voice","music","sfx"]) {
    await el(kind+"File").setInputFiles(wave);
    await p.locator("#lanes ."+kind).waitFor();
    await fill("clipLength",1.5);
    await fill("clipVolume",26);
  }
  await el("addtext").click();
  await fill("overlay","طبقة متحركة");
  await fill("clipLength",1.5);
  await fill("ax",30); await el("keyPose").click();
  await fill("goFrame",21); await fill("ax",70);
  await el("easing").selectOption("in");await el("keyPose").click();
  assert.equal(await p.locator("#keysList button").count(),2);
  await el("subtitleFile").setInputFiles({name:"test.srt",mimeType:"application/x-subrip",
    buffer:Buffer.from("1\n00:00:00,033 --> 00:00:01,250\nترجمة عربية")});
  await p.waitForFunction(()=>document.querySelector("#cues").value.includes("عربية"));
  await el("cues").fill("1\n00:00:00,033 --> 00:00:01,250\nترجمة معدلة");
  await el("applySubs").click();
  await el("definition").selectOption("1080");
  await el("quality").selectOption("compact");
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.waitForFunction(()=>document.querySelector("#draftState").textContent.includes("محفوظ على الجهاز"));
  const download=async (id,path)=>{
    const d=p.waitForEvent("download");await el(id).click();await (await d).saveAs(path);
  };
  await download("save",file);
  const {project}=await GhaylPortable.open(new Blob([readFileSync(file)]));
  assert.equal(project.tracks.length,5);
  assert.equal(project.tracks[0].offset,15);
  assert.equal(project.tracks[4].keys[1].x,70);
  assert.equal(project.captions[0].text,"ترجمة معدلة");
  assert.equal(GhaylCore.duration(project),1.5);
  console.log("Trim, tracks, SRT and keyframes preserved");
  await p.reload();
  await el("resume").click();
  await p.locator("#lanes .video").waitFor();
  await download("save",join(dir,"restored.ghayl"));
  assert.deepEqual(readFileSync(join(dir,"restored.ghayl")),readFileSync(file));
  await el("export").click();
  await el("closeExport").waitFor({timeout:35000});
  assert.ok(await el("videoLink").isVisible(),await el("exportMessage").textContent());
  const movie=join(dir,"capture."+((await el("videoLink").getAttribute("download")).split(".").pop()));
  await download("videoLink",movie);
  function probe(path) {
    return JSON.parse(run("ffprobe","-v","error","-show_streams","-of","json",path)).streams;
  }
  const capture=probe(movie);
  assert.ok(capture.some(t=>t.codec_type==="audio"));
  assert.equal(capture.find(t=>t.codec_type==="video").width,1920);
  // The coloured test pattern must be visible throughout the recording.
  // A fallback background with correctly mixed audio is still a failed export.
  const raw=execFileSync("ffmpeg",["-v","error","-i",movie,"-vf","fps=4,scale=48:27",
    "-pix_fmt","rgb24","-f","rawvideo","pipe:1"],{windowsHide:true});
  const stride=48*27*3;
  assert.ok(raw.length>=stride*3);
  for(let k=0;k+stride<=raw.length;k+=stride) {
    let reds=0;
    for(let i=k;i<k+stride;i+=3) if(raw[i]>155 && raw[i+1]<110 && raw[i+2]<110) reds++;
    assert.ok(reds>12,"Missing video pixels at sample "+k/stride);
  }
  console.log("1080p browser export, clip pixels and draft recovery passed");
  await el("closeExport").click();
  run(process.execPath,"cli.mjs","build",file,join(dir,"player"));
  await p.goto(new URL("file:///"+join(dir,"player","index.html").replaceAll("\\","/").replace(/^\//,"")).href);
  await p.waitForFunction(()=>!document.getElementById("play").disabled);
  await el("play").click();
  await p.waitForFunction(()=>+document.getElementById("seek").value>0.3);
  assert.deepEqual(errors,[]);
  await p.close();
  const output=join(dir,"render.mp4");
  run(process.execPath,"cli.mjs","render",file,output);
  const streams=probe(output);
  const video=streams.find(t=>t.codec_type==="video");
  assert.equal(video.width,1920);assert.equal(video.height,1080);
  assert.equal(video.nb_frames,"45");
  assert.ok(streams.some(t=>t.codec_name==="aac"));
  const short={...model,resolution:"2160",quality:"high"};
  short.scenes[0].seconds=0.2;
  writeFileSync(join(dir,"4k.json"),JSON.stringify(short));
  run(process.execPath,"cli.mjs","render",join(dir,"4k.json"),join(dir,"4k.mp4"));
  const [uhd]=probe(join(dir,"4k.mp4"));
  assert.deepEqual([uhd.width,uhd.height,uhd.nb_frames],[3840,2160,"6"]);
  console.log("Local player, 45-frame 1080p MP4 with AAC and six-frame 4K render passed");
} finally {
  await browser.close();
  rmSync(dir,{recursive:true,force:true,maxRetries:4});
}
