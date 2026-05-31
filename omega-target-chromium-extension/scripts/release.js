const archiver = require('archiver');
const fs = require('fs');
const path = require('path');

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  return entries.flatMap((entry) => {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(fullPath);
    return entry.isFile() ? [fullPath] : [];
  }).sort();
}

fs.mkdirSync('tmp', {recursive: true});
const manifest = JSON.parse(fs.readFileSync('overlay/manifest.json', 'utf8'));
manifest.permissions = manifest.permissions.filter((permission) => permission !== 'downloads');
fs.writeFileSync('tmp/manifest.json', JSON.stringify(manifest));

const output = fs.createWriteStream('release.zip');
const archive = archiver('zip');
archive.pipe(output);
for (const file of walk('build')) {
  const name = path.relative('build', file);
  if (name === 'manifest.json') continue;
  archive.file(file, {name});
}
archive.file('tmp/manifest.json', {name: 'manifest.json'});
archive.finalize();
