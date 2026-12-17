// The project format is shared by the browser, CLI, and the playback page.
(() => {
  "use strict";
  const MiB = 1024 * 1024;
  const sizes = { wide: [1280, 720], vertical: [720, 1280], square: [1080, 1080] };

  const fps = 30;
  const frame = seconds => Math.round(seconds * fps);
  const snap = seconds => frame(seconds) / fps;
  const curves = ["linear", "smooth", "in", "out"];
  const transitions = ["cut", "dissolve", "wipe", "slide", "iris", "zoom", "rise"];
  const num = (v, min, max) => {
    requireThat(Number.isFinite(v) && v >= min && v <= max, "Invalid value " + min + "–" + max,
      "القيمة خارج المدى " + min + "–" + max);
    return v;
  };
  const int = (v, min, max) => {
    requireThat(Number.isInteger(v), "Expected whole frames", "استخدم عدد إطارات صحيحًا");
    return num(v, min, max);
  };
  function transform(v) {
    return { x:num(v.x ?? 50,-100,200), y:num(v.y ?? 50,-100,200),
      scale:num(v.scale ?? 100,1,400), opacity:num(v.opacity ?? 100,0,100) };
  }
  function typography(v) {
    const color = v.color ?? "#ffffff";
    requireThat(/^#[a-fA-F0-9]{6}$/.test(color) && typeof color === "string","Check text colour","تحقق من اللون");
    return { ...transform(v), color, font:choice(v.font ?? "sans",["sans","serif","mono","tahoma"],"font","الخط"),
      size:num(v.size ?? 66,10,260), motion:choice(v.motion ?? "still",["still","fade","lift","pop"],"motion","الحركة") };
  }
  function track(v) {
    const kind = choice(v.kind,["video","text","music","sfx","voice"],"track","المسار");
    const start=int(v.start,0,35999), length=int(v.length,1,36000-start);
    const clip={kind,start,length,offset:int(v.offset ?? 0,0,2592000),volume:num(v.volume ?? 100,0,100)};
    if (kind === "text") {
      clip.text=line(v.text,380,true,"overlay","النص");
      Object.assign(clip,typography(v));
    } else {
      requireThat(v.file instanceof File && v.file.size > 0, "Open the .ghayl file with media","افتح ملف ‎.ghayl المضمّن بالوسائط");
      clip.file=v.file;
      clip.frames=int(v.frames,1,2592000);
      requireThat(clip.offset+length<=clip.frames,"Trim exceeds source","القص يتجاوز مدة الملف");
      if (kind === "video") {
        Object.assign(clip,transform(v));
        clip.entrance=choice(v.entrance??"cut",transitions,"transition","الانتقال");
        clip.fade=int(v.fade??15,1,90);
        clip.curve=choice(v.curve??"smooth",curves,"curve","المنحنى");
        clip.fit=choice(v.fit ?? "cover",["cover","contain"],"fit","ملاءمة الفيديو");
      }
    }
    if (kind==="text" || kind==="video") {
      const keys=v.keys ?? [];
      requireThat(Array.isArray(keys) && keys.length<=100,"Use up to 100 keyframes","حتى ١٠٠ إطار رئيسي");
      clip.keys=keys.map(k=>({at:int(k.at,0,35999),...transform(k),
        curve:choice(k.curve ?? "smooth",curves,"curve","المنحنى")})).sort((a,b)=>a.at-b.at);
      requireThat(clip.keys.every((k,i)=>!i || k.at!==clip.keys[i-1].at),"Duplicate keyframe","إطار رئيسي مكرر");
    }
    return clip;
  }
  function ease(t,curve) {
    if (curve==="smooth") return t*t*(3-2*t);
    if (curve==="in") return t*t;
    if (curve==="out") return t*(2-t);
    return t;
  }
  function pose(clip, at) {
    let a={...transform(clip),at:0};
    for (const b of clip.keys || []) {
      if (at >= b.at) { a=b; continue; }
      const t=ease((at-a.at)/(b.at-a.at),b.curve);
      return Object.fromEntries(["x","y","scale","opacity"].map(k=>[k,a[k]+(b[k]-a[k])*t]));
    }
    return transform(a);
  }
  function captions(rows) {
    requireThat(Array.isArray(rows) && rows.length<=1000,"Use up to 1000 cues","حتى ١٠٠٠ سطر ترجمة");
    const result=rows.map(v=>({start:int(v.start,0,1199999),end:int(v.end,v.start+1,1200000),
      text:line(v.text,500,true,"caption","الترجمة")})).sort((a,b)=>a.start-b.start);
    requireThat(result.every((v,i)=>!i||v.start>=result[i-1].end),"Overlapping captions","تداخل في توقيت الترجمة");
    return result;
  }
  function parseSrt(text) {
    const stamp=s=>{
      const m=/^(\d{2}):([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(s);
      requireThat(m,"Check SRT times","راجع توقيت SRT");
      return (+m[1]*3600 + +m[2]*60 + +m[3])*1000 + +m[4];
    };
    return captions(text.replace(/\r\n?/g,"\n").trim().split(/\n[ \t]*\n+/).map(block=>{
      const lines=block.split("\n");
      if (/^\d+$/.test(lines[0].trim())) lines.shift();
      const times=(lines.shift()||"").trim().split(/\s*-->\s*/);
      requireThat(times.length===2,"Invalid SRT","ملف SRT غير صالح");
      return {start:stamp(times[0]),end:stamp(times[1]),text:lines.join("\n")
        .replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&amp;","&")};
    }));
  }
  function size(p) {
    if (!p.resolution || p.resolution==="auto") return [...sizes[p.format]];
    const h=Number(p.resolution), w=h*16/9;
    return p.format==="square"?[h,h]:p.format==="vertical"?[h,w]:[w,h];
  }
  const metadata = p => p.tracks ? {...p,tracks:p.tracks.map(({file,...v})=>v)} : p;
  function extras(p,input) {
    if (input.resolution!==undefined) p.resolution=choice(input.resolution,["auto","1080","2160"],"resolution","الدقة");
    if (input.quality!==undefined) p.quality=choice(input.quality,["compact","balanced","high"],"quality","الجودة");
    if (input.captions!==undefined) p.captions=captions(input.captions);
    if (input.burn!==undefined) p.burn=choice(input.burn,[true,false],"burn","دمج الترجمة");
    if (input.tracks!==undefined) {
      requireThat(Array.isArray(input.tracks)&&input.tracks.length<=24,"Use up to 24 layers","حتى ٢٤ طبقة");
      p.tracks=input.tracks.map(track);
      requireThat(p.tracks.reduce((n,c)=>n+(c.file?.size||0),0)<=256*MiB,
        "Track limit 256 MiB","حجم المسارات حتى ٢٥٦ ميبيبايت");
    }
  }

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
    extras(p,input);
    let bytes = 0;
    for (const s of input.scenes) {
      const n = p.scenes.length + 1;
      requireThat(Number.isFinite(s?.seconds) && s.seconds > 0 && frame(s.seconds) >= 1 && s.seconds <= 30,
        "Scene " + n + " needs 1–900 frames", "مدة المشهد " + n + " من ١ إلى ٩٠٠ إطار");
      const scene = {
        title: line(s.title, 100, true, "title " + n, "عنوان المشهد " + n),
        body: line(s.body, 380, false, "body " + n, "نص المشهد " + n),
        seconds: snap(s.seconds),
        style: choice(s.style, ["title", "steps", "quote", "code"], "layout", "التخطيط")
      };
      if (s.transition !== undefined)
        scene.transition = choice(s.transition, transitions, "transition", "الانتقال");
      if (s.fade !== undefined) scene.fade=int(s.fade,1,90);
      if (s.curve !== undefined) scene.curve=choice(s.curve,curves,"curve","المنحنى");
      if (s.textStyle) scene.textStyle=typography(s.textStyle);
      if (s.image != null && s.image !== "") {
        scene.image = known.has(s.image) || next.has(s.image) ? s.image : imageData(s.image);
        next.add(scene.image);
        bytes += scene.image.length;
        requireThat(bytes < 16 * MiB, "Project exceeds 16 MiB", "المشروع يتجاوز ١٦ ميبيبايت");
      }
      p.scenes.push(scene);
    }
    if (bytes > 15 * MiB || p.captions?.length || p.tracks?.length) {
      // The image data has already been validated as unescaped ASCII. Count it
      // separately to avoid allocating 16 MiB of JSON on every keystroke.
      const json = JSON.stringify(metadata(p), (key, value) => key === "image" ? "" : value, 2);
      const count = typeof TextEncoder === "function" ? new TextEncoder().encode(json).length :
        encodeURIComponent(json).replace(/%[\dA-F]{2}/g, "_").length;
      requireThat(bytes + count + 1 <= 16 * MiB, "Project exceeds 16 MiB", "المشروع يتجاوز ١٦ ميبيبايت");
    }
    return p;
  }

  function duration(p) {
    return Math.max(p.scenes.reduce((n,s)=>n+frame(s.seconds),0),
      ...(p.tracks||[]).map(v=>v.start+v.length), Math.ceil((p.captions?.at(-1)?.end||0)*fps/1000))/fps;
  }
  function locate(p, seconds) {
    const total = duration(p);
    const t = Math.min(total, Math.max(0, Number(seconds) || 0));
    let start = 0;
    for (let index = 0; index < p.scenes.length; index++) {
      const scene = p.scenes[index];
      if (t < snap(start + scene.seconds) || index === p.scenes.length - 1)
        return { start, index, scene, local: t - start, total };
      start = snap(start + scene.seconds);
    }
    throw new Error("Empty timeline");
  }

  const templates = {
    reel: { format:"vertical", theme:"dusk",
      en:["Weekend reel",["title",2,"On the road","A day on the coast"],["quote",2,"Catch the light","Golden hour"],["title",2,"Until tomorrow",""] ],
      ar:["رحلة قصيرة",["title",2,"على الطريق","يوم على الساحل"],["quote",2,"لاحق الضوء","ساعة الغروب"],["title",2,"إلى الغد",""]] },
    invite: { format:"square", theme:"paper",
      en:["Open studio",["title",4,"You’re invited","Friday · 6 PM"],["steps",5,"At the studio","Meet the artists\nTry a workshop\nShare a meal"]],
      ar:["الاستوديو المفتوح",["title",4,"ندعوك لزيارتنا","الجمعة · السادسة مساءً"],["steps",5,"في الاستوديو","تعرّف على الفنانين\nجرّب ورشة\nشاركنا العشاء"]] },
    briefing: { format:"wide", theme:"lagoon",
      en:["Briefing",["quote",3,"This week","In three minutes"],["steps",6,"Highlights","Progress\nChallenges\nNext steps"],["title",3,"Questions?","Join the discussion"]],
      ar:["الموجز",["quote",3,"هذا الأسبوع","في ثلاث دقائق"],["steps",6,"أبرز المستجدات","الإنجازات\nالتحديات\nالخطوات القادمة"],["title",3,"عندك سؤال؟","شارك في النقاش"]] },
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
    const stamp = ms => [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60]
      .map(pad).join(":")+","+String(ms%1000).padStart(3,"0");
    let f=0;
    const cues=p.captions?.length ? p.captions : p.scenes.map(s=>{
      const start=Math.round(f*1000/fps);
      f+=frame(s.seconds);
      return {start,end:Math.round(f*1000/fps),text:[s.title,s.body].join("\n")};
    });
    return cues.map(({start,end,text},i)=>{
      const lines=text.split("\n").filter(x=>x.trim()).join("\n")
        .replace(/-->/g,"→").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
      return (i+1)+"\n"+stamp(start)+" --> "+stamp(end)+"\n"+lines+"\n";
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
    validate, createValidator, size, frame, snap, fps, pose, ease, transitions, parseSrt, metadata, templates:Object.keys(templates), duration, locate, sample, fromText, srt, loadImages
  });
})();
