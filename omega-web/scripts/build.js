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

fs.mkdirSync('build/js', {recursive: true});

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

const omegaEntries = walk('src/omega');
if (omegaEntries.length > 0) {
  const omegaSource = omegaEntries.map((entry) => fs.readFileSync(entry, 'utf8')).join('\n');
  const transformed = esbuild.transformSync(omegaSource, {
    loader: 'js',
    target: ['es2015'],
    sourcemap: false
  });
  fs.writeFileSync('build/js/omega.js', transformed.code);
}
