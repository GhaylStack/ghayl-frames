import { handbook } from "./handbook.mjs";
import { dirname } from "node:path";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

function makePages(read) {
  const script = name => '<script>\n' + read(name + '.js') + '\n</script>';
  const engine = script('core') + '\n' + script('draw') + '\n' + script('media');
  const head = '<!doctype html>\n<html lang="en"><head>\n<meta charset="utf-8">\n' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data: blob:; media-src data: blob:; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'">\n' +
    '<link rel="icon" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2040%2040%22%3E%3Crect%20width%3D%2240%22%20height%3D%2240%22%20rx%3D%2210%22%20fill%3D%22%23080f20%22%2F%3E%3Cpath%20d%3D%22M25%206H10a5%205%200%200%200-5%205v14%22%20stroke%3D%22%2327b8c8%22%20stroke-width%3D%223%22%20stroke-linecap%3D%22round%22%20fill%3D%22none%22%2F%3E%3Crect%20x%3D%2210%22%20y%3D%2211%22%20width%3D%2225%22%20height%3D%2223%22%20rx%3D%226%22%20fill%3D%22%2359f7d6%22%2F%3E%3Cpath%20d%3D%22M19%2016v13l11-6.5z%22%20fill%3D%22%23080f20%22%2F%3E%3C%2Fsvg%3E">\n' +
    '<title>Ghayl Frames · غيل فريمز</title>\n<style>\n' + read('editor.css') + '\n</style></head>\n<body>\n';
  return {
    'index.html': read('tour.html').replace('<!--FRAMES_ENGINE-->', () => engine),
    'Ghayl-Frames.html': head + read('editor.html') + '\n' + engine + '\n' + script('portable') + '\n' + script('drafts') + '\n' + script('export') + '\n' + script('studio') + '\n' + script('editor') + '\n</body></html>\n'
  };
}

const path = name => fileURLToPath(new URL(name, import.meta.url));
const read = name => readFileSync(path(name), "utf8").replace(/\r\n/g, "\n");
for (const [name, html] of Object.entries({ ...makePages(read), ...handbook(read) })) {
  if (process.argv.includes("--check")) {
    if (read(name) !== html) throw Error("Rebuild " + name + " with node build.mjs");
  } else {
    mkdirSync(dirname(path(name)), { recursive:true });
    writeFileSync(path(name), html);
  }
}
