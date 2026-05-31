module.exports = function(grunt) {
  require('load-grunt-config')(grunt);
  registerEsbuildTask(grunt);
  require('./grunt-po2crx')(grunt);
  return grunt.registerTask('chromium-manifest', function() {
    var manifest;
    manifest = grunt.file.readJSON('overlay/manifest.json');
    manifest.permissions = manifest.permissions.filter(function(p) {
      return p !== 'downloads';
    });
    return grunt.file.write('tmp/manifest.json', JSON.stringify(manifest));
  });
};

function registerEsbuildTask(grunt) {
  grunt.registerTask('esbuild', function() {
    const result = require('child_process').spawnSync(
      process.execPath,
      ['scripts/build.js'],
      {stdio: 'inherit'}
    );
    if (result.error) throw result.error;
    if (result.status !== 0) return false;
  });
}
