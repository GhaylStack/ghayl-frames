// The project format is shared by the browser, CLI, and the playback page.
(() => {
  "use strict";
  const MiB = 1024 * 1024;
  const sizes = { wide: [1280, 720], vertical: [720, 1280], square: [1080, 1080] };

  function requireThat(ok, en, ar) {
    if (!ok) throw new Error(en + " · " + ar);
  }
  function choice(value, values, key, label) {
    requireThat(values.includes(value), "Unknown " + key, label + " غير معروف");
    return value;
  }
  function line(value, max, required, key, ar) {
    requireThat(typeof value === "string" && value.length <= max &&
      (!required || value.trim()) && !/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value),
      "Check " + key + " (max " + max + ")", "راجع " + ar + " (الحد " + max + ")");
    return value.replace(/\r\n?/g, "\n");
  }
  function imageData(source) {
    requireThat(typeof source === "string" && source.length <= 2796230,
      "Image exceeds 2 MiB", "الصورة تتجاوز ٢ ميبيبايت");
    const prefix = /^data:image\/(?:png|jpeg|webp);base64,/.exec(source);
    const data = prefix && source.slice(prefix[0].length);
    requireThat(data && data.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(data) &&
      data.length / 4 * 3 - (data.endsWith("==") ? 2 : data.endsWith("=") ? 1 : 0) <= 2 * MiB &&
      ((source.startsWith("data:image/png;") && data.startsWith("iVBORw0KGgo")) ||
       (source.startsWith("data:image/jpeg;") && data.startsWith("/9j/")) ||
       (source.startsWith("data:image/webp;") && data.startsWith("UklGR"))),
      "Use an embedded PNG, JPEG or WebP image", "استخدم صورة مضمّنة من نوع PNG أو JPEG أو WebP");
    return source;
  }
  // An editor can reuse validation of unchanged, immutable data URLs.
  // Keep only the last validated set, never an unbounded global cache.
  function createValidator() {
    let known = new Set();
    return input => {
      const next = new Set();
      const p = normalize(input, known, next);
      known = next;
      return p;
    };
  }
  const validate = input => normalize(input, new Set(), new Set());
  function normalize(input, known, next) {
    requireThat(input?.version === 1, "Expected a version 1 project", "يلزم مشروع بالإصدار ١");
    requireThat(Array.isArray(input.scenes) && input.scenes.length >= 1 && input.scenes.length <= 40,
      "Use 1–40 scenes", "عدد المشاهد من ١ إلى ٤٠");
    const p = {
      version: 1,
      name: line(input.name, 80, true, "project name", "اسم المشروع"),
      lang: choice(input.lang, ["ar", "en"], "language", "خيار اللغة"),
      format: choice(input.format, Object.keys(sizes), "format", "المقاس"),
      theme: choice(input.theme, ["lagoon", "dusk", "paper"], "theme", "المظهر"),
      scenes: []
    };
    if (input.volume !== undefined) {
      requireThat(Number.isInteger(input.volume) && input.volume >= 0 && input.volume <= 100,
        "Volume must be 0–100", "مستوى الصوت من ٠ إلى ١٠٠");
      p.volume = input.volume;
    }
    let bytes = 0;
    for (const s of input.scenes) {
      const n = p.scenes.length + 1;
      requireThat(Number.isInteger(s?.seconds) && s.seconds >= 1 && s.seconds <= 30,
        "Scene " + n + " needs 1–30 whole seconds", "مدة المشهد " + n + " من ١ إلى ٣٠ ثانية كاملة");
      const scene = {
        title: line(s.title, 100, true, "title " + n, "عنوان المشهد " + n),
        body: line(s.body, 380, false, "body " + n, "نص المشهد " + n),
        seconds: s.seconds,
        style: choice(s.style, ["title", "steps", "quote", "code"], "layout", "التخطيط")
      };
      if (s.transition !== undefined)
        scene.transition = choice(s.transition, ["cut", "dissolve", "wipe"], "transition", "الانتقال");
      if (s.image != null && s.image !== "") {
        scene.image = known.has(s.image) || next.has(s.image) ? s.image : imageData(s.image);
        next.add(scene.image);
        bytes += scene.image.length;
        requireThat(bytes < 16 * MiB, "Project exceeds 16 MiB", "المشروع يتجاوز ١٦ ميبيبايت");
      }
      p.scenes.push(scene);
    }
    if (bytes > 15 * MiB) {
      // The image data has already been validated as unescaped ASCII. Count it
      // separately to avoid allocating 16 MiB of JSON on every keystroke.
      const json = JSON.stringify(p, (key, value) => key === "image" ? "" : value, 2);
      const count = typeof TextEncoder === "function" ? new TextEncoder().encode(json).length :
        encodeURIComponent(json).replace(/%[\dA-F]{2}/g, "_").length;
      requireThat(bytes + count + 1 <= 16 * MiB, "Project exceeds 16 MiB", "المشروع يتجاوز ١٦ ميبيبايت");
    }
    return p;
  }

  function duration(p) {
    return p.scenes.reduce((sum, s) => sum + s.seconds, 0);
  }
  function locate(p, seconds) {
    const total = duration(p);
    const t = Math.min(total, Math.max(0, Number(seconds) || 0));
    let start = 0;
    for (let index = 0; index < p.scenes.length; index++) {
      const scene = p.scenes[index];
      if (t < start + scene.seconds || index === p.scenes.length - 1)
        return { start, index, scene, local: t - start, total };
      start += scene.seconds;
    }
    throw new Error("Empty timeline");
  }

  const templates = {
    launch: {
      format: "wide", theme: "lagoon",
      en: ["Ghayl Frames",
        ["title", 4, "Your first cut", "A short film starts with a few lines."],
        ["steps", 5, "Build a scene", "Write a headline\nAdd a photograph\nSet the timing"],
        ["quote", 4, "One story. Three screens.", "Switch between wide, square and vertical before you export."]],
      ar: ["غيل فريمز",
        ["title", 4, "من نصّك إلى الشاشة", "ابدأ بأسطر قليلة، وشاهدها تتحوّل إلى مشاهد."],
        ["steps", 5, "رتّب مشهدك", "اكتب عنوانًا\nأضف صورة من جهازك\nاضبط توقيت العرض"],
        ["quote", 4, "قصّة واحدة بثلاثة مقاسات", "اختر العرض الأفقي أو المربّع أو العمودي قبل التصدير."]]
    },
    tutorial: {
      format: "wide", theme: "dusk",
      en: ["Ghayl Stack • Quick lesson",
        ["title", 3, "Find a change in Git", "Three commands to review a project before a commit."],
        ["code", 5, "Which files changed?", "git status --short"],
        ["code", 5, "Read the changes", "git diff\ngit diff --staged"],
        ["steps", 5, "Compare the results", "First, read the changes in your working tree.\nThen review the changes ready to commit."]],
      ar: ["غيل ستاك • درس قصير",
        ["title", 3, "كيف تراجع تغييرات Git؟", "ثلاثة أوامر تساعدك قبل حفظ التغييرات."],
        ["code", 5, "ما الملفات التي تغيّرت؟", "git status --short"],
        ["code", 5, "اقرأ الفروقات", "git diff\ngit diff --staged"],
        ["steps", 5, "قارن النتيجتين", "راجع أولًا ما لم تجهزه للحفظ.\nثم افحص التغييرات الجاهزة للحفظ."]]
    },
    story: {
      format: "vertical", theme: "paper",
      en: ["A morning in Oman",
        ["title", 4, "Before the heat", "At first light, we follow the water into the date gardens."],
        ["quote", 5, "The sound leads us", "We hear the falaj before we see it, just beyond a low stone wall."],
        ["title", 4, "Under the palms", "A small channel turns. A garden wakes."]],
      ar: ["صباح عُماني",
        ["title", 4, "قبل أن تشتدّ الشمس", "مع أول الضوء نتبع مجرى الماء إلى بساتين النخيل."],
        ["quote", 5, "دلّنا الصوت", "سمعنا خرير الفلج قبل أن نراه، خلف جدار قصير من الحجارة."],
        ["title", 4, "تحت النخيل", "ينعطف ساقي الفلج، ويستيقظ البستان."]]
    }
  };
  function sample(lang = "ar", template = "launch") {
    const pack = templates[choice(template, Object.keys(templates), "template", "القالب")];
    const [name, ...rows] = pack[choice(lang, ["ar", "en"], "language", "خيار اللغة")];
    return validate({ version: 1, lang, name, theme: pack.theme, format: pack.format,
      scenes: rows.map(([style, seconds, title, body], i) => ({
        style, seconds, title, body,
        ...(template === "launch" && i ? { transition: i === 1 ? "wipe" : "dissolve" } : {})
      })) });
  }
  function fromText(text, lang = "ar") {
    requireThat(typeof text === "string" && text.trim() && text.length <= 25000,
      "Enter up to 25,000 characters", "أدخل نصًا حتى ٢٥ ألف حرف");
    const parts = text.trim().replace(/\r\n?/g, "\n").split(/\n[ \t]*\n+/);
    const scenes = parts.map((para, i) => {
      const lines = para.trim().split("\n");
      let title = lines.shift().replace(/^#{1,6}\s+/, "").trim();
      if (title.length > 100) {
        const split = title.lastIndexOf(" ", 99);
        if (split > 0) {
          lines.unshift(title.slice(split + 1));
          title = title.slice(0, split);
        } else {
          lines.unshift(title);
          title = (lang === "ar" ? "المشهد " : "Scene ") + (i + 1);
        }
      }
      const body = lines.join("\n").trim();
      return { title, body, style: "title", seconds: Math.min(30, Math.max(3,
        Math.ceil((title + " " + body).trim().split(/\s+/).length / 2.5) + 1)) };
    });
    return validate({ version: 1, name: scenes[0].title.length <= 80 ? scenes[0].title : "Ghayl Frames",
      lang, format: "wide", theme: "lagoon", scenes });
  }
  function srt(p) {
    const pad = n => String(n).padStart(2, "0");
    const stamp = t => [Math.floor(t / 3600), Math.floor(t / 60) % 60, t % 60].map(pad).join(":") + ",000";
    let t = 0;
    return p.scenes.map((s, i) => {
      const begin = stamp(t);
      t += s.seconds;
      const lines = [s.title, s.body].join("\n").split("\n").filter(x => x.trim()).join("\n")
        .replace(/-->/g, "→").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      return (i + 1) + "\n" + begin + " --> " + stamp(t) + "\n" + lines + "\n";
    }).join("\n");
  }
  async function loadImages(p) {
    const images = [];
    const decoded = new Map();
    let pixels = 0;
    for (const scene of p.scenes) {
      if (!scene.image) { images.push(null); continue; }
      let img = decoded.get(scene.image);
      if (!img) {
        img = new Image();
        img.src = imageData(scene.image);
        await img.decode();
        decoded.set(scene.image, img);
      }
      const amount = img.naturalWidth * img.naturalHeight;
      pixels += amount;
      requireThat(amount > 0 && amount <= 16000000 && pixels <= 64000000,
        "Use smaller images (16 MP each, 64 MP total)", "صغّر الصور إلى ١٦ ميغابكسل للصورة و٦٤ للمشروع");
      images.push(img);
    }
    return images;
  }

  globalThis.GhaylCore = Object.freeze({
    validate, createValidator, size: p => [...sizes[p.format]], duration, locate, sample, fromText, srt, loadImages
  });
})();
