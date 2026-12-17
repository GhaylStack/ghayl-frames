// Keep the lightweight library index separate from large media. All changes to
// one draft commit atomically, including its audio and its library entry.
(() => {
  "use strict";
  let connection;
  function connect() {
    if (connection) return connection;
    return connection = new Promise((resolve, reject) => {
      const request = indexedDB.open("ghayl-frames-library", 1);
      request.onupgradeneeded = () => {
        for (const store of ["index", "project", "audio"]) request.result.createObjectStore(store);
      };
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    });
  }
  async function transaction(stores, mode, run) {
    const db = await connect();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(stores, mode);
      const store = key => tx.objectStore(key);
      tx.onabort = () => reject(tx.error || Error("Draft changed"));
      let result;
      tx.oncomplete = () => resolve(result?.());
      try { result = run(store, tx); }
      catch (error) { tx.abort(); reject(error); }
    });
  }
  function list() {
    return transaction(["index"], "readonly", store => {
      const items = store("index").getAll();
      return () => items.result.sort((a, b) => b.time - a.time);
    });
  }
  const stores = ["index", "project", "audio"];
  function read(id) {
    return transaction(stores, "readonly", store => {
      const data = store("project").get(id);
      const audio = store("audio").get(id);
      const info = store("index").get(id);
      return () => ({ project: data.result, audio: audio.result, info: info.result });
    });
  }
  function change(id, version, data) {
    return transaction(stores, "readwrite", (store, tx) => {
      const row = store("index").get(id);
      row.onsuccess = () => {
        // Another tab has saved or deleted this entry in the meantime.
        if ((row.result?.version ?? 0) !== version) return tx.abort();
        if (!data) {
          for (const key of stores) store(key).delete(id);
          return;
        }
        const { project, audio, cursor } = data;
        store("index").put({
          id, name: project.name, time: Date.now(), version: version + 1,
          seconds: globalThis.GhaylCore.duration(project), cursor, sound: !!audio,
        }, id);
        store("project").put(project, id);
        if (data.updateAudio) {
          if (audio) store("audio").put(audio, id);
          else store("audio").delete(id);
        }
      };
    });
  }
  globalThis.GhaylDrafts = Object.freeze({ list, read, change });
})();
