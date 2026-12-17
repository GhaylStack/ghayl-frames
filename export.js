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
  function chooseRecorder(stream, withAudio, fallback,rate) {
    const options = [
      withAudio ? "video/mp4;codecs=avc1.42E028,mp4a.40.2" : "video/mp4;codecs=avc1.42E028",
      withAudio ? "video/webm;codecs=vp9,opus" : "video/webm;codecs=vp9",
      withAudio ? "video/webm;codecs=vp8,opus" : "video/webm;codecs=vp8",
      "video/mp4", "video/webm"
    ];
    if(rate>12000000) {
      options[0]=options[0].replace("42E028","640033");
    }
    for (const mimeType of (fallback ? [options[2], options[1], "video/webm"] : options)) {
      try {
        if (MediaRecorder.isTypeSupported(mimeType))
          return new MediaRecorder(stream, { mimeType, videoBitsPerSecond: rate });
      } catch { /* Test the next combination offered by this browser. */ }
    }
    throw Error("No supported video encoder · لا يتوفر ترميز فيديو مناسب");
  }
  async function record(project, images, audioFile, progress, signal) {
    const attempt = fallback => capture(project, images, audioFile, progress, signal, fallback);
    const video = await attempt(false);
    if (video) return video;
    // Some drivers advertise an encoder but return an empty stream on short clips.
    signal.throwIfAborted();
    progress(0);
    const retry = await attempt(true);
    if (!retry) throw Error("No frames recorded · لم تُسجَّل إطارات");
    return retry;
  }
  async function capture(project, images, audioFile, progress, signal, fallback) {
    signal.throwIfAborted();
    const core = globalThis.GhaylCore;
    const p = core.validate(project);
    const duration = core.duration(p);
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = core.size(p);
    const ctx = canvas.getContext("2d", { alpha: false, willReadFrequently: true });
    const media=GhaylMedia.create();
    const draw = seconds => globalThis.GhaylDraw(ctx, p, seconds, images,media);
    // On retry, bypass canvas capture if the browser supports explicit video
    // frames. Some compositors never sample a short, detached canvas.
    const direct = fallback && typeof MediaStreamTrackGenerator === "function" &&
      typeof VideoFrame === "function" && new MediaStreamTrackGenerator({ kind: "video" });
    const writer = direct ? direct.writable.getWriter() : null;
    let stream, videoTrack, dest;
    let source, audio, recorder, frame, timer;
    try {
      media.set(p);
      const mix=p.tracks?.some(t=>t.file && t.volume);
      if (audioFile || mix) {
        audio = new (globalThis.AudioContext || globalThis.webkitAudioContext)();
        await audio.resume();
        dest=audio.createMediaStreamDestination();
        media.mix(audio,dest);
        if(audioFile) {
        if (audioFile.size > 96 * 1024 * 1024)
          throw Error("Audio limit is 96 MiB · الحد الأقصى للصوت ٩٦ ميبيبايت");
        const track = await audio.decodeAudioData(await audioFile.arrayBuffer());
        signal.throwIfAborted();
        source = audio.createBufferSource();
        source.buffer = track;
        const gain = audio.createGain();
        gain.gain.value = (p.volume ?? 100) / 100;
        source.connect(gain).connect(dest);
        }
      }
      await media.prime();
      draw(0);
      stream=direct ? new MediaStream([direct]) : canvas.captureStream(30);
      videoTrack=stream.getVideoTracks()[0];
      if(dest) stream.addTrack(dest.stream.getAudioTracks()[0]);
      signal.throwIfAborted();
      const rate=Math.round(canvas.width*canvas.height*({compact:2.8,high:9,balanced:5.5}[p.quality]||5.5));
      recorder = chooseRecorder(stream, !!audio, fallback,rate);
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
          media.sync(0,true);
          videoTrack.requestFrame?.();
          source?.start();
          const origin = performance.now();
          const tick = async now => {
            try {
              const t = Math.max(0, (performance.now() - origin) / 1000);
              media.sync(Math.min(t,duration-.00001),true);
              // Hold the last complete composite while a video is seeking.
              if(media.available(Math.min(t,duration-.00001))) draw(Math.min(t,duration));
              if (writer) {
                const image = new VideoFrame(canvas, { timestamp: Math.round(now * 1000) });
                try { await writer.write(image); } finally { image.close(); }
                if (signal.aborted || recorder.state === "inactive") return;
              } else videoTrack.requestFrame?.();
              progress(Math.min(1, t / duration));
              if (t >= duration) recorder.stop();
              else frame = requestAnimationFrame(tick);
            } catch (e) { cleanup(); reject(e); }
          };
          if (writer) tick(origin);
          else frame = requestAnimationFrame(tick);
          timer = setTimeout(() => {
            cleanup();
            reject(Error("Recording timed out · انتهت مهلة التسجيل"));
          }, (duration + 15) * 1000);
        } catch (error) { cleanup(); reject(error); }
      });
      signal.throwIfAborted();
      if (chunks.reduce((bytes, chunk) => bytes + chunk.size, 0) < 512) return null;
      const mime = chunks[0].type || recorder.mimeType;
      const extension = mime.startsWith("video/mp4") ? "mp4" : "webm";
      return { blob: new Blob(chunks, { type: "video/" + extension }), extension };
    } finally {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (recorder && recorder.state !== "inactive") recorder.stop();
      media.close();
      writer?.releaseLock();
      for (const track of stream?.getTracks()||[]) track.stop();
      if (audio) await audio.close().catch(() => {});
    }
  }
  globalThis.GhaylExport = Object.freeze({ supported, record, download });
})();
