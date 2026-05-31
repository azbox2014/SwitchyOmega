module.exports = function(grunt) {
  require('load-grunt-config')(grunt);
  registerEsbuildTask(grunt);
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
