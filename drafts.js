// Use the 1.1 stores and keys. Flip project slots atomically and only
// replace audio on an actual edit. Old records used slot zero and File.
(() => {
  "use strict";
  const stores = ["index", "project", "audio"];
  const slotKey = (id, slot) => slot ? [id, 1] : id;
  const timeout = () => Error("Draft storage timed out");
  let connection;
  function connect() {
    if (connection) return connection;
    connection = new Promise((resolve, reject) => {
      const request = indexedDB.open("ghayl-frames-library", 1);
      let expired = false;
      const timer = setTimeout(() => { expired = true; reject(timeout()); }, 8000);
      request.onupgradeneeded = () => {
        for (const store of stores) request.result.createObjectStore(store);
      };
      request.onerror = () => { clearTimeout(timer); reject(request.error); };
      request.onsuccess = () => {
        clearTimeout(timer);
        const db = request.result;
        if (expired) return db.close();
        db.onclose = db.onversionchange = () => { db.close(); connection = null; };
        resolve(db);
      };
    }).catch(error => { connection = null; throw error; });
    return connection;
  }
  async function transaction(names, mode, run) {
    const db = await connect();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(names, mode);
      const store = name => tx.objectStore(name);
      const timer = setTimeout(() => {
        try { tx.abort(); } catch { /* Already finishing. */ }
        reject(timeout());
      }, 15000);
      let result, failure;
      function stop(error) { failure = error; tx.abort(); }
      tx.onabort = () => {
        clearTimeout(timer);
        reject(failure || tx.error || Error("Draft write failed"));
      };
      tx.oncomplete = () => {
        clearTimeout(timer);
        try { resolve(result?.()); } catch (error) { reject(error); }
      };
      try { result = run(store, stop); } catch (error) { stop(error); }
    });
  }
  function list() {
    return transaction(["index"], "readonly", store => {
      const items = store("index").getAll();
      return () => items.result.sort((a, b) => b.time - a.time);
    });
  }
  function read(id, previous = false) {
    return transaction(stores, "readonly", (store, stop) => {
      const row = store("index").get(id);
      let project, audio, info;
      row.onsuccess = () => {
        info = previous ? row.result?.previous : row.result;
        if (!info) return stop(Error("Missing draft"));
        project = store("project").get(slotKey(id, info.slot));
        if (info.sound || info.media) audio = store("audio").get(slotKey(id, info.audioSlot));
      };
      return () => {
        let sound = audio?.result;
        if (info.media) {
          let i=0;
          for(const t of project.result.tracks) if(t.kind!=="text") {
            const f=sound.clips[i++];
            t.file=new File([f.data],f.name,{type:f.type});
          }
          sound=sound.voice;
        }
        if (info.sound && !sound) throw Error("Missing audio");
        if (sound?.data instanceof ArrayBuffer)
          sound = new File([sound.data], sound.name, { type: sound.type });
        return { project: project.result, info, audio: sound };
      };
    });
  }
  async function change(id, version, data) {
    // Store bytes, not file handles. WebKit can stall on Blob writes.
    const file = data?.updateAudio && data.audio;
    const bytes = async f=>({name:f.name,type:f.type,data:await f.arrayBuffer()});
    const files=(data?.project.tracks||[]).map(t=>t.file).filter(Boolean);
    const voice=file && await bytes(file);
    const audio=files.length && data.updateAudio ? {voice,clips:await Promise.all(files.map(bytes))} : voice;
    return transaction(stores, "readwrite", (store, stop) => {
      const row = store("index").get(id);
      row.onsuccess = () => {
        const old = row.result;
        if ((old?.version ?? 0) !== version)
          return stop(new DOMException("Draft changed in another tab", "VersionError"));
        if (!data) {
          for (const key of stores) {
            store(key).delete(id);
            if (key !== "index") store(key).delete([id, 1]);
          }
          return;
        }
        const { project, cursor } = data;
        const slot = old && !old.slot ? 1 : 0;
        const oldAudio = old?.audioSlot || 0;
        const audioSlot = data.updateAudio ? 1 - oldAudio : oldAudio;
        const previous = old && { ...old, previous: undefined };
        const info = {
          id, name: project.name, time: Date.now(), version: version + 1,
          seconds: globalThis.GhaylCore.duration(project), cursor,
          sound: !!data.audio, media:!!files.length, slot, audioSlot, previous
        };
        store("project").put(globalThis.GhaylCore.metadata(project), slotKey(id, slot));
        if (audio) store("audio").put(audio, slotKey(id, audioSlot));
        for (const n of [0, 1]) {
          if (((info.sound || info.media) && audioSlot === n) || ((old?.sound || old?.media) && oldAudio === n)) continue;
          store("audio").delete(slotKey(id, n));
        }
        store("index").put(info, id);
      };
    });
  }
  globalThis.GhaylDrafts = Object.freeze({ list, read, change });
})();
