// 홈페이지 주소를 한 번에 바꾼다. 실행: node scripts/set-address.js https://새주소
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const next = new URL(process.argv[2]).origin;
const now = new URL(fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/rel="canonical" href="([^"]+)"/)[1]).origin;

for (const name of ['index.html', 'robots.txt', 'sitemap.xml']) {
    const file = path.join(root, name);
    const text = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, text.replaceAll(now, next));
    console.log(`${name}: ${text.split(now).length - 1}곳`);
}
