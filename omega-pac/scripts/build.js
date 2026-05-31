const esbuild = require('esbuild');

esbuild.buildSync({
  entryPoints: ['index.js'],
  outfile: 'omega_pac.min.js',
  bundle: true,
  platform: 'browser',
  format: 'iife',
  globalName: 'OmegaPac',
  mainFields: ['browser', 'module', 'main'],
  target: ['es2015'],
  minify: process.env.BUILD === 'release',
  sourcemap: process.env.BUILD !== 'release'
});
