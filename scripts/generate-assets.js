const fs = require('fs');
const path = require('path');

/** Minimal valid 1x1 PNG (blue) for Expo placeholders */
const PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

const assetsDir = path.join(__dirname, '..', 'assets');
if (!fs.existsSync(assetsDir)) fs.mkdirSync(assetsDir);

const buf = Buffer.from(PNG_BASE64, 'base64');
for (const name of ['icon.png', 'splash-icon.png', 'adaptive-icon.png']) {
  fs.writeFileSync(path.join(assetsDir, name), buf);
}
console.log('Assets generated in assets/');
