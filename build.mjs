/* Makes docs/, the folder GitHub Pages serves: the game as it is, plus the app/ layer that installs it and runs it offline.
   Run `node build.mjs` after any change, or `node build.mjs 1.1.0` to give it a new version number. */
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(dirname(fileURLToPath(import.meta.url)));
const OUT = 'docs',
  read = f => readFileSync(f, 'utf8');
if (process.argv[2]) {
  if (!/^\d+\.\d+\.\d+$/.test(process.argv[2])) throw new Error('a version looks like 1.2.3');
  writeFileSync('app/version.txt', process.argv[2] + '\n');
}
const version = read('app/version.txt').trim();

function swap(text, from, to) {
  if (text.split(from).length !== 2) throw new Error('expected exactly one: ' + from);
  return text.replace(from, () => to);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
for (const d of ['css', 'js', 'app']) cpSync(d, join(OUT, d), { recursive: true });
cpSync('app/manifest.webmanifest', join(OUT, 'manifest.webmanifest')); // beside the page: its addresses are read from where it is
for (const f of ['sw.js', 'version.txt', 'manifest.webmanifest']) rmSync(join(OUT, 'app', f));

/* The page: no outside font, no claude.ai tags, and the app's own head and script. */
let page = read('index.html')
  .split('\n')
  .filter(l => !/fonts\.(googleapis|gstatic)\.com|name="claude:/.test(l))
  .join('\n');
page = page.replace(/<title>.*<\/title>/, '<title>Pocket Bowl</title>');
page = swap(
  page,
  '<link rel="stylesheet" href="css/style.css">',
  `<meta name="description" content="11 on 11 retro football. Plays offline.">
<meta name="theme-color" content="#0b0f16">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="Pocket Bowl">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" type="image/png" href="app/icons/icon-192.png">
<link rel="apple-touch-icon" href="app/icons/icon-180.png">
<link rel="preload" href="app/fonts/press-start-2p.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="css/style.css">
<link rel="stylesheet" href="app/app.css">`
);
page = swap(
  page,
  '<script type="module" src="js/main.js"></script>',
  '<script type="module" src="js/main.js"></script>\n<script type="module" src="app/app.js"></script>'
);
writeFileSync(join(OUT, 'index.html'), page);
writeFileSync(join(OUT, 'app/app.js'), swap(read('app/app.js'), '__VERSION__', version));

/* The offline worker, last: it lists everything else. */
const walk = d => readdirSync(d).flatMap(f => (statSync(join(d, f)).isDirectory() ? walk(join(d, f)) : [join(d, f)]));
const files = Object.fromEntries(
  walk(OUT)
    .sort()
    .map(f => [
      relative(OUT, f).replaceAll('\\', '/'),
      'sha256-' + createHash('sha256').update(readFileSync(f)).digest('base64')
    ])
);
const worker = read('app/sw.js'),
  list = JSON.stringify(files, null, 2),
  build =
    version +
    '-' +
    createHash('sha256')
      .update(list + worker)
      .digest('hex')
      .slice(0, 10);
writeFileSync(join(OUT, 'sw.js'), swap(worker, '__FILES__', list).replaceAll('__BUILD__', build));
writeFileSync(join(OUT, '.nojekyll'), ''); // GitHub Pages: serve the files exactly as they are

const outside = walk(OUT).filter(
  f => /\.(js|css|html)$/.test(f) && /(?:src|href|url)\s*[=(]\s*["']?https?:/i.test(read(f))
);
if (outside.length) throw new Error('loads something from another site: ' + outside.join(', '));
console.log(`docs/ is version ${version}, build ${build}, ${Object.keys(files).length} files`);
