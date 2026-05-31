module.exports = {
  grunt: {
    options: {reload: true},
    files: 'grunt/*',
    tasks: ['default']
  },
  src: {
    files: ['index.js', 'src/**/*.js', 'test/**/*.js'],
    tasks: ['default']
  }
};
