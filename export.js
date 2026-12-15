// Browser export runs in real time. The CLI uses a separate frame-by-frame encoder.
(() => {
  "use strict";
  function download(blob, filename) {
    const a = document.createElement("a");
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = filename;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  function supported() {
    return typeof globalThis.MediaRecorder === "function" &&
      typeof globalThis.HTMLCanvasElement?.prototype.captureStream === "function";
  }
  function chooseRecorder(stream, withAudio) {
    const options = [
      withAudio ? "video/mp4;codecs=avc1.42E028,mp4a.40.2" : "video/mp4;codecs=avc1.42E028",
      withAudio ? "video/webm;codecs=vp9,opus" : "video/webm;codecs=vp9",
      withAudio ? "video/webm;codecs=vp8,opus" : "video/webm;codecs=vp8",
      "video/mp4", "video/webm"
    ];
    for (const mimeType of options) {
      try {
        if (MediaRecorder.isTypeSupported(mimeType))
          return new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6000000 });
      } catch { /* Test the next combination offered by this browser. */ }
    }
    throw Error("No supported video encoder · لا يتوفر ترميز فيديو مناسب");
  }
  async function record(project, images, audioFile, progress, signal) {
    signal.throwIfAborted();
    const core = globalThis.GhaylCore;
    const p = core.validate(project);
    const duration = core.duration(p);
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = core.size(p);
    const ctx = canvas.getContext("2d", { alpha: false });
    const draw = seconds => globalThis.GhaylDraw(ctx, p, seconds, images);
    const stream = canvas.captureStream(30);
    let source, audio, recorder, frame, timer;
    try {
      if (audioFile) {
        if (audioFile.size > 96 * 1024 * 1024)
          throw Error("Audio limit is 96 MiB · الحد الأقصى للصوت ٩٦ ميبيبايت");
        audio = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
        await audio.resume();
        const track = await audio.decodeAudioData(await audioFile.arrayBuffer());
        signal.throwIfAborted();
        source = audio.createBufferSource();
        source.buffer = track;
        const dest = audio.createMediaStreamDestination();
        source.connect(dest);
        stream.addTrack(dest.stream.getAudioTracks()[0]);
      }
      recorder = chooseRecorder(stream, !!source);
      const chunks = [];
      await new Promise((resolve, reject) => {
        const cancel = () => reject(signal.reason);
        const onHidden = () => {
          if (document.hidden) reject(Error("Keep this tab visible · أبقِ علامة التبويب مفتوحة في المقدمة"));
        };
        function cleanup() {
          cancelAnimationFrame(frame);
          clearTimeout(timer);
          document.removeEventListener("visibilitychange", onHidden);
          signal.removeEventListener("abort", cancel);
        }
        recorder.ondataavailable = e => { if (e.data?.size) chunks.push(e.data); };
        recorder.onerror = e => { cleanup(); reject(e.error || Error("Recording failed · تعذّر التسجيل")); };
        recorder.onstop = () => { cleanup(); resolve(); };
        signal.addEventListener("abort", cancel, { once: true });
        document.addEventListener("visibilitychange", onHidden);
        try {
          if (document.hidden) throw Error("Keep this tab visible · أبقِ علامة التبويب في المقدمة");
          recorder.start(1000);
          draw(0);
          source?.start();
          const origin = performance.now();
          const tick = now => {
            try {
              const t = Math.max(0, (now - origin) / 1000);
              draw(Math.min(t, duration));
              progress(Math.min(1, t / duration));
              if (t >= duration) recorder.stop();
              else frame = requestAnimationFrame(tick);
            } catch (e) { cleanup(); reject(e); }
          };
          frame = requestAnimationFrame(tick);
          timer = setTimeout(() => {
            cleanup();
            reject(Error("Recording timed out · انتهت مهلة التسجيل"));
          }, (duration + 15) * 1000);
        } catch (error) { cleanup(); reject(error); }
      });
      signal.throwIfAborted();
      if (!chunks.length) throw Error("No frames recorded · لم تُسجَّل إطارات");
      const mime = chunks[0].type || recorder.mimeType;
      const extension = mime.startsWith("video/mp4") ? "mp4" : "webm";
      return { blob: new Blob(chunks, { type: "video/" + extension }), extension };
    } finally {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (recorder && recorder.state !== "inactive") recorder.stop();
      for (const track of stream.getTracks()) track.stop();
      if (audio) await audio.close().catch(() => {});
    }
  }
  globalThis.GhaylExport = Object.freeze({ supported, record, download });
})();
