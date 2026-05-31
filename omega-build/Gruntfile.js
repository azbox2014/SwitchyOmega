
module.exports = function(grunt) {
  var hubAll, hubConfig, module, submodules, _i, _len;
  submodules = ['omega-pac', 'omega-target', 'omega-web', 'omega-target-*'];
  hubConfig = {
    all: {
      options: {
        concurrent: Infinity
      },
      src: "../*/Gruntfile.*"
    }
  };
  for (_i = 0, _len = submodules.length; _i < _len; _i++) {
    module = submodules[_i];
    hubConfig[module] = {
      src: "../" + module + "/Gruntfile.*"
    };
  }
  hubAll = function(task) {
    var _j, _len1, _results;
    _results = [];
    for (_j = 0, _len1 = submodules.length; _j < _len1; _j++) {
      module = submodules[_j];
      _results.push("hub:" + module + ":" + task);
    }
    return _results;
  };
  grunt.initConfig({
    hub: hubConfig
  });
  grunt.loadNpmTasks('grunt-hub');
  grunt.registerTask('default', hubAll('default'));
  grunt.registerTask('test', hubAll('test'));
  return grunt.registerTask('watch', ['hub:all:watch']);
};
