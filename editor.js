(() => {
  "use strict";

  const core = globalThis.GhaylCore;
  const out = globalThis.GhaylExport;
  const $ = (id) => document.getElementById(id);
  const click = (id, fn) => $(id).addEventListener("click", fn);
  const params = new URLSearchParams(location.search);
  const initial = params.get("lang") || navigator.language;
  let ui = /^ar\b/i.test(initial) ? "ar" : "en";

  const words = {
    projectName: ["Project name", "اسم المشروع"],
    newProject: ["New project", "مشروع جديد"],
    open: ["Open JSON", "فتح JSON"],
    save: ["Save JSON", "حفظ JSON"],
    lang: ["العربية", "English"],
    export: ["Export video", "تصدير الفيديو"],
    preview: ["Preview", "المعاينة"],
    png: ["Frame PNG", "صورة PNG"],
    srt: ["Subtitles SRT", "ترجمة SRT"],
    play: ["Play", "تشغيل"],
    pause: ["Pause", "إيقاف مؤقت"],
    restart: ["Back to start", "العودة للبداية"],
    scrub: ["Playhead", "موضع التشغيل"],
    timeline: ["Scenes", "المشاهد"],
    earlier: ["Move earlier", "تقديم المشهد"],
    later: ["Move later", "تأخير المشهد"],
    add: ["Add scene", "إضافة مشهد"],
    copy: ["Duplicate scene", "نسخ المشهد"],
    remove: ["Delete scene", "حذف المشهد"],
    audio: ["Soundtrack", "ملف صوتي"],
    clearAudio: ["Remove audio", "إزالة الصوت"],
    audioHint: ["Audio starts at zero. Reattach it after opening a JSON file.", "يبدأ الصوت من أول الفيديو. أعد إرفاقه عند فتح ملف JSON."],
    scene: ["Scene", "المشهد"],
    undo: ["Undo", "تراجع"],
    redo: ["Redo", "إعادة"],
    style: ["Layout", "التخطيط"],
    title: ["Title", "العنوان"],
    body: ["Text", "النص"],
    steps: ["Steps", "خطوات"],
    quote: ["Quote", "اقتباس"],
    code: ["Code", "كود"],
    seconds: ["Seconds", "المدة بالثواني"],
    image: ["Image", "صورة"],
    clearImage: ["Remove image", "إزالة الصورة"],
    project: ["Project", "المشروع"],
    format: ["Frame size", "أبعاد الفيديو"],
    wide: ["Landscape 16∶9", "أفقي ١٦ × ٩"],
    vertical: ["Portrait 9∶16", "عمودي ٩ × ١٦"],
    square: ["Square 1∶1", "مربع ١ × ١"],
    theme: ["Palette", "الألوان"],
    lagoon: ["Lagoon", "فيروزي"],
    dusk: ["Dusk", "الشفق"],
    paper: ["Paper", "ورق"],
    language: ["Video language", "لغة الفيديو"],
    ar: ["العربية", "العربية"],
    en: ["English", "English"],
    local: ["Files stay on this device. Save JSON to keep editing later.", "تبقى ملفاتك على جهازك. احفظ ملف JSON لمتابعة التعديل لاحقًا."],
    keys: ["Space to play · ← → to seek · Ctrl + S to save", "المسافة للتشغيل · الأسهم للتنقل · Ctrl + S للحفظ"],
    close: ["Close", "إغلاق"],
    launch: ["Launch", "إطلاق منتج"],
    tutorial: ["Tutorial", "شرح تعليمي"],
    story: ["Story", "قصة"],
    script: ["Or paste your script", "أو الصق نص الفيديو"],
    scriptHint: ["Use a blank line between scenes. The first line becomes the title. Templates follow the interface language.", "افصل بين المشاهد بسطر فارغ. يصبح السطر الأول عنوانًا. تتبع القوالب لغة الواجهة."],
    fromText: ["Create scenes", "إنشاء المشاهد"],
    progress: ["Video export progress", "نسبة تصدير الفيديو"],
    cancel: ["Cancel export", "إلغاء التصدير"],
    download: ["Save video", "حفظ الفيديو"],
    loading: ["Opening file…", "جارٍ فتح الملف…"],
    recording: ["Keep this tab visible while recording in real time.", "أبقِ هذه الصفحة ظاهرة أثناء تسجيل الفيديو بالسرعة الفعلية."],
    done: ["Ready. Save your video before closing this window.", "الفيديو جاهز. احفظه قبل إغلاق هذه النافذة."],
    unsupported: ["Video recording is unavailable in this browser. Try a recent desktop browser.", "التسجيل غير متاح في هذا المتصفح. جرّب متصفحًا حديثًا على الكمبيوتر."],
    discard: ["Replace the current project and remove its audio? Save a JSON copy first if you need it.", "هل تريد استبدال المشروع وإزالة الصوت؟ احفظ نسخة JSON أولًا إذا احتجت إليها."],
    invalid: ["The value was invalid. The last valid value was restored.", "القيمة غير صالحة. أعدنا آخر قيمة صالحة."],
    size: ["The project must fit in 16 MiB.", "يجب ألا يتجاوز حجم المشروع ١٦ ميبيبايت."],
    badImage: ["Choose a PNG, JPEG or WebP up to 2 MiB.", "اختر صورة PNG أو JPEG أو WebP حتى ٢ ميبيبايت."],
    badAudio: ["Audio playback failed. Check the audio file and format.", "تعذر تشغيل الصوت. تحقق من الملف وصيغته."],
    failed: ["Could not complete the action.", "تعذّر إتمام العملية."],
    saved: ["Project download requested. Keep the original audio file separately.", "بدأ تنزيل المشروع. احتفظ بملف الصوت منفصلًا."],
    fill: ["Enter a title or script.", "أدخل عنوانًا أو نصًا."],
    newScene: ["New scene", "مشهد جديد"],
    sec: ["s", "ث"],
  };
  const t = (key, language = ui) => words[key][language === "ar" ? 1 : 0];
  const canvas = $("preview");
  const context = canvas.getContext("2d");
  const template = params.get("template");
  let project = core.sample(ui, ["launch", "tutorial", "story"].includes(template) ? template : "launch");
  let saved = project;
  let images = [];
  let cursor = 0;
  let active = -1;
  let playing = false;
  let animation;
  let soundtrack = null;
  const audio = new Audio();
  const history = [];
  const future = [];
  const fileLimit = 16 * 1024 * 1024;
  let editing = null;
  let notification;
  let controller;

  function notify(message) {
    clearTimeout(notification);
    $("status").textContent = message;
    notification = setTimeout(() => { $("status").textContent = ""; }, 5200);
  }

  function label(node, value) {
    node.title = value;
    node.setAttribute("aria-label", value);
  }

  function translate() {
    document.documentElement.lang = ui;
    document.documentElement.dir = ui === "ar" ? "rtl" : "ltr";
    document.querySelectorAll("[data-t]").forEach((node) => {
      node.textContent = t(node.dataset.t);
    });
    document.querySelectorAll("[data-label]").forEach((node) => {
      label(node, t(node.dataset.label));
    });
    $("lang").lang = ui === "ar" ? "en" : "ar";
    $("play").setAttribute("aria-keyshortcuts", "Space");
  }

  function clock(seconds) {
    const two = (n) => String(Math.floor(n)).padStart(2, "0");
    return two(seconds / 60) + ":" + two(seconds % 60);
  }

  function updateButtons() {
    const count = project.scenes.length;
    $("undo").disabled = history.length === 0;
    $("redo").disabled = future.length === 0;
    $("earlier").disabled = active < 1;
    $("later").disabled = active >= count - 1;
    $("remove").disabled = count === 1;
    $("copy").disabled = $("add").disabled = count >= 40;
    $("clearImage").hidden = !project.scenes[active].image;
    $("clearAudio").hidden = !soundtrack;
    $("audioName").textContent = soundtrack?.name || "";
  }

  function populateScene() {
    const scene = project.scenes[active];
    $("sceneNo").textContent = String(active + 1).padStart(2, "0");
    for (const field of ["title", "body", "style", "seconds"]) {
      $(field).value = scene[field];
    }
    updateButtons();
  }

  function updateCard(index) {
    const button = $("timeline").children[index];
    const scene = project.scenes[index];
    button.children[0].textContent = String(index + 1).padStart(2, "0");
    button.children[1].textContent = scene.seconds + " " + t("sec");
    button.children[2].textContent = scene.title;
    button.title = scene.title;
  }

  function cards() {
    $("timeline").replaceChildren();
    $("count").textContent = project.scenes.length;
    project.scenes.forEach((_, index) => {
      const button = document.createElement("button");
      button.dataset.index = index;
      for (const tag of ["small", "small", "bdi", "i"]) {
        button.append(document.createElement(tag));
      }
      button.lastChild.hidden = true;
      $("timeline").append(button);
      updateCard(index);
      button.addEventListener("click", () => navigate(startOf(index)));
    });
  }

  function startOf(index, p = project) {
    return p.scenes.slice(0, index).reduce((sum, scene) => sum + scene.seconds, 0);
  }

  function paint(seconds) {
    const total = core.duration(project);
    cursor = Math.max(0, Math.min(seconds, total));
    const { index, scene, local } = core.locate(project, cursor);
    const track = $("timeline");
    const card = track.children[index];
    if (active !== index) {
      const last = track.children[active];
      if (last) {
        last.removeAttribute("aria-current");
        last.lastChild.hidden = true;
      }
      active = index;
      card.setAttribute("aria-current", "step");
      card.lastChild.hidden = false;
      const box = card.getBoundingClientRect();
      const bounds = track.getBoundingClientRect();
      if (box.left < bounds.left || box.right > bounds.right) {
        track.scrollLeft += box.left - bounds.left + (box.width - bounds.width) / 2;
      }
      populateScene();
    }
    card.lastChild.style.transform = "scaleX(" + (local / scene.seconds) + ")";
    $("scrub").max = total;
    $("scrub").value = cursor;
    $("time").textContent = clock(cursor) + " / " + clock(total);
    globalThis.GhaylDraw(context, project, cursor, images);
  }

  function refresh(seconds) {
    const [width, height] = core.size(project);
    canvas.width = width;
    canvas.height = height;
    $("resolution").textContent = width + " × " + height;
    $("projectName").value = project.name;
    $("language").value = project.lang;
    $("theme").value = project.theme;
    $("format").value = project.format;
    cards();
    active = -1;
    paint(seconds);
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(animation);
    audio.pause();
    $("playMark").toggleAttribute("hidden", false);
    $("pauseMark").toggleAttribute("hidden", true);
    label($("play"), t("play"));
  }

  function navigate(to) {
    pause();
    editing = null;
    paint(to);
  }

  function togglePlay() {
    if (playing) return pause();
    if (cursor >= core.duration(project)) paint(0);
    playing = true;
    label($("play"), t("pause"));
    $("playMark").toggleAttribute("hidden", true);
    $("pauseMark").toggleAttribute("hidden", false);
    if (soundtrack && !(cursor >= audio.duration)) {
      audio.currentTime = cursor;
      audio.play().catch((error) => {
        if (playing && error.name !== "AbortError") notify(t("badAudio"));
      });
    }
    const origin = performance.now() - cursor * 1000;
    const tick = () => {
      if (!playing) return;
      paint((performance.now() - origin) / 1000);
      if (cursor >= core.duration(project)) pause();
      else animation = requestAnimationFrame(tick);
    };
    tick();
  }

  click("play", togglePlay);
  click("restart", () => navigate(0));
  $("scrub").addEventListener("input", (event) => navigate(Number(event.target.value)));
  click("lang", () => {
    ui = ui === "ar" ? "en" : "ar";
    translate();
    pause();
    refresh(cursor);
  });

  // Treat project objects and their corresponding image arrays as immutable pairs.
  // A run of keystrokes in one field forms a single undo step.
  const snapshot = () => ({ project, images, cursor });

  function checked(candidate) {
    const p = core.validate(candidate);
    if (new Blob([JSON.stringify(p)]).size > fileLimit) throw Error(t("size"));
    return p;
  }

  function apply(candidate, nextImages, at, field = null) {
    pause();
    const next = checked(candidate);
    if (nextImages.reduce((sum, img) => sum + (img ? img.naturalWidth * img.naturalHeight : 0), 0) > 64000000)
      throw Error("Image total exceeds 64 MP · مجموع الصور يتجاوز ٦٤ ميغابكسل");
    if (!field || editing !== field) {
      history.push(snapshot());
      if (history.length > 32) history.shift();
    }
    future.length = 0;
    editing = field;
    project = next;
    images = nextImages;
    if (field) {
      updateCard(active);
      updateButtons();
      paint(at);
    } else {
      refresh(at);
    }
  }

  function restore(source, destination) {
    if (!source.length) return;
    pause();
    editing = null;
    destination.push(snapshot());
    const previous = source.pop();
    project = previous.project;
    images = previous.images;
    refresh(previous.cursor);
  }

  click("undo", () => restore(history, future));
  click("redo", () => restore(future, history));

  function handle(fn) {
    try { fn(); }
    catch (error) { notify(error.message || t("failed")); }
  }

  function patchScene(delta) {
    const scenes = project.scenes.slice();
    scenes[active] = { ...scenes[active], ...delta };
    return { ...project, scenes };
  }

  for (const id of ["projectName", "title", "body", "seconds"]) {
    const input = $(id);
    input.addEventListener("focus", pause);
    input.addEventListener("input", () => {
      pause();
      if (!input.validity.valid || (id !== "body" && !input.value.trim())) return;
      const value = id === "seconds" ? Number(input.value) : input.value;
      const candidate = id === "projectName"
        ? { ...project, name: value }
        : patchScene({ [id]: value });
      const nextCursor = id === "seconds" ? startOf(active) : cursor;
      handle(() => apply(candidate, images, nextCursor, id));
    });
    input.addEventListener("blur", () => {
      editing = null;
      const last = id === "projectName" ? project.name : project.scenes[active][id];
      if (!input.validity.valid || (id !== "body" && !input.value.trim())) notify(t("invalid"));
      input.value = last;
    });
  }

  for (const id of ["format", "theme", "language", "style"]) {
    $(id).addEventListener("focus", pause);
    $(id).addEventListener("change", () => {
      const value = $(id).value;
      const candidate = id === "style"
        ? patchScene({ style: value })
        : { ...project, [id === "language" ? "lang" : id]: value };
      handle(() => apply(candidate, images, cursor));
      $(id).value = id === "style" ? project.scenes[active].style : project[id === "language" ? "lang" : id];
    });
  }

  function arrange(action) {
    const scenes = project.scenes.slice();
    const nextImages = images.slice();
    let target = active;
    if (action === "add" || action === "copy") {
      target++;
      const copy = action === "copy";
      const fresh = { style: "title", title: t("newScene", project.lang), body: "", seconds: 4 };
      scenes.splice(target, 0, copy ? { ...scenes[active] } : fresh);
      nextImages.splice(target, 0, copy ? images[active] : null);
    } else if (action === "remove") {
      scenes.splice(target, 1);
      nextImages.splice(target, 1);
      target = Math.min(target, scenes.length - 1);
    } else {
      target += action === "earlier" ? -1 : 1;
      for (const items of [scenes, nextImages]) {
        [items[target], items[active]] = [items[active], items[target]];
      }
    }
    const next = { ...project, scenes };
    apply(next, nextImages, startOf(target, next));
  }

  for (const action of ["add", "copy", "remove", "earlier", "later"]) {
    click(action, () => handle(() => arrange(action)));
  }

  function attach(file) {
    pause();
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.removeAttribute("src");
    soundtrack = file;
    if (file) audio.src = URL.createObjectURL(file);
    audio.load();
    updateButtons();
  }
  audio.addEventListener("error", () => {
    if (soundtrack) notify(t("badAudio"));
  });
  click("clearAudio", () => attach(null));
  click("clearImage", () => handle(() => {
    const nextImages = images.slice();
    nextImages[active] = null;
    const next = patchScene({});
    delete next.scenes[active].image;
    apply(next, nextImages, cursor);
  }));

  function discardAllowed() {
    return (project === saved && !soundtrack) || window.confirm(t("discard"));
  }

  function replace(next, nextImages, isSaved) {
    attach(null);
    history.length = 0;
    future.length = 0;
    editing = null;
    project = next;
    saved = isSaved ? next : null;
    images = nextImages;
    refresh(0);
  }

  click("newProject", () => {
    pause();
    $("scriptError").textContent = "";
    $("templates").showModal();
  });
  click("closeNew", () => $("templates").close());
  for (const kind of ["launch", "story", "tutorial", "fromText"]) {
    click(kind, () => {
      try {
        const script = $("scriptText").value;
        const fromText = kind === "fromText";
        if (fromText && !script.trim()) throw Error(t("fill"));
        const next = checked(fromText ? core.fromText(script, ui) : core.sample(ui, kind));
        if (!discardAllowed()) return;
        $("templates").close();
        replace(next, next.scenes.map(() => null), !fromText);
        if (fromText) $("scriptText").value = "";
      } catch (error) {
        $("scriptError").textContent = error.message || t("failed");
      }
    });
  }

  function filePicker(button, id, accept) {
    click(button, () => {
      pause();
      $(id).click();
    });
    $(id).addEventListener("change", async () => {
      const file = $(id).files[0];
      $(id).value = "";
      if (!file) return;
      $("loading").showModal();
      try { await accept(file); }
      catch (error) { notify(error.message || t("failed")); }
      finally { $("loading").close(); }
    });
  }
  $("loading").addEventListener("cancel", (event) => event.preventDefault());
  filePicker("open", "projectFile", async (file) => {
    if (file.size > fileLimit) throw Error(t("size"));
    const next = checked(JSON.parse(await file.text()));
    const nextImages = await core.loadImages(next);
    if (discardAllowed()) replace(next, nextImages, true);
  });
  filePicker("audio", "audioFile", attach);
  filePicker("image", "imageFile", async (file) => {
    if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 2 * 1024 * 1024) {
      throw Error(t("badImage"));
    }
    const image = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(Error(t("badImage")));
      reader.readAsDataURL(file);
    });
    const next = checked(patchScene({ image }));
    const nextImages = images.slice();
    const [decoded] = await core.loadImages({ ...next, scenes: [next.scenes[active]] });
    if (!decoded) throw Error(t("badImage"));
    nextImages[active] = decoded;
    apply(next, nextImages, cursor);
  });

  function filename(ext) {
    const name = project.name.replace(/[^\p{L}\p{M}\p{N}_ .-]+/gu, " ").trim().replace(/\.+$/, "");
    return "Ghayl-" + (name || "Frames") + "." + ext;
  }

  click("save", () => handle(() => {
    const file = new Blob([JSON.stringify(checked(project))], { type: "application/json" });
    out.download(file, filename("json"));
    saved = project;
    notify(t("saved"));
  }));
  click("srt", () => handle(() => {
    const file = new Blob([core.srt(project)], { type: "application/x-subrip;charset=utf-8" });
    out.download(file, filename("srt"));
  }));
  click("png", () => handle(() => {
    pause();
    const name = filename("png");
    canvas.toBlob((file) => {
      if (file) handle(() => out.download(file, name));
      else notify(t("failed"));
    }, "image/png");
  }));

  const render = $("render");
  const result = $("result");
  const videoLink = $("videoLink");
  click("export", async () => {
    pause();
    $("exportMessage").textContent = t("recording");
    $("progress").value = 0;
    $("cancelExport").hidden = $("progress").hidden = false;
    result.hidden = videoLink.hidden = $("closeExport").hidden = true;
    render.showModal();
    controller = new AbortController();
    const { signal } = controller;
    try {
      if (!out.supported()) throw Error(t("unsupported"));
      const progress = (fraction) => { $("progress").value = fraction; };
      const { blob, extension } = await out.record(project, images, soundtrack, progress, signal);
      if (signal.aborted) return;
      if (!blob.size) throw Error(t("failed"));
      result.src = videoLink.href = URL.createObjectURL(blob);
      videoLink.download = filename(extension);
      $("exportMessage").textContent = t("done");
      result.hidden = videoLink.hidden = false;
      videoLink.focus();
    } catch (error) {
      $("exportMessage").textContent = error.message || t("failed");
    } finally {
      controller = null;
      $("cancelExport").hidden = $("progress").hidden = true;
      $("closeExport").hidden = false;
      if (signal.aborted) render.close();
      else if (videoLink.hidden) $("closeExport").focus();
    }
  });
  click("cancelExport", () => controller?.abort());
  click("closeExport", () => render.close());
  render.addEventListener("cancel", (event) => {
    if (controller) {
      event.preventDefault();
      controller.abort();
    }
  });
  render.addEventListener("close", () => {
    result.pause();
    if (result.src) URL.revokeObjectURL(result.src);
    result.removeAttribute("src");
    result.load();
    videoLink.removeAttribute("href");
  });

  window.addEventListener("beforeunload", (event) => {
    if (project !== saved || controller) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  document.addEventListener("keydown", (event) => {
    if (event.isComposing || event.altKey || document.querySelector("dialog[open]")) return;
    const modifier = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (modifier && key === "s") {
      event.preventDefault();
      $("save").click();
      return;
    }
    if (event.target.matches("input, select, textarea, [contenteditable]")) return;
    if (modifier && (key === "z" || key === "y")) {
      event.preventDefault();
      $(key === "y" || event.shiftKey ? "redo" : "undo").click();
    } else if (!modifier && key === " " && !event.target.matches("button, a")) {
      event.preventDefault();
      togglePlay();
    } else if (!modifier && (key === "arrowright" || key === "arrowleft")) {
      event.preventDefault();
      navigate(cursor + (key === "arrowright" ? 1 : -1));
    }
  });

  translate();
  images = project.scenes.map(() => null);
  refresh(0);
})();
