import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import "../core.js";
import "../portable.js";

const C = globalThis.GhaylCore;
for (const lang of ["en","ar"]) for (const name of ["launch","tutorial","story"]) {
  test(lang + " " + name + " project matches its editable example", () => {
    const p = C.sample(lang,name);
    assert.deepEqual(p, JSON.parse(readFileSync(new URL("../examples/" + name + "-" + lang + ".json",import.meta.url))));
    const length = C.duration(p);
    let position = 0;
    for (const [index,s] of p.scenes.entries()) {
      assert.equal(C.locate(p,position).index,index);
      assert.equal(C.locate(p,position + s.seconds - .01).scene,s);
      position += s.seconds;
    }
    assert.equal(position,length);
    assert.equal(C.locate(p,-1).local,0);
    assert.equal(C.locate(p,Infinity).local,p.scenes.at(-1).seconds);
    assert.deepEqual(C.validate(p),p);
  });
}
test("reject invalid formats, HTML images, bad durations and very long input", () => {
  const p = C.sample();
  for (const change of [{format:"toString"},{theme:"__proto__"},{version:0},{scenes:[]},
    {scenes:Array(41).fill(p.scenes[0])}]) assert.throws(() => C.validate({...p,...change}));
  for (const change of [{image:"https://example.org/x"},{image:"data:image/svg+xml;base64,PHN2Zz4="},
    {seconds:0},{seconds:0.001},{seconds:"3"},{seconds:31},{title:" "},{body:"a".repeat(381)}])
    assert.throws(() => C.validate({...p,scenes:[{...p.scenes[0],...change}]}));
  assert.throws(() => C.fromText(""));
  assert.throws(() => C.fromText("a\n\n".repeat(41)));
});
test("RTL paragraphs, CRLF, multiline title and SRT boundaries", () => {
  const p = C.fromText("# عُمان\r\nنزوى\r\n \r\nمسقط\r\n<video>","ar");
  assert.equal(p.scenes[0].title,"عُمان");
  assert.equal(p.scenes[0].body,"نزوى");
  assert.match(C.srt(p),/00:00:03,000 --> 00:00:06,000\nمسقط\n&lt;video&gt;/);
  assert.deepEqual(C.size({...p,format:"square"}),[1080,1080]);
});
test("CLI preserves existing work and escapes player text", t => {
  const dir = mkdtempSync(join(tmpdir(),"frames-spec-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const call = (...args) => spawnSync(process.execPath,["cli.mjs",...args],{encoding:"utf8"});
  const input = join(dir,"brief.txt"), project = join(dir,"video.json");
  const player = join(dir,"player"), captions = join(dir,"sub.srt");
  writeFileSync(input,"فيلم\n</script><script>alert(42)</script>\n\nالنهاية");
  assert.equal(call("import",input,project).status,0);
  const first = readFileSync(project,"utf8");
  assert.notEqual(call("init",project).status,0);
  assert.equal(readFileSync(project,"utf8"),first);
  assert.equal(JSON.parse(call("check",project).stdout).scenes,2);
  assert.equal(call("build",project,player).status,0);
  assert.notEqual(call("build",project,player).status,0);
  assert.doesNotMatch(readFileSync(join(player,"index.html"),"utf8"),/<script>alert\(42\)/);
  assert.equal(call("srt",project,captions).status,0);
  assert.match(readFileSync(captions,"utf8"),/النهاية/);
});

test("legacy projects, transition validation and audio levels", () => {
  const p = C.sample("ar", "tutorial");
  assert.equal(C.validate(p).scenes[0].transition, undefined);
  const before = C.srt(p);
  p.scenes[1].transition = "dissolve";
  p.volume = 0;
  assert.deepEqual(C.validate(p), p);
  assert.equal(C.srt(p), before);
  for (const volume of [-1, 101, "100", 0.1, null])
    assert.throws(() => C.validate({ ...p, volume }));
  p.scenes[1].transition = "invalid";
  assert.throws(() => C.validate(p));
});

test("portable file round trip, byte limits, CLI extraction and audio override", async t => {
  const P = globalThis.GhaylPortable;
  const dir = mkdtempSync(join(tmpdir(),"frames-audio-"));
  t.after(() => rmSync(dir,{recursive:true,force:true}));
  const project = { ...C.sample(), volume: 42 };
  const audio = new File([new Uint8Array([0, 17, 255, 8])], "صوت.wav");
  const blob = P.pack(project, audio);
  const restored = await P.open(blob);
  assert.deepEqual(restored.project,project);
  assert.equal(restored.audio.name,audio.name);
  assert.deepEqual(await restored.audio.arrayBuffer(),await audio.arrayBuffer());
  await assert.rejects(P.open(blob.slice(0,-1)));
  await assert.rejects(P.open(new Blob(["G".repeat(100)])));
  for (const name of ["../voice.wav","link.html","voice.wav.exe","audio\\bad.wav"])
    assert.throws(() => P.audioType(name, 1));
  assert.throws(() => P.audioType("voice.wav", 96 * 1024 * 1024 + 1));
  const file = join(dir,"show.ghayl");
  writeFileSync(file,new Uint8Array(await blob.arrayBuffer()));
  const call = (cmd,...args) => {
    const r = spawnSync(process.execPath,["cli.mjs",cmd,file,...args],{encoding:"utf8"});
    assert.equal(r.status,0,r.stderr);
    return r.stdout;
  };
  assert.equal(JSON.parse(call("check")).duration,13);
  call("build",join(dir,"player"));
  assert.deepEqual([...readFileSync(join(dir,"player","assets","audio.wav"))],[0,17,255,8]);
  writeFileSync(join(dir,"new.mp3"),"alternate");
  call("build",join(dir,"new"),"--audio",join(dir,"new.mp3"));
  assert.equal(readFileSync(join(dir,"new","assets","audio.mp3"),"utf8"),"alternate");
});

test("large projects retain strict byte and image limits during incremental edits", () => {
  const run = C.createValidator();
  const sample = C.sample();
  const image = "data:image/png;base64,iVBORw0KGgoA" + "AAAA".repeat(699045);
  const scene = { ...sample.scenes[0], image };
  const project = { ...sample, scenes: Array(5).fill(scene) };
  assert.equal(run(project).scenes.length, 5);
  const invalid = { ...scene, image: image.slice(0,-1) + "!" };
  assert.throws(() => run({ ...sample, scenes:[invalid] }));
  assert.throws(() => run({ ...sample, scenes:Array(7).fill(scene) }));
  const pad = { ...scene, body: "م".repeat(380) };
  assert.throws(() => run({ ...sample, scenes:Array(6).fill(pad) }));
  assert.equal(run(project).scenes[0].image, image);
});

test("40 scenes and exact end times across a 20-minute project", () => {
  const p = C.sample("ar");
  p.scenes = Array.from({ length:40 }, (_, i) => ({ ...p.scenes[i%3], seconds:30 }));
  const q = C.validate(p);
  assert.equal(C.duration(q), 1200);
  assert.equal(C.locate(q, 1199.99).index, 39);
  assert.match(C.srt(q), /00:19:30,000 --> 00:20:00,000/);
});

test("offline guides and search indexes cover the same bilingual topics", () => {
  const read = file => readFileSync(new URL("../docs/" + file,import.meta.url),"utf8");
  const catalogs = ["ar","en"].map(lang => {
    const rows = JSON.parse(read("search-" + lang + ".json"));
    assert.ok(rows.length >= 8);
    for (const row of rows) {
      assert.match(row.url,/^[a-z0-9-]+\/$/);
      assert.ok(read(lang + "/" + row.url + "index.html").includes(row.title));
      assert.ok(read(lang + "/index.html").includes(row.url + "index.html"));
    }
    return rows.map(row => row.url);
  });
  assert.deepEqual(catalogs[0],catalogs[1]);
});

test("Fractional scenes, custom transitions and precise caption timestamps",()=>{
  const p=C.sample("en");
  p.scenes[0].seconds=2.1;
  p.scenes[1].seconds=1/30;
  p.scenes[1].transition="iris";
  p.scenes[1].fade=17;
  const q=C.validate(p);
  assert.equal(C.locate(q,64/30).index,2);
  assert.match(C.srt(q),/00:00:02,100 --> 00:00:02,133/);
  q.captions=C.parseSrt("1\r\n00:00:00,011 --> 00:00:02,338\r\nأهلا\nworld");
  assert.deepEqual(C.parseSrt(C.srt(q)),q.captions);
  assert.throws(()=>C.parseSrt("1\n00:00:02,000 --> 00:00:01,000\nNo"));
  assert.throws(()=>C.validate({...p,captions:[...q.captions,...q.captions]}));
  assert.deepEqual(C.size({...q,format:"vertical",resolution:"2160"}),[2160,3840]);
  for(const kind of C.templates) for(const lang of ["ar","en"]) assert.ok(C.sample(lang,kind).scenes.length>=2);
});

test("Track timing, interpolation, media container bounds and video bytes",async()=>{
  const video=new File([new Uint8Array([17,22,39])],"demo.mp4",{type:"video/mp4"});
  const audio=new File(["hello"],"test.wav",{type:"audio/wav"});
  const clip={kind:"video",file:video,frames:60,length:40,start:10,offset:20,x:20,keys:[{at:20,x:100,curve:"in"}]};
  const p=C.validate({...C.sample("ar"),tracks:[clip,{kind:"music",length:12,frames:30,start:8,file:audio}]});
  assert.equal(C.pose(p.tracks[0],10).x,40);
  assert.equal(C.pose(p.tracks[0],20).x,100);
  for(const invalid of [{offset:21},{start:-1},{length:0},{file:{}},{volume:150},{keys:[{at:2},{at:2}]}])
    assert.throws(()=>C.validate({...p,tracks:[{...clip,...invalid}]}));
  const P=globalThis.GhaylPortable;
  const bin=P.pack(p,audio);
  const restored=await P.open(bin);
  assert.deepEqual(await restored.project.tracks[0].file.arrayBuffer(),await video.arrayBuffer());
  assert.equal(await restored.audio.text(),"hello");
  assert.equal(await restored.project.tracks[1].file.text(),"hello");
  await assert.rejects(P.open(bin.slice(0,-1)));
  await assert.rejects(P.open(new Blob([bin,"extra"])));
});
