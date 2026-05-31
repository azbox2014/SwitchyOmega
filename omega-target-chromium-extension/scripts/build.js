const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

const hasOwn = Object.prototype.hasOwnProperty;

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

function writeCrxMessages(src, dest) {
  const json = require('po2json').parseFileSync(src);
  const result = {};
  for (const key in json) {
    if (!hasOwn.call(json, key) || !key) continue;
    let message = json[key][1];
    const refs = [];
    let matchCount = 0;
    message = message.replace(/\$(\d+:)?(\w+)\$/g, (_, order, ref) => {
      matchCount++;
      refs[order ? parseInt(order, 10) : matchCount] = ref;
      return `$${ref}$`;
    });
    let placeholders;
    if (matchCount) {
      placeholders = {};
      for (let i = 0; i < refs.length; i++) {
        const placeholder = refs[i] || `_unused_${i}`;
        placeholders[placeholder] = {content: `$${i}`};
      }
    }
    if (message === ' ') message = '';
    result[key] = {message, placeholders};
  }
  ensureDir(path.dirname(dest));
  fs.writeFileSync(dest, JSON.stringify(result));
}

function convertLocales() {
  const locales = {
    en: '../omega-locales/en_US/LC_MESSAGES/omega-web.po',
    zh: '../omega-locales/zh_CN/LC_MESSAGES/omega-web.po',
    cs: '../omega-locales/cs/LC_MESSAGES/omega-web.po',
    fa: '../omega-locales/fa/LC_MESSAGES/omega-web.po',
    zh_CN: '../omega-locales/zh_CN/LC_MESSAGES/omega-web.po',
    zh_TW: '../omega-locales/zh_TW/LC_MESSAGES/omega-web.po'
  };
  for (const [locale, src] of Object.entries(locales)) {
    writeCrxMessages(src, `build/_locales/${locale}/messages.json`);
  }
}

function buildBundles() {
  const common = {
    bundle: true,
    platform: 'browser',
    mainFields: ['browser', 'module', 'main'],
    target: ['es2015'],
    minify: process.env.BUILD === 'release',
    sourcemap: process.env.BUILD !== 'release'
  };

  esbuild.buildSync({
    ...common,
    entryPoints: ['index.js'],
    outfile: 'omega_target_chromium_extension.min.js',
    format: 'iife',
    globalName: 'OmegaTargetChromium'
  });

  ensureDir('build/js');
  esbuild.buildSync({
    ...common,
    entryPoints: ['src/js/omega_webext_proxy_script.js'],
    outfile: 'build/js/omega_webext_proxy_script.min.js',
    plugins: [{
      name: 'omega-pac-browser-alias',
      setup(build) {
        build.onResolve({filter: /^omega-pac$/}, () => ({path: require.resolve('omega-pac/omega_pac.min.js')}));
      }
    }]
  });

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
}

buildBundles();
copyDir('../omega-web/build', 'build');
copyFile('node_modules/omega-target/omega_target.min.js', 'build/js/omega_target.min.js');
copyFile('omega_target_chromium_extension.min.js', 'build/js/omega_target_chromium_extension.min.js');
copyFile('src/js/omega_target_popup.js', 'build/js/omega_target_popup.js');
copyDir('overlay', 'build');
copyFile('../COPYING', 'build/COPYING');
copyFile('../AUTHORS', 'build/AUTHORS');
convertLocales();
