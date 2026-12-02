// Stages the static website into dist/ for static hosts (Cloudflare Pages,
// Netlify). Plain HTML/CSS/JS + assets — no build-time transformation.

const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const topFiles = [
  'index.html',
  'about.html',
  'services.html',
  'team.html',
  'contact.html',
  'privacy-policy.html',
  'terms-and-conditions.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  '_headers'
];

for (const file of topFiles) {
  const source = path.join(root, file);
  if (fs.existsSync(source)) fs.copyFileSync(source, path.join(dist, file));
}

fs.cpSync(path.join(root, 'assets'), path.join(dist, 'assets'), { recursive: true });

console.log('Static site staged in dist/.');
