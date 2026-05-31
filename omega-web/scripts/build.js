const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.isFile() ? [fullPath] : [];
  }).sort();
}

function ensureDir(dir) {
  fs.mkdirSync(dir, {recursive: true});
}

function copyFile(src, dest) {
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDir(src, dest) {
  for (const file of walk(src)) {
    copyFile(file, path.join(dest, path.relative(src, file)));
  }
}

function compileJade() {
  const jade = require('jade');
  for (const file of walk('src').filter((entry) => entry.endsWith('.jade'))) {
    const relative = path.relative('src', file).replace(/\.jade$/, '.html');
    const out = relative.startsWith(`partials${path.sep}`)
      ? path.join('build', relative)
      : path.join('build', relative);
    ensureDir(path.dirname(out));
    fs.writeFileSync(out, jade.renderFile(file, {pretty: true, filename: file}));
  }
}

function renderLess(less, src) {
  return new Promise((resolve, reject) => {
    less.render(fs.readFileSync(src, 'utf8'), {filename: path.resolve(src)}, (error, css) => {
      if (error) reject(error);
      else resolve(css);
    });
  });
}

async function compileLess() {
  const less = require('less');
  const autoprefixer = require('autoprefixer-core');
  const entries = {
    'src/less/options.less': 'build/css/options.css',
    'src/less/popup.less': 'build/css/popup.css'
  };
  for (const [src, dest] of Object.entries(entries)) {
    let css = await renderLess(less, src);
    css = autoprefixer.process(css).css;
    ensureDir(path.dirname(dest));
    fs.writeFileSync(dest, css);
  }
}

function copyBowerPattern(componentDir, pattern, destDir) {
  const normalized = pattern.split('/');
  const starIndex = normalized.findIndex((part) => part.includes('*'));
  if (starIndex === -1) {
    const src = path.join(componentDir, pattern);
    if (fs.existsSync(src)) copyFile(src, path.join(destDir, path.basename(src)));
    return;
  }
  const base = path.join(componentDir, ...normalized.slice(0, starIndex));
  const suffix = normalized.slice(starIndex + 1);
  const regexp = new RegExp('^' + normalized[starIndex].replace(/\./g, '\\.').replace(/\*/g, '.*') + '$');
  if (!fs.existsSync(base)) return;
  for (const entry of fs.readdirSync(base, {withFileTypes: true})) {
    if (!entry.isFile() || !regexp.test(entry.name)) continue;
    if (suffix.length) continue;
    copyFile(path.join(base, entry.name), path.join(destDir, entry.name));
  }
}

function installBowerAssets() {
  const config = JSON.parse(fs.readFileSync('bower.json', 'utf8'));
  if (!fs.existsSync('bower_components')) {
    const bower = process.platform === 'win32' ? 'bower.cmd' : 'bower';
    const result = spawnSync(bower, ['install', '--config.interactive=false'], {stdio: 'inherit'});
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status);
  }
  const overrides = config.exportsOverride || {};
  for (const [component, sections] of Object.entries(overrides)) {
    const componentDir = path.join('bower_components', component);
    if (!fs.existsSync(componentDir)) continue;
    for (const [section, patterns] of Object.entries(sections)) {
      const destDir = path.join('build/lib', component, section);
      for (const pattern of Array.isArray(patterns) ? patterns : [patterns]) {
        copyBowerPattern(componentDir, pattern, destDir);
      }
    }
  }
}

function buildScripts() {
  ensureDir('build/js');
  for (const entry of walk('src/js').filter((file) => file.endsWith('.js'))) {
    const relative = path.relative('src/js', entry);
    const outfile = path.join('build/js', relative);
    ensureDir(path.dirname(outfile));
    esbuild.buildSync({
      entryPoints: [entry],
      outfile,
      bundle: false,
      platform: 'browser',
      target: ['es2015'],
      sourcemap: false
    });
  }

  const omegaEntries = walk('src/omega').filter((file) => file.endsWith('.js'));
  if (omegaEntries.length > 0) {
    const omegaSource = omegaEntries.map((entry) => fs.readFileSync(entry, 'utf8')).join('\n');
    const transformed = esbuild.transformSync(omegaSource, {
      loader: 'js',
      target: ['es2015'],
      sourcemap: false
    });
    fs.writeFileSync('build/js/omega.js', transformed.code);
  }
}

async function main() {
  copyFile('node_modules/omega-pac/omega_pac.min.js', 'build/js/omega_pac.min.js');
  copyDir('lib', 'build/lib');
  copyDir('img', 'build/img');
  copyDir('src/popup', 'build/popup');
  compileJade();
  await compileLess();
  buildScripts();
  installBowerAssets();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
