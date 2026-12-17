// Ghayl Frames • Scene rendering is driven by the playhead, including the background.
// Classic script shared by the editor, offline player and frame-by-frame exports.
(() => {
  "use strict";

  const palettes = {
    lagoon: {
      base: "#06101f", deep: "#0c3344", ink: "#f1fffe", muted: "#b9d9e1",
      accent: "#62f4d2", edge: "#46bde7", glass: "#143f59", panel: "#071a29",
    },
    dusk: {
      base: "#160f2a", deep: "#432446", ink: "#fff7f0", muted: "#e8cbeb",
      accent: "#ffbb8e", edge: "#c5a0ff", glass: "#663775", panel: "#210f2f",
    },
    paper: {
      base: "#fffaf0", deep: "#d6ebe4", ink: "#162e36", muted: "#355962",
      accent: "#006d62", edge: "#336f99", glass: "#abd7d2", panel: "#f8fcfa",
    },
  };
  const sans = '"Segoe UI", "Noto Sans Arabic", Arial, sans-serif';
  const mono = 'Consolas, "Liberation Mono", "Noto Sans Arabic", monospace';
  const tau = 2 * Math.PI;
  const clamp = (x) => Math.max(0, Math.min(1, x));
  const ease = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const two = (n) => String(n).padStart(2, "0");
  const segmenter = typeof Intl !== "undefined" && Intl.Segmenter
    ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;

  function direction(value, fallback) {
    const first = value.match(/\p{Letter}/u);
    if (!first) return fallback;
    return /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}]/u.test(first[0])
      ? "rtl" : "ltr";
  }

  function box(c, x, y, w, h, r, fill, stroke, weight = 1.5) {
    r = Math.min(w / 2, h / 2, r);
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = weight;
      c.stroke();
    }
  }

  // Keep grapheme clusters whole, even inside a URL or a line of source code.
  function wrap(c, value, width, code, fallback) {
    const lines = [];
    const fits = (s) => c.measureText(s).width <= width;
    for (const paragraph of value.replace(/\r\n?/g, "\n").split("\n")) {
      const dir = direction(paragraph, fallback);
      c.direction = dir;
      let line = "";
      const put = () => {
        lines.push({ text: line.trimEnd(), dir });
        line = "";
      };
      for (let token of paragraph.replace(/\t/g, "  ").match(/\S+|\s+/gu) || []) {
        if (fits(line + token)) {
          line += token;
          continue;
        }
        if (line.trim()) put();
        if (!code) {
          if (!token.trim()) continue;
          line = "";
        }
        if (fits(line + token)) {
          line += token;
          continue;
        }
        const parts = segmenter ? segmenter.segment(token) : Array.from(token);
        for (const part of parts) {
          const letter = part.segment || part;
          if (line && !fits(line + letter)) put();
          line += letter;
        }
      }
      put();
    }
    return lines;
  }

  // Layout is independent of time. Retain one scene's measurements per canvas
  // so that long titles and code do not need hundreds of metric calls per frame.
  const layouts = new WeakMap();

  function measure(c, cache, values, area, limit, font, fallback, code = false) {
    const key = JSON.stringify([values, area.w, area.h, limit, font, fallback, code]);
    if (cache.has(key)) return cache.get(key);
    const face = code ? mono : sans;
    let lo = 1;
    let hi = Math.floor(limit);
    let result;
    while (lo <= hi) {
      const size = Math.floor((lo + hi) / 2);
      c.font = font + " " + size + "px " + face;
      const groups = values.map((value) => wrap(c, value, area.w * 0.985, code, fallback));
      let up = size * 0.84;
      let down = size * 0.28;
      let count = 0;
      for (const group of groups) {
        for (const line of group) {
          c.direction = line.dir;
          const m = c.measureText(line.text);
          up = Math.max(up, m.actualBoundingBoxAscent || 0);
          down = Math.max(down, m.actualBoundingBoxDescent || 0);
          count++;
        }
      }
      const leading = up + down + size * (font >= 700 ? 0.13 : 0.26);
      const height = count * leading;
      // Pathological newline-heavy input may exceed the area even at one pixel.
      const squeeze = Math.min(1, area.h / height);
      if (height <= area.h || size === 1) {
        result = {
          groups, leading: leading * squeeze, up, down, height: height * squeeze,
          font: c.font, squeeze,
        };
        lo = size + 1;
      } else {
        hi = size - 1;
      }
    }
    cache.set(key, result);
    return result;
  }

  function write(c, metrics, group, area, color, align, offset = 0) {
    const { leading, up, down, font, squeeze } = metrics;
    let y = area.y + (area.h - (group.length - 1) * leading + (up - down) * squeeze) / 2 + offset;
    if (squeeze < 1) {
      c.save();
      c.scale(1, squeeze);
    }
    c.font = font;
    c.fillStyle = color;
    for (const { text, dir } of group) {
      c.direction = dir;
      c.textAlign = align;
      const x = area.x + (align === "center" ? area.w / 2 : align === "right" ? area.w : 0);
      c.fillText(text, x, y / squeeze, area.w);
      y += leading;
    }
    if (squeeze < 1) c.restore();
  }

  function backdrop(c, p, w, h, t, rtl, local) {
    c.save();
    if (rtl) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    const sky = c.createRadialGradient(w * 0.81, h * 0.41, 0, w * 0.77, h * 0.47, w * 0.84);
    sky.addColorStop(0, p.deep);
    sky.addColorStop(1, p.base);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    // Contour lines inspired by the streams under the mountain terraces.
    if (local < 0.95) {
      const shift = (1 - Math.pow(1 - local / 0.95, 2)) * 1.7 - 0.35;
      const gleam = c.createLinearGradient(w * shift - 320, 0, w * shift + 260, 140);
      gleam.addColorStop(0, p.accent + "00");
      gleam.addColorStop(0.5, p.accent + "19");
      gleam.addColorStop(1, p.accent + "00");
      c.fillStyle = gleam;
      c.fillRect(0, 0, w, h);
    }
    const ink = c.createLinearGradient(0, 0, w, 0);
    ink.addColorStop(0, p.accent + "05");
    ink.addColorStop(0.46, p.edge + "16");
    ink.addColorStop(1, p.accent + "46");
    c.strokeStyle = ink;
    c.lineWidth = 1.45;
    const rise = Math.sin(t * 0.67) * 46;
    for (let i = 0; i < 30; i++) {
      c.beginPath();
      c.moveTo(-5, h - 105 + i * 9);
      c.bezierCurveTo(
        w * 0.54, h + 20 - i * 14 + rise,
        w * 0.72, h * 0.14 + i * 31 - rise,
        w + 5, h * 0.19 + i * 18,
      );
      c.stroke();
    }
    c.restore();
  }

  // Project the rounded edges of an acrylic frame stack onto an isometric plane.
  function prism(c, p, x, y, size, t, intro) {
    c.save();
    c.translate(x, y + Math.sin(t * 1.4) * 12);
    const scale = (size / 600) * (1 - 0.055 * intro);
    c.scale(scale, scale);
    const light = c.createRadialGradient(0, 0, 0, 0, 0, 300);
    light.addColorStop(0, p.accent + "4d");
    light.addColorStop(1, p.accent + "00");
    c.fillStyle = light;
    c.fillRect(-300, -300, 600, 600);
    for (let i = 0; i < 5; i++) {
      c.save();
      const k = i - 2;
      const spread = 1 + Math.sin(t * 1.1) * 0.095 + intro * 0.14;
      c.translate(k * 52 * spread, -k * 22 * spread);
      c.transform(0.86, 0.31 + Math.sin(t * 0.71) * 0.04, 0, 1, 0, 0);
      const pane = c.createLinearGradient(-180, -180, 180, 180);
      pane.addColorStop(0, p.accent + "88");
      pane.addColorStop(0.48, p.glass + (i === 4 ? "d6" : "52"));
      pane.addColorStop(1, p.edge + "6e");
      box(c, -174, -167, 348, 334, 42, pane, p.accent + "ab", 3);
      box(c, -164, -157, 328, 314, 36, null, p.ink + "54");
      if (i === 4) {
        c.fillStyle = p.accent;
        c.beginPath();
        c.moveTo(-43, -70);
        c.lineTo(75, 0);
        c.lineTo(-43, 70);
        c.closePath();
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }

  function photo(c, p, image, area, intro) {
    const { x, y, w, h } = area;
    const iw = image.naturalWidth || image.width;
    const ih = image.naturalHeight || image.height;
    if (!(iw && ih)) return;
    const scale = Math.min((w - 24) / iw, (h - 24) / ih) * (1 - 0.026 * intro);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) / 2;
    const dy = y + (h - dh) / 2;
    box(c, dx - 12, dy - 12, dw + 24, dh + 24, 14, p.panel, p.edge + "94", 2);
    c.drawImage(image, dx, dy, dw, dh);
  }

  function headline(s) {
    const { c, p, a, scene, cache, dir, align, intro, quote } = s;
    const hasBody = scene.body.trim().length > 0;
    const gap = hasBody ? 28 : 0;
    const titleBox = { ...a, h: hasBody ? a.h * 0.51 : a.h };
    const title = measure(c, cache, [scene.title], titleBox, quote ? 114 : 146, 800, dir);
    const room = { ...a, h: a.h - title.height - gap };
    const body = hasBody ? measure(c, cache, [scene.body], room, 53, 500, dir) : null;
    const stackHeight = title.height + gap + (body?.height || 0);
    const top = a.y + (a.h - stackHeight) / 2;
    const dock = quote ? "center" : align;
    write(c, title, title.groups[0], { ...a, y: top, h: title.height }, p.ink, dock, 11 * intro);
    if (body) {
      const rect = { ...a, y: top + title.height + gap, h: body.height };
      write(c, body, body.groups[0], rect, p.muted, dock, 18 * intro);
    }
  }

  function quotation(s) {
    const { c, p, a, intro } = s;
    const r = Math.min(88, a.h * 0.15);
    c.save();
    c.translate(a.x + a.w / 2, a.y + r * 0.5 + 8 * intro);
    c.scale(r / 100, r / 100);
    for (const x of [-53, 10]) {
      c.beginPath();
      c.moveTo(x, 32);
      c.quadraticCurveTo(x - 7, -28, x + 40, -40);
      c.lineTo(x + 40, -24);
      c.quadraticCurveTo(x + 21, -16, x + 22, -2);
      c.lineTo(x + 43, -2);
      c.lineTo(x + 43, 32);
      c.closePath();
      c.fillStyle = p.accent;
      c.fill();
    }
    c.restore();
    headline({ ...s, a: { ...a, y: a.y + r, h: a.h - r }, quote: true });
  }

  function detail(s) {
    const { c, p, a, scene, cache, dir, align, rtl, intro, local } = s;
    const isCode = scene.style === "code";
    const headBox = { ...a, h: a.h * 0.28 };
    const title = measure(c, cache, [scene.title], headBox, 96, 800, dir);
    write(c, title, title.groups[0], { ...headBox, h: title.height }, p.ink, align, 9 * intro);
    const y = a.y + title.height + 32;
    const h = a.h - title.height - 32;
    if (isCode) {
      box(c, a.x, y, a.w, h, 25, p.panel, p.edge + "87", 2);
      for (let i = 0; i < 3; i++) {
        box(c, a.x + 30 + i * 25, y + 24, 13, 13, 7, [p.accent, p.edge, p.muted][i]);
      }
      box(c, a.x, y + 59, a.w, 2, 0, p.edge + "38");
      const rect = { x: a.x + 32, y: y + 76, w: a.w - 64, h: h - 96 };
      const text = measure(c, cache, [scene.body], rect, 48, 500, "ltr", true);
      write(c, text, text.groups[0], rect, p.ink, "left");
      const progress = clamp(local / scene.seconds);
      box(c, a.x + 8, y + 58, (a.w - 16) * progress, 3, 0, p.accent);
      return;
    }

    const lines = scene.body.split(/\r?\n/).map((v) => v.trim()).filter(Boolean);
    if (!lines.length) return;
    // Group unusually long lists so badges and gutters never consume the content.
    const perGroup = Math.ceil(lines.length / 8);
    const values = [];
    for (let i = 0; i < lines.length; i += perGroup) {
      const entries = lines.slice(i, i + perGroup);
      values.push(entries.map((entry, j) => (j ? (i + j + 1) + ". " : "") + entry).join("\n"));
    }
    const gap = 12;
    const count = values.length;
    const usable = h - (count - 1) * gap;
    const badge = Math.min(62, (usable / count) * 0.71);
    const inset = badge + 50;
    const rect = {
      x: a.x + (rtl ? 23 : inset), w: a.w - inset - 23, h: usable * 0.83,
    };
    const body = measure(c, cache, values, rect, 56, 500, dir);
    const extra = (usable - body.height) / count;
    let top = y;
    for (let i = 0; i < count; i++) {
      const move = (1 - ease((local - i * 0.056) / 0.48)) * (rtl ? -15 : 15);
      const group = body.groups[i];
      const rowH = group.length * body.leading + extra;
      const d = Math.max(1, Math.min(badge, rowH * 0.92));
      const left = rtl ? a.x + a.w - d - 20 : a.x + 20;
      c.save();
      c.translate(move, 0);
      box(c, a.x, top, a.w, rowH, 20, p.panel + "d9", p.edge + "45");
      box(c, left, top + (rowH - d) / 2, d, d, d / 2, p.accent);
      c.font = "700 " + d * 0.49 + "px " + sans;
      c.fillStyle = p.panel;
      c.direction = "ltr";
      c.textAlign = "center";
      c.fillText(String(i * perGroup + 1), left + d / 2, top + rowH / 2 + d * 0.17, d * 0.8);
      write(c, body, group, { ...rect, y: top, h: rowH }, p.ink, align);
      c.restore();
      top += rowH + gap;
    }
  }

  function furniture(s, project, w, h, pad, cue, time) {
    const { c, p, rtl, cache, dir, align } = s;
    const length = project.scenes.length;
    const label = project.name.replace(/\s+/g, " ").trim();
    const rect = { x: rtl ? pad + 205 : pad + 48, y: pad - 11, w: w - 2 * pad - 253, h: 56 };
    const name = measure(c, cache, [label], rect, 32, 700, dir);
    write(c, name, name.groups[0], rect, p.ink, align);
    const origin = rtl ? w - pad - 30 : pad;
    for (let i = 0; i < 3; i++) {
      box(c, origin + i * 9, pad + 7 - i * 3, 7, 26, 3, p.accent);
    }
    c.fillStyle = p.muted;
    c.font = "600 29px " + mono;
    c.direction = "ltr";
    c.textAlign = rtl ? "left" : "right";
    c.fillText(two(cue.index + 1) + " / " + two(length), rtl ? pad : w - pad, pad + 27, 184);
    const track = w - 2 * pad;
    const scale = track / cue.total;
    const gap = Math.min(9, scale * 0.15);
    let elapsed = 0;
    for (const item of project.scenes) {
      const x = pad + elapsed * scale;
      const width = item.seconds * scale - gap;
      const played = width * clamp((time - elapsed) / item.seconds);
      box(c, rtl ? w - x - width : x, h - pad - 7, width, 6, 3, p.muted + "50");
      if (played > 0) box(c, rtl ? w - x - played : x, h - pad - 7, played, 6, 3, p.accent);
      elapsed += item.seconds;
    }
  }

  const faces={sans,serif:'Georgia, "Times New Roman", serif',mono,tahoma:"Tahoma, Arial, sans-serif"};
  function transform(c,v,w,h) {
    c.translate(w*v.x/100,h*v.y/100);
    c.scale(v.scale/100,v.scale/100);
    c.globalAlpha=v.opacity/100;
  }
  function textLayer(c,v,value,t,w,h,pos) {
    c.save();
    const progress=ease(t/0.5);
    transform(c,pos,w,h);
    if(v.motion!=="still") c.globalAlpha*=progress;
    if(v.motion==="lift") c.translate(0,(1-progress)*h*0.12);
    if(v.motion==="pop") c.scale(.55+.45*progress,.55+.45*progress);
    const size=v.size*Math.min(w,h)/1000;
    c.font="700 "+size+"px "+faces[v.font];
    c.fillStyle=v.color;
    c.shadowColor="#000a"; c.shadowBlur=size/8;
    const rows=wrap(c,value,w*.91,false,"ltr");
    c.textAlign="center"; c.textBaseline="middle";
    rows.forEach(({text,dir},i)=>{
      c.direction=dir;
      c.fillText(text,0,(i-(rows.length-1)/2)*size*1.3,w*.94);
    });
    c.restore();
  }
  function composite(c,p,seconds,media) {
    const {width:w,height:h}=c.canvas;
    const core=globalThis.GhaylCore;
    const time=Math.min(seconds,core.duration(p)-.00001);
    const f=Math.floor(time*30+1e-6);
    c.save();
    c.resetTransform();
    (p.tracks||[]).forEach((v,i)=>{
      const local=f-v.start;
      if(local<0 || local>=v.length) return;
      if(v.kind==="text") textLayer(c,v,v.text,local/30,w,h,core.pose(v,local));
      if(v.kind!=="video") return;
      const el=media?.get(i);
      if(!el || el.readyState<2 || !el.videoWidth) return;
      c.save();
      const mix=core.ease(Math.min(1,local/Math.min(v.fade,v.length)),v.curve);
      if(v.entrance==="wipe" || v.entrance==="iris") {
        c.beginPath();
        if(v.entrance==="iris") c.arc(w/2,h/2,Math.hypot(w,h)*mix/2,0,tau);
        else c.rect(p.lang==="ar"?w*(1-mix):0,0,w*mix,h);
        c.clip();
      }
      if(v.entrance==="slide") c.translate((p.lang==="ar"?1:-1)*(1-mix)*w,0);
      if(v.entrance==="rise") c.translate(0,(1-mix)*h);
      transform(c,core.pose(v,local),w,h);
      if(v.entrance==="dissolve") c.globalAlpha*=mix;
      if(v.entrance==="zoom") c.scale(mix,mix);
      const zoom=(v.fit==="cover"?Math.max:Math.min)(w/el.videoWidth,h/el.videoHeight);
      const dw=zoom*el.videoWidth,dh=zoom*el.videoHeight;
      c.drawImage(el,-dw/2,-dh/2,dw,dh);
      c.restore();
    });
    const cue=p.burn!==false&&p.captions?.find(v=>time*1000>=v.start && time*1000<v.end);
    if(cue) {
      const unit=Math.min(w,h);
      const area={x:w*.06,y:h*.7,w:w*.88,h:h*.24};
      const m=measure(c,new Map(),[cue.text],area,unit*.052,700,"ltr");
      const rect={...area,y:h*.93-m.height,h:m.height};
      const pad=unit*.012;
      box(c,rect.x-pad,rect.y-pad,rect.w+pad*2,m.height+pad*2,pad,"#030915d8");
      write(c,m,m.groups[0],rect,"white","center");
    }
    c.restore();
  }
  globalThis.GhaylDraw=function(ctx,project,seconds,images=[],media) {
    sceneFrame(ctx,project,seconds,images);
    composite(ctx,project,seconds,media);
  };

  // Composite complete frames, so text and photo opacity stay in sync.
  // Only the incoming half second is affected. Audio and captions keep their timing.
  const layers = new WeakMap();
  function sceneFrame(ctx, project, seconds, images) {
    const cue = globalThis.GhaylCore.locate(project, seconds);
    const mode = cue.scene.transition;
    const span=Math.min(cue.scene.seconds,(cue.scene.fade??15)/30);
    if (!cue.index || !mode || mode === "cut" || cue.local >= span)
      return paint(ctx, project, cue, images);
    const { width, height } = ctx.canvas;
    let layer = layers.get(ctx);
    if (!layer || layer.width !== width || layer.height !== height) {
      layer = document.createElement("canvas");
      layer.width = width;
      layer.height = height;
      layers.set(ctx, layer);
    }
    const prior = globalThis.GhaylCore.locate(project, cue.start - 0.0001);
    paint(ctx, project, prior, images);
    paint(layer.getContext("2d"), project, cue, images);
    const mix = globalThis.GhaylCore.ease(cue.local/span,cue.scene.curve||"smooth");
    ctx.save();
    ctx.resetTransform();
    if (mode === "wipe") {
      ctx.beginPath();
      ctx.rect(project.lang === "ar" ? width * (1 - mix) : 0, 0, width * mix, height);
      ctx.clip();
    } else if(mode==="iris") {
      ctx.beginPath(); ctx.arc(width/2,height/2,Math.hypot(width,height)*mix/2,0,tau); ctx.clip();
    } else if(mode==="slide") ctx.translate((project.lang==="ar"?1:-1)*(1-mix)*width,0);
    else if(mode==="rise") ctx.translate(0,(1-mix)*height);
    else if(mode==="zoom") {
      ctx.translate(width*(1-mix)/2,height*(1-mix)/2);
      ctx.scale(mix,mix); ctx.globalAlpha=mix;
    } else ctx.globalAlpha = mix;
    ctx.drawImage(layer, 0, 0);
    ctx.restore();
  };

  function paint(ctx, project, cue, images) {
    const { scene, index, start, local } = cue;
    const time = start + local;
    const image = images[index];
    const p = palettes[project.theme] || palettes.lagoon;
    const rtl = project.lang === "ar";
    const scale = Math.min(ctx.canvas.width, ctx.canvas.height) / 1000;
    if (!(scale > 0)) return;
    const w = ctx.canvas.width / scale;
    const h = ctx.canvas.height / scale;
    const wide = w > h * 1.25;
    const tall = h > w * 1.25;
    const pad = wide ? 79 : 64;
    const area = { x: pad, y: pad + 88, w: w - 2 * pad, h: h - 2 * pad - 154 };
    const intro = 1 - ease(local / 0.63);
    const dir = rtl ? "rtl" : "ltr";
    const key = JSON.stringify([scene.title, scene.body, scene.style, project.name, dir, !!image, w, h]);
    if (layouts.get(ctx)?.key !== key) layouts.set(ctx, { key, cache: new Map() });
    const { cache } = layouts.get(ctx);

    ctx.save();
    try {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.textBaseline = "alphabetic";
      backdrop(ctx, p, w, h, time, rtl, local);
      const showPrism = scene.style === "title" && !image && !scene.textStyle;
      if (image || showPrism) {
        const art = { ...area };
        if (wide) {
          art.w *= 0.4;
          area.w -= art.w + 53;
          if (rtl) area.x += art.w + 53;
          else art.x += area.w + 53;
        } else {
          art.h *= tall ? 0.42 : 0.36;
          area.h -= art.h + 30;
          if (image) area.y += art.h + 30;
          else art.y += area.h + 30;
        }
        if (image) photo(ctx, p, image, art, intro);
        else prism(ctx, p, art.x + art.w / 2, art.y + art.h / 2, Math.min(art.w, art.h), time, intro);
      }
      const align = rtl ? "right" : "left";
      const s = { c: ctx, p, a: area, scene, cache, rtl, dir, align, local, intro };
      if (scene.textStyle) textLayer(ctx,scene.textStyle,[scene.title,scene.body].filter(Boolean).join("\n"),
        local,w,h,scene.textStyle);
      else if (scene.style === "quote") quotation(s);
      else if (scene.style === "steps" || scene.style === "code") detail(s);
      else headline(s);
      furniture(s, project, w, h, pad, cue, time);
    } finally {
      ctx.restore();
    }
  };
})();
