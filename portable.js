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
  function pack(project, audio) {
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
  globalThis.GhaylPortable = Object.freeze({ open, pack, audioType });
})();
