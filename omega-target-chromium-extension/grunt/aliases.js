module.exports = {
  default: ['esbuild', 'copy', 'po2crx'],
  test: ['mochaTest'],
  release: ['default', 'chromium-manifest', 'compress']
};
