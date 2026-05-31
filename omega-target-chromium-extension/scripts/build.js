const esbuild = require('esbuild');
const fs = require('fs');
const path = require('path');

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.isFile() && fullPath.endsWith('.js') ? [fullPath] : [];
  }).sort();
}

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

fs.mkdirSync('build/js', {recursive: true});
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

for (const entry of walk('src/js')) {
  const relative = path.relative('src/js', entry);
  const outfile = path.join('build/js', relative);
  fs.mkdirSync(path.dirname(outfile), {recursive: true});
  esbuild.buildSync({
    entryPoints: [entry],
    outfile,
    bundle: false,
    platform: 'browser',
    target: ['es2015'],
    sourcemap: false
  });
}
