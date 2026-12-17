// Generate file://-safe pages and the index consumed by the GhaylStack library.
const escape = s => s.replaceAll("&","&amp;").replaceAll("<","&lt;")
  .replaceAll(">","&gt;").replaceAll('"',"&quot;");
const search = () => {
  const fold = text => text.normalize("NFKD").replace(/[\p{M}ـ]/gu,"")
    .replace(/ة/g,"ه").replace(/ى/g,"ي").toLowerCase();
  const input = document.querySelector("input");
  const cards = [...document.querySelectorAll("article")];
  function update() {
    const query = fold(input.value).trim();
    const words = query.split(/\s+/);
    const results = cards.map(card => {
      const heading = fold(card.querySelector("h2").textContent);
      const summary = fold(card.textContent);
      const index = summary + " " + fold(card.dataset.keywords);
      card.hidden = !words.every(w => index.includes(w));
      const score = !query ? 0 : heading.includes(query) ? 3 :
        words.every(word => heading.includes(word)) ? 2 : summary.includes(query) ? 1 : 0;
      return { card, score };
    });
    results.sort((a,b) => b.score - a.score);
    document.querySelector("section").replaceChildren(...results.map(r => r.card));
    const visible = results.filter(r => !r.card.hidden).length;
    document.querySelector("#none").hidden = !!visible;
  }
  input.addEventListener("input", update);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") document.querySelector("article:not([hidden]) a")?.click();
    if (e.key === "Escape") { input.value = ""; update(); }
  });
  document.addEventListener("keydown", e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault(); input.focus(); input.select();
    }
  });
  update();
};
export function handbook(read) {
  const pages = {};
  const topics = JSON.parse(read("docs/topics.json"));
  for (const lang of ["ar","en"]) {
    const ar = lang === "ar", other = ar ? "en" : "ar";
    const t = (en, arabic) => ar ? arabic : en;
    const title = t("Ghayl Frames handbook","دليل غيل فريمز");
    const rows = topics.map(([key, aliases, arabic, english]) => {
      if (!/^[a-z0-9-]+$/.test(key)) throw Error(key);
      const [title, description, ...paragraphs] = ar ? arabic : english;
      return { url:key + "/", title, description, text:paragraphs.join("\n\n"), aliases };
    });
    if (new Set(rows.map(item => item.url)).size !== rows.length) throw Error("Duplicate topic");
    pages["docs/search-" + lang + ".json"] = JSON.stringify(rows, null, 2) + "\n";
    function page(item, body) {
      const up = item ? "../" : "";
      const name = item ? item.title : title;
      return '<!doctype html>\n<html lang="' + lang + '" dir="' + t("ltr","rtl") + '"><head>' +
        '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
        '<title>' + escape(name) + ' · Ghayl Frames</title><link rel="stylesheet" href="' + up + '../guide.css">' +
        '</head><body><header><a dir="ltr" href="' + up + '../../index.html?lang=' + lang + '"><strong>Ghayl <b>Frames</b></strong></a>' +
        '<a class="switch" href="' + up + '../' + other + '/' + (item?.url || "") + 'index.html" lang="' + other + '">' + t("العربية","English") + '</a>' +
        '<a class="edit" href="' + up + '../../Ghayl-Frames.html?lang=' + lang + '">' + t("Open editor","افتح المحرّر") + '</a></header>' +
        '<main><nav>' + (item ? '<a href="../index.html">' + title + '</a>' : t("User guide","دليل الاستخدام")) +
        ' · <bdi>1.3.0</bdi></nav><h1>' + escape(name) + '</h1>' + body + '</main>' +
        '<footer><a href="https://ghaylstack.github.io/library/' + lang + '/?product=frames">' + t("All handbooks","مكتبة الأدلة") +
        '</a><a href="https://github.com/GhaylStack/ghayl-frames/issues/new/choose">' + t("Get support","الدعم") + '</a></footer></body></html>\n';
    }
    const prompt = t("Search the guide","ابحث في الدليل");
    pages["docs/" + lang + "/index.html"] = page(null,
      '<div role="search"><input type="search" aria-label="' + prompt + '" placeholder="' + prompt + '"><kbd dir="ltr">Ctrl K</kbd></div>' +
      '<p id="none" role="status" hidden>' + t("Try a shorter search.","جرّب كلمة أقصر.") + '</p>' +
      '<section>' + rows.map((item,i) => '<article data-keywords="' + escape(item.aliases + " " + item.text.replaceAll("\n"," ")) +
        '"><a href="' + item.url + 'index.html"><small dir="ltr">' + String(i+1).padStart(2,"0") + '</small><h2>' + escape(item.title) +
        '</h2><p>' + escape(item.description) + '</p></a></article>').join("\n") + '</section><script>(' + search.toString() + ')()</script>');
    rows.forEach((item,i) => {
      const lines = (ar ? topics[i][2] : topics[i][3]).slice(2);
      const next = rows[(i+1)%rows.length];
      pages["docs/" + lang + "/" + item.url + "index.html"] = page(item,
        '<div class="body"><p class="intro">' + escape(item.description) + '</p>' +
        lines.map(p => p.startsWith("npm ") || p.startsWith("node ") ?
          '<pre tabindex="0" dir="ltr"><code>' + escape(p) + '</code></pre>' : '<p>' + escape(p) + '</p>').join("\n") +
        '<a class="next" href="../' + next.url + 'index.html">' + t("Next · ","التالي · ") + escape(next.title) + '</a></div>');
    });
  }
  return pages;
}
