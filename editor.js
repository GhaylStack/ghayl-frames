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
    open: ["Open", "فتح"],
    save: ["Save project", "حفظ المشروع"],
    json: ["Download JSON without audio", "تنزيل JSON بدون الصوت"],
    help: ["Help & search", "الدليل والبحث"],
    onlineHelp: ["Online guide", "الدليل عبر الإنترنت"],
    renderGuide: ["Export MP4 locally", "دليل تصدير MP4 محليًا"],
    resumeHint: ["A local draft is available on this device.", "توجد مسودة محفوظة على هذا الجهاز."],
    resume: ["Resume last draft", "استعادة آخر مسودة"],
    previous: ["Open previous as a copy", "فتح الحفظ السابق كنسخة"],
    conflict: ["Another tab changed the draft. Saved a separate copy.", "تغيّرت المسودة في تبويب آخر. حفظنا نسخة منفصلة."],
    library: ["Drafts", "المسودات"],
    appearance: ["Toggle light or dark mode", "تبديل المظهر الفاتح والداكن"],
    volume: ["Volume", "الصوت"],
    split: ["Split at nearest frame", "تقسيم عند أقرب إطار"],
    timelineHint: ["Drag to reorder · Split by frame", "اسحب لترتيب المشاهد · قسّم عند الإطار"],
    transition: ["Entrance", "انتقال الدخول"],
    cut: ["Cut", "قطع مباشر"],
    dissolve: ["Dissolve", "تلاشي"],
    slide:["Slide","انزلاق"], rise:["Rise","صعود"], iris:["Iris","دائرة"],zoom:["Zoom","تكبير"],
    reel:["Reel","رحلة قصيرة"],invite:["Invitation","دعوة"],briefing:["Briefing","موجز"],
    wipe: ["Wipe", "مسح"],
    tryTransition: ["Preview transition", "جرّب الانتقال"],
    automatic: ["Autosave on this device", "حفظ تلقائي على هذا الجهاز"],
    draftHint: ["Drafts include audio in this browser. Download a copy before clearing site data.", "تشمل المسودات الصوت في هذا المتصفح. نزّل نسخة قبل مسح بيانات الموقع."],
    empty: ["No drafts yet.", "ما عندك مسودات حتى الآن."],
    off: ["Autosave off", "الحفظ التلقائي متوقف"],
    ready: ["Autosave on", "الحفظ التلقائي مفعّل"],
    waiting: ["Saving…", "جارٍ الحفظ…"],
    stored: ["Saved locally", "محفوظ على الجهاز"],
    noStore: ["Draft unavailable. Download a copy.", "تعذر حفظ المسودة. نزّل نسخة."],
    deleteDraft: ["Delete draft", "حذف المسودة"],
    confirmDelete: ["Delete this local draft?", "حذف هذه المسودة من الجهاز؟"],
    bundled: ["Project saved with media.", "تم طلب تنزيل المشروع مع الوسائط."],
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
    audio: ["Narration", "تعليق صوتي"],
    clearAudio: ["Remove audio", "إزالة الصوت"],
    external: ["Keep this audio separately. Save a JSON copy.", "احتفظ بهذا الصوت منفصلًا واحفظ نسخة JSON."],
    audioHint: ["Save project includes sound in a .ghayl file.", "حفظ المشروع يضمّن الصوت في ملف ‎.ghayl"],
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
    local: ["Files stay on this device. Download a copy to keep your work.", "تبقى ملفاتك على جهازك. نزّل نسخة للاحتفاظ بعملك."],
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
    discard: ["Leave this project? Download a copy first to keep your edits.", "مغادرة المشروع؟ نزّل نسخة أولًا للاحتفاظ بالتعديلات."],
    invalid: ["The value was invalid. The last valid value was restored.", "القيمة غير صالحة. أعدنا آخر قيمة صالحة."],
    size: ["The project must fit in 16 MiB.", "يجب ألا يتجاوز حجم المشروع ١٦ ميبيبايت."],
    badImage: ["Choose a PNG, JPEG or WebP up to 2 MiB.", "اختر صورة PNG أو JPEG أو WebP حتى ٢ ميبيبايت."],
    badAudio: ["Audio playback failed. Check the audio file and format.", "تعذر تشغيل الصوت. تحقق من الملف وصيغته."],
    failed: ["Could not complete the action.", "تعذّر إتمام العملية."],
    saved: ["JSON downloaded without audio.", "بدأ تنزيل JSON بدون الصوت."],
    fill: ["Enter a title or script.", "أدخل عنوانًا أو نصًا."],
    newScene: ["New scene", "مشهد جديد"],
    sec: ["s", "ث"],
  };
  const t = (key, language = ui) => words[key][language === "ar" ? 1 : 0];
  const canvas = $("preview");
  const context = canvas.getContext("2d");
  const template = params.get("template");
  let project = core.sample(ui, core.templates.includes(template) ? template : "launch");
  let saved = project;
  let savedSound = null;
  const dirty = () => project !== saved || soundtrack !== savedSound;
  const portable = globalThis.GhaylPortable;
  const library = globalThis.GhaylDrafts;
  let dragIndex = -1;
  let redrawCards;
  let previewEnd = null;
  let draft = { version: 0 };
  let draftStatus = "ready";
  let saveTimer;
  let writes = Promise.resolve();
  try {
    $("auto").checked = localStorage.getItem("frames.auto") !== "off";
    document.documentElement.dataset.mode = localStorage.getItem("frames.mode") ||
      (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  } catch { /* Preferences are optional in private windows. */ }
  click("appearance", () => {
    const root = document.documentElement;
    root.dataset.mode = root.dataset.mode === "light" ? "dark" : "light";
    try { localStorage.setItem("frames.mode", root.dataset.mode); } catch {}
  });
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

  function setStatus(key) {
    draftStatus = key;
    $("draftState").textContent = t($("auto").checked ? key : "off");
    $("draftState").classList.toggle("warning", key === "noStore");
  }
  function queueDraft() {
    $("recovery").hidden = true;
    if (!$("auto").checked) return;
    clearTimeout(saveTimer);
    setStatus("waiting");
    saveTimer = setTimeout(flushDraft, 350);
  }
  function flushDraft() {
    if (!saveTimer) return writes;
    clearTimeout(saveTimer);
    saveTimer = null;
    const entry = draft;
    const data = { project, audio: soundtrack, cursor };
    // Coalesce delayed edits when a large write is still in flight.
    const revision = entry.revision = (entry.revision || 0) + 1;
    writes = writes.then(async () => {
      if (revision !== entry.revision) return;
      entry.id ??= crypto.randomUUID();
      const files=(data.project.tracks||[]).map(t=>t.file).filter(Boolean);
      data.updateAudio = data.audio !== entry.audio || files.length !== (entry.files?.length||0)
        || files.some((file,i)=>file!==entry.files[i]);
      try {
        await library.change(entry.id, entry.version, data);
      } catch (error) {
        if (error.name !== "VersionError") throw error;
        // Preserve both copies when two tabs edit one draft.
        entry.id = crypto.randomUUID();
        entry.version = 0;
        await library.change(entry.id, 0, { ...data, updateAudio: true });
        notify(t("conflict"));
      }
      entry.files = files;
      entry.audio = data.audio;
      entry.version++;
      if (draft === entry && !saveTimer && project === data.project && soundtrack === data.audio)
        setStatus("stored");
    }).catch(() => {
      if (draft === entry) {
        draft = { version: 0 };
        setStatus("noStore");
      }
      notify(t("noStore"));
    });
    return writes;
  }
  window.addEventListener("pagehide", flushDraft);
  $("auto").addEventListener("change", () => {
    clearTimeout(saveTimer);
    saveTimer = null;
    try { localStorage.setItem("frames.auto", $("auto").checked ? "on" : "off"); } catch {}
    setStatus("ready");
    if (dirty()) queueDraft();
  });
  let suggested;
  if ($("auto").checked) library.list().then(items => {
    if (!items.length || dirty() || draft.id || !$("auto").checked) return;
    suggested = items[0].id;
    $("recovery").hidden = false;
  }).catch(() => setStatus("noStore"));
  click("dismiss", () => { $("recovery").hidden = true; });
  click("resume", () => recover(suggested));
  async function recover(id, previous = false) {
    if (!discardAllowed()) return;
    $("loading").showModal();
    try {
      const { project: p, info, audio } = await library.read(id, previous);
      const next = checked(p);
      const decoded = await core.loadImages(next);
      replace(next, decoded, false, audio, previous ? null : info);
      if (previous) paint(info.cursor);
      $("projects").close();
    } catch {
      if ($("projects").open) $("draftError").textContent = t("failed");
      else notify(t("failed"));
    } finally { $("loading").close(); }
  }
  async function showDrafts() {
    $("recovery").hidden = true;
    pause();
    if (!$("projects").open) $("projects").showModal();
    const list = $("draftList");
    list.replaceChildren();
    $("draftError").textContent = "";
    await flushDraft();
    try {
      const items = await library.list();
      if (!items.length) list.textContent = t("empty");
      for (const item of items) {
        const row = document.createElement("div");
        const open = document.createElement("button");
        const title = document.createElement("bdi");
        title.textContent = item.name;
        const details = document.createElement("small");
        details.textContent = [new Date(item.time).toLocaleString(ui), clock(item.seconds),
          item.sound ? t("audio") : ""].filter(Boolean).join(" · ");
        open.append(title, details);
        const remove = document.createElement("button");
        remove.textContent = t("deleteDraft");
        row.append(open, remove);
        list.append(row);
        open.onclick = () => recover(item.id);
        if (item.previous) {
          const previous = document.createElement("button");
          previous.className = "previous";
          previous.textContent = t("previous");
          previous.onclick = () => recover(item.id, true);
          row.insertBefore(previous, remove);
        }
        remove.onclick = async () => {
          if (!confirm(t("confirmDelete"))) return;
          try {
            await library.change(item.id, item.version, null);
            if (draft.id === item.id) {
              draft = { version: 0 };
              setStatus("ready");
            }
            await showDrafts();
          } catch { $("draftError").textContent = t("failed"); }
        };
      }
    } catch { $("draftError").textContent = t("noStore"); }
  }
  click("library", showDrafts);
  click("draftState", showDrafts);
  click("closeProjects", () => $("projects").close());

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
    studio.mount();
    setStatus(draftStatus);
    for (const [id, path] of [["guide", ""], ["renderGuide", "export/"]]) {
      const base = "docs/" + ui + "/" + path + "index.html";
      $(id).href = location.protocol === "file:" ? "https://ghaylstack.github.io/frames/" + base : base;
    }
    if (location.protocol === "file:") $("guide").textContent = t("onlineHelp");
    $("lang").lang = ui === "ar" ? "en" : "ar";
    $("play").setAttribute("aria-keyshortcuts", "Space");
  }

  function clock(seconds) {
    const two = (n) => String(Math.floor(n)).padStart(2, "0");
    return two(seconds / 60) + ":" + two(seconds % 60);
  }

  function canPack(file) {
    try { return !!portable.audioType(file.name, file.size); }
    catch { return false; }
  }

  function updateButtons() {
    const count = project.scenes.length;
    $("undo").disabled = history.length === 0;
    $("redo").disabled = future.length === 0;
    $("earlier").disabled = active < 1;
    $("later").disabled = active >= count - 1;
    $("remove").disabled = count === 1;
    $("copy").disabled = $("add").disabled = count >= 40;
    $("json").hidden=!!project.tracks?.some(t=>t.file);
    $("clearImage").hidden = !project.scenes[active].image;
    $("transition").disabled = $("tryTransition").disabled = active === 0;
    $("clearAudio").hidden = $("audioLevel").hidden = !soundtrack;
    audio.volume = (project.volume ?? 100) / 100;
    $("volume").value = project.volume ?? 100;
    $("level").value = $("volume").value + "%";
    $("audioHint").textContent = t(soundtrack && !canPack(soundtrack) ? "external" : "audioHint");
    $("audioName").textContent = soundtrack?.name || "";
  }

  function populateScene() {
    const scene = project.scenes[active];
    studio.scene();
    $("sceneNo").textContent = String(active + 1).padStart(2, "0");
    for (const field of ["title", "body", "style", "seconds"]) {
      $(field).value = scene[field];
    }
    $("transition").value = active ? scene.transition || "cut" : "cut";
    updateButtons();
  }

  // Avoid drawing every offscreen scene when switching themes or reordering.
  const visibleCards = new WeakSet();
  const observer = typeof IntersectionObserver === "function" && new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!target.isConnected) continue;
      if (isIntersecting) {
        visibleCards.add(target);
        if (target.dataset.pending) updateCard(Number(target.dataset.index));
      } else visibleCards.delete(target);
    }
  }, { root: $("timeline"), rootMargin: "0px 160px" });
  function updateCard(index) {
    const button = $("timeline").children[index];
    const scene = project.scenes[index];
    button.children[0].textContent = String(index + 1).padStart(2, "0");
    button.children[1].textContent = scene.seconds + " " + t("sec");
    button.children[2].textContent = scene.title;
    button.title = scene.title;
    if (observer && !visibleCards.has(button)) {
      button.dataset.pending = "yes";
      return;
    }
    delete button.dataset.pending;
    const thumb = button.querySelector("canvas");
    const [w, h] = core.size(project);
    thumb.width = Math.round(w * 144 / h);
    thumb.height = 144;
    globalThis.GhaylDraw(thumb.getContext("2d"), project, startOf(index) + 0.85, images);
  }

  function cards() {
    if (observer) observer.disconnect();
    $("timeline").replaceChildren();
    $("count").textContent = project.scenes.length;
    project.scenes.forEach((_, index) => {
      const button = document.createElement("button");
      button.dataset.index = index;
      button.draggable = true;
      button.addEventListener("dragstart", event => {
        pause();
        dragIndex = index;
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("text/plain", String(index));
      });
      button.addEventListener("dragover", event => {
        if (dragIndex < 0 || dragIndex === index) return;
        event.preventDefault();
        button.classList.add("over");
      });
      button.addEventListener("dragleave", () => button.classList.remove("over"));
      button.addEventListener("dragend", () => {
        dragIndex = -1;
        $("timeline").querySelectorAll(".over").forEach(el => el.classList.remove("over"));
      });
      button.addEventListener("drop", event => {
        event.preventDefault();
        const from = dragIndex;
        dragIndex = -1;
        if (from >= 0 && from !== index) handle(() => move(from, index));
      });
      for (const tag of ["small", "small", "bdi", "canvas", "i"]) {
        button.append(document.createElement(tag));
      }
      button.querySelector("canvas").setAttribute("aria-hidden", "true");
      button.lastChild.hidden = true;
      $("timeline").append(button);
      if (observer) observer.observe(button);
      updateCard(index);
      button.addEventListener("click", () => navigate(scenePosition(index)));
    });
  }

  function scenePosition(index, p = project) {
    const mode = p.scenes[index].transition;
    return startOf(index, p) + (index && mode && mode !== "cut" ? Math.min((p.scenes[index].fade??15)/30,p.scenes[index].seconds-1/30) : 0);
  }

  function startOf(index, p = project) {
    return core.snap(p.scenes.slice(0, index).reduce((sum, scene) => sum + scene.seconds, 0));
  }

  function paint(seconds) {
    const total = core.duration(project);
    cursor = Math.max(0, Math.min(seconds, total));
    const { index, scene, local } = core.locate(project, cursor);
    canvas.setAttribute("aria-label", [scene.title, scene.body].filter(Boolean).join(" — "));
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
    const splitAt = core.snap(local);
    $("split").disabled = splitAt <= 0 || splitAt >= scene.seconds || project.scenes.length >= 40;
    $("scrub").max = total;
    $("scrub").value = cursor;
    $("time").textContent = clock(cursor) + " / " + clock(total);
    studio.tick();
    media.sync(Math.min(cursor,total-.00001),playing);
    redraw();
  }

  function refresh(seconds) {
    media.set(project);
    studio.refresh();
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
    previewEnd = null;
    cancelAnimationFrame(animation);
    audio.pause();
    media.pause();
    $("playMark").toggleAttribute("hidden", false);
    $("pauseMark").toggleAttribute("hidden", true);
    label($("play"), t("play"));
  }

  function navigate(to) {
    pause();
    editing = null;
    paint(core.snap(to));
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
      const end = previewEnd ?? core.duration(project);
      paint(Math.min(end, (performance.now() - origin) / 1000));
      if (cursor >= end) pause();
      else animation = requestAnimationFrame(tick);
    };
    tick();
  }

  click("tryTransition", () => {
    const start = startOf(active);
    navigate(start - 0.45);
    previewEnd = Math.min(core.duration(project),start + (project.scenes[active].fade??15)/30 + .35);
    togglePlay();
  });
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

  const checked = core.createValidator();

  // Retain at most 16 MP of old bitmaps beyond the current scene set.
  // A single oversized deletion must not pin every intervening revision.
  function trimHistory(current) {
    const seen = new Set(current);
    let extraPixels = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      for (const image of history[i].images) {
        if (!image || seen.has(image)) continue;
        seen.add(image);
        extraPixels += image.naturalWidth * image.naturalHeight;
      }
      if (extraPixels > 16000000 || history.length - i > 32) {
        history.splice(0, i + 1);
        break;
      }
    }
  }

  function apply(candidate, nextImages, at, field = null) {
    pause();
    const next = checked(candidate);
    if (nextImages.reduce((sum, img) => sum + (img ? img.naturalWidth * img.naturalHeight : 0), 0) > 64000000)
      throw Error("Image total exceeds 64 MP · مجموع الصور يتجاوز ٦٤ ميغابكسل");
    if (!field || editing !== field) {
      history.push(snapshot());
      trimHistory(nextImages);
    }
    future.length = 0;
    editing = field;
    project = next;
    images = nextImages;
    queueDraft();
    if (field) {
      if (field === "projectName") {
        clearTimeout(redrawCards);
        redrawCards = setTimeout(() => project.scenes.forEach((_, i) => updateCard(i)), 180);
      }
      else if (field !== "volume") updateCard(active);
      if (field==="seconds") studio.refresh();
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
    queueDraft();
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

  $("volume").addEventListener("input", () => handle(() =>
    apply({ ...project, volume: Number($("volume").value) }, images, cursor, "volume")));
  $("volume").addEventListener("change", () => { editing = null; });
  $("transition").addEventListener("change", () => handle(() => {
    const next = patchScene({ transition: $("transition").value });
    apply(next, images, scenePosition(active, next));
  }));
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

  function move(from, to) {
    const reorder = items => {
      const copy = items.slice();
      copy.splice(to, 0, ...copy.splice(from, 1));
      return copy;
    };
    const next = { ...project, scenes: reorder(project.scenes) };
    apply(next, reorder(images), scenePosition(to, next));
  }

  click("split", () => handle(() => {
    const { scene, local } = core.locate(project, cursor);
    const seconds = core.snap(local);
    const next = patchScene({ seconds });
    next.scenes.splice(active + 1, 0, { ...scene, seconds: scene.seconds - seconds, transition: "cut" });
    const frames = images.slice();
    frames.splice(active + 1, 0, frames[active]);
    apply(next, frames, startOf(active) + seconds);
  }));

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
      return move(active, target + (action === "earlier" ? -1 : 1));
    }
    const next = { ...project, scenes };
    apply(next, nextImages, scenePosition(target, next));
  }

  for (const action of ["add", "copy", "remove", "earlier", "later"]) {
    click(action, () => handle(() => arrange(action)));
  }

  function attach(file, changed = true) {
    pause();
    if (audio.src) URL.revokeObjectURL(audio.src);
    audio.removeAttribute("src");
    soundtrack = file;
    if (file) audio.src = URL.createObjectURL(file);
    audio.load();
    if (changed) {queueDraft();studio.refresh();}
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
    return !dirty() || window.confirm(t("discard"));
  }

  function replace(next, nextImages, isSaved, sound = null, info = null) {
    flushDraft();
    $("recovery").hidden = true;
    draft = info ? { id: info.id, version: info.version, audio: sound } : { version: 0 };
    studio.reset();
    savedSound = sound;
    attach(sound, false);
    history.length = 0;
    future.length = 0;
    editing = null;
    project = next;
    saved = isSaved ? next : null;
    images = nextImages;
    refresh(info?.cursor ?? 0);
    setStatus(info ? "stored" : "ready");
    if (!info && !isSaved) queueDraft();
  }

  click("newProject", () => {
    pause();
    $("scriptError").textContent = "";
    $("templates").showModal();
  });
  click("closeNew", () => $("templates").close());
  for (const kind of [...core.templates, "fromText"]) {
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
    if ($(button)) click(button, () => {
      pause();
      $(id).click();
    });
    $(id).addEventListener("change", async () => {
      const file = $(id).files[0];
      $(id).value = "";
      if (!file) return;
      $("loading").showModal();
      try { await accept(file); }
      catch (error) {
        if($("templates").open) $("scriptError").textContent=error.message||t("failed");
        else notify(error.message || t("failed"));
      }
      finally { $("loading").close(); }
    });
  }
  $("loading").addEventListener("cancel", (event) => event.preventDefault());
  filePicker("open", "projectFile", async (file) => {
    const packed = /\.ghayl$/i.test(file.name);
    if (!packed && file.size > fileLimit) throw Error(t("size"));
    const { project: next, audio: sound } = packed
      ? await portable.open(file) : { project: checked(JSON.parse(await file.text())) };
    for(const clip of next.tracks||[]) if(clip.file)
      clip.file=new File([await clip.file.arrayBuffer()],clip.file.name,{type:clip.file.type});
    const nextImages = await core.loadImages(next);
    if (discardAllowed()) {
      const detached = sound && new File([await sound.arrayBuffer()], sound.name, { type: sound.type });
      replace(next, nextImages, true, detached);
    }
  });
  filePicker("audio", "audioFile", async file => {
    if (!file.size || file.size > 96 * 1024 * 1024)
      throw Error("Audio limit is 96 MiB · الحد الأقصى للصوت ٩٦ ميبيبايت");
    // Detach from the original path so drafts survive moving or deleting the source.
    attach(new File([await file.arrayBuffer()], file.name, { type: file.type }));
  });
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
    const duplicate = project.scenes.findIndex(scene => scene.image === image);
    const [decoded] = duplicate < 0
      ? await core.loadImages({ ...next, scenes: [next.scenes[active]] })
      : [images[duplicate]];
    if (!decoded) throw Error(t("badImage"));
    nextImages[active] = decoded;
    apply(next, nextImages, cursor);
  });

  function filename(ext) {
    const name = project.name.replace(/[^\p{L}\p{M}\p{N}_ .-]+/gu, " ").trim().replace(/\.+$/, "");
    return "Ghayl-" + (name || "Frames") + "." + ext;
  }

  click("save", () => handle(() => {
    if (!project.tracks?.some(t=>t.file) && (!soundtrack || !canPack(soundtrack))) return $("json").click();
    out.download(portable.pack(project, soundtrack), filename("ghayl"));
    saved = project;
    savedSound = soundtrack;
    notify(t("bundled"));
  }));
  click("json", () => handle(() => {
    if (project.tracks?.some(t=>t.file)) return $("save").click();
    const file = new Blob([JSON.stringify(checked(project))], { type: "application/json" });
    out.download(file, filename("json"));
    saved = project;
    savedSound = null;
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
    $("exportFallback").hidden = true;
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
      $("exportFallback").hidden = false;
      $("exportMessage").textContent = error.message || t("failed");
    } finally {
      controller = null;
      $("cancelExport").hidden = $("progress").hidden = true;
      $("closeExport").hidden = false;
      if (signal.aborted) render.close();
      else if (videoLink.hidden) $("closeExport").focus();
    }
  });
  click("saveFallback", () => $("save").click());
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
    if (dirty() || controller) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) { pause(); flushDraft(); }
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
      navigate(cursor + (key === "arrowright" ? 1 : -1)*(event.shiftKey?1:1/30));
    }
  });

  function redraw() {
    if(!media.available(Math.min(cursor,core.duration(project)-.00001))) return;
    globalThis.GhaylDraw(context,project,cursor,images,media);
    if(!$("clipEdit").hidden) {
      const mini=$("mini"), c=mini.getContext("2d");
      const scale=Math.min(mini.width/canvas.width,mini.height/canvas.height);
      const w=scale*canvas.width,h=scale*canvas.height;
      c.clearRect(0,0,mini.width,mini.height);
      c.drawImage(canvas,(mini.width-w)/2,(mini.height-h)/2,w,h);
    }
  }
  const media=GhaylMedia.create(()=>{
    if(!playing) {media.sync(Math.min(cursor,core.duration(project)-.00001));redraw();}
  },()=>notify(t("failed")));
  const studio=GhaylStudio({
    $,core,read:()=>({project,scene:project.scenes[active],cursor,sound:soundtrack}),
    change:(delta,at=cursor)=>apply({...project,...delta},images,at),
    sceneEdit:delta=>apply(patchScene(delta),images,cursor),
    navigate,pause,pick:filePicker,notify,download:out.download,
    replaceTemplate:async model=>{
      if(!discardAllowed()) return;
      const decoded=await core.loadImages(model);
      $("templates").close();replace(model,decoded,false);
    }
  });
  translate();
  images = project.scenes.map(() => null);
  refresh(0);
})();
