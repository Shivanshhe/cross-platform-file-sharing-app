// Copies the shared hub + web app into this folder before packaging.
const fs = require('fs'), path = require('path');
const cp = (a, b) => fs.cpSync(path.join(__dirname, a), path.join(__dirname, b), { recursive: true });
fs.rmSync(path.join(__dirname, 'hub'), { recursive: true, force: true });
fs.rmSync(path.join(__dirname, 'web'), { recursive: true, force: true });
fs.mkdirSync(path.join(__dirname, 'hub'));
fs.copyFileSync(path.join(__dirname, '..', 'server', 'hub.js'), path.join(__dirname, 'hub', 'hub.js'));
cp('../web', 'web');
console.log('synced hub + web');
