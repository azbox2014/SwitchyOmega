module.exports = {
  Log: require('./src/log'),
  Storage: require('./src/storage'),
  BrowserStorage: require('./src/browser_storage'),
  Options: require('./src/options'),
  OptionsSync: require('./src/options_sync'),
  OmegaPac: require('omega-pac')
};

for (const [name, value] of Object.entries(require('./src/utils'))) {
  module.exports[name] = value;
}

for (const [name, value] of Object.entries(require('./src/errors'))) {
  module.exports[name] = value;
}
