// A small header keeps the audio as raw bytes instead of inflating it into JSON.
(() => {
  "use strict";
  const MiB = 1024 * 1024;
  const formats = new Map(Object.entries({
    mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav", ogg: "audio/ogg",
    opus: "audio/ogg", aac: "audio/aac", flac: "audio/flac",
  }));
  function check(value) {
    if (!value) throw Error("Invalid .ghayl file · ملف غيل غير صالح");
  }
  function audioType(name, size) {
    const ext = typeof name === "string" && /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
    if (!formats.has(ext) || name.length > 255 || /[\\/:<>\x00-\x1f]/.test(name) ||
        !Number.isInteger(size) || size <= 0 || size > 96 * MiB)
      throw Error("Use MP3, M4A, WAV, OGG, Opus, AAC or FLAC up to 96 MiB · اختر ملف صوت مدعومًا حتى ٩٦ ميبيبايت");
    return formats.get(ext);
  }
  function mediaType(kind,name,size) {
    if (kind!=="video") return audioType(name,size);
    check(typeof name==="string" && name.length<=255 && !/[\\/:<>\x00-\x1f]/.test(name) &&
      Number.isInteger(size) && size>0 && size<=256*MiB && /\.(mp4|webm|mov|m4v)$/i.test(name));
    return /\.webm$/i.test(name)?"video/webm":/\.mov$/i.test(name)?"video/quicktime":"video/mp4";
  }
  function multi(project,audio) {
    const core=globalThis.GhaylCore;
    const p=core.validate(project);
    const raw=[];
    const describe=(file,kind)=>{
      if(!file) return null;
      mediaType(kind,file.name,file.size);
      raw.push(file);
      return [file.name,file.size];
    };
    const files=[describe(audio,"voice"),...p.tracks.map(t=>describe(t.file,t.kind))];
    const body=new Blob([JSON.stringify({project:core.metadata(p),files})]);
    check(body.size<=17*MiB);
    const head=new DataView(new ArrayBuffer(8));
    head.setUint32(0,0x47484632);
    head.setUint32(4,body.size);
    return new Blob([head,body,...raw],{type:"application/octet-stream"});
  }
  async function readMulti(file,size) {
    check(size<=17*MiB && file.size<=369*MiB);
    const {project,files}=JSON.parse(await file.slice(8,8+size).text());
    check(Array.isArray(files) && Array.isArray(project?.tracks) && files.length<=25 &&
      files.length===project.tracks.length+1);
    let pos=8+size;
    function take(descriptor,kind) {
      check(Array.isArray(descriptor));
      const [name,n]=descriptor;
      const type=mediaType(kind,name,n);
      check(pos+n<=file.size);
      const f=new File([file.slice(pos,pos+n)],name,{type});
      pos+=n;
      return f;
    }
    const audio=files[0] ? take(files[0],"voice") : null;
    project.tracks.forEach((t,i)=>{
      if(t.kind==="text") check(files[i+1]===null);
      else t.file=take(files[i+1],t.kind);
    });
    check(pos===file.size);
    return {project:globalThis.GhaylCore.validate(project),audio};
  }
  function pack(project, audio) {
    if (project.tracks?.some(v=>v.file)) return multi(project,audio);
    audioType(audio.name, audio.size);
    const body = new Blob([JSON.stringify(globalThis.GhaylCore.validate(project))]);
    const name = new Blob([audio.name]);
    check(body.size <= 16 * MiB);
    const header = new DataView(new ArrayBuffer(16));
    header.setUint32(0, 0x47484631); // GHF1
    header.setUint32(4, body.size);
    header.setUint32(8, name.size);
    header.setUint32(12, audio.size);
    return new Blob([header, body, name, audio], { type: "application/octet-stream" });
  }
  async function open(file) {
    check(file.size >= 16);
    const header = new DataView(await file.slice(0, 16).arrayBuffer());
    if(header.getUint32(0)===0x47484632) return readMulti(file,header.getUint32(4));
    check(header.getUint32(0) === 0x47484631);
    const body = header.getUint32(4), label = header.getUint32(8), bytes = header.getUint32(12);
    check(body <= 16 * MiB && label <= 1024 && file.size === 16 + body + label + bytes);
    const decode = async (start, length) => new TextDecoder("utf-8", { fatal: true })
      .decode(await file.slice(start, start + length).arrayBuffer());
    const name = await decode(16 + body, label);
    const type = audioType(name, bytes);
    const project = globalThis.GhaylCore.validate(JSON.parse(await decode(16, body)));
    return { project, audio: new File([file.slice(16 + body + label)], name, { type }) };
  }
  globalThis.GhaylPortable = Object.freeze({ open, pack, audioType, mediaType });
})();
