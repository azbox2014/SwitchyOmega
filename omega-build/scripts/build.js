const {spawnSync} = require('child_process');
const path = require('path');

const packages = ['omega-pac', 'omega-target', 'omega-web', 'omega-target-chromium-extension'];
for (const pkg of packages) {
  const cwd = path.resolve(__dirname, '..', '..', pkg);
  const result = spawnSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], {
    cwd,
    stdio: 'inherit'
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status);
}
