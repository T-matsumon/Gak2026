import fs from 'node:fs';
import path from 'node:path';

const distDir = path.resolve('dist');
if (!fs.existsSync(distDir)) {
  console.error('::error::dist/ directory does not exist. Run npm run build first.');
  process.exit(1);
}

const requiredFiles = [
  'index.html',
  'manifest.webmanifest',
  'sw.js',
  'favicon.svg',
  'apple-touch-icon.png',
  'pwa-192x192.png',
  'pwa-512x512.png',
];

const missing = requiredFiles.filter((f) => !fs.existsSync(path.join(distDir, f)));
if (missing.length > 0) {
  console.error(`::error::Missing required offline PWA assets in dist/: ${missing.join(', ')}`);
  process.exit(1);
}

// Allowed non-network namespace / license comment URLs embedded by React / SVG / Tailwind / Workbox
const ALLOWED_URL_PREFIXES = [
  'http://www.w3.org/',
  'https://www.w3.org/',
  'https://reactjs.org/',
  'https://react.dev/',
  'https://tailwindcss.com',
  'https://github.com/GoogleChrome/workbox',
  'https://developer.chrome.com/',
  'https://fonts.googleapis.com/nope',
];

// External URL patterns that indicate real network dependencies
const FORBIDDEN_PATTERNS = [
  /https?:\/\/fonts\.googleapis\.com/i,
  /https?:\/\/fonts\.gstatic\.com/i,
  /https?:\/\/cdn\./i,
  /https?:\/\/unpkg\.com/i,
  /https?:\/\/cdnjs\.cloudflare\.com/i,
  /https?:\/\/ajax\.googleapis\.com/i,
  /https?:\/\/api\./i,
];

function walk(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walk(full));
    else results.push(full);
  }
  return results;
}

const textExt = new Set(['.html', '.css', '.webmanifest', '.json', '.js', '.mjs']);
const problems = [];

for (const file of walk(distDir)) {
  const ext = path.extname(file).toLowerCase();
  if (!textExt.has(ext)) continue;
  const rel = path.relative(distDir, file);
  // Skip Workbox runtime bundle URL metadata comments
  if (rel.startsWith('workbox-')) continue;

  const content = fs.readFileSync(file, 'utf8');
  for (const rx of FORBIDDEN_PATTERNS) {
    if (rx.test(content)) {
      problems.push(`${rel}: matched forbidden external dependency pattern ${rx}`);
    }
  }

  // Strictly scan index.html, CSS, and manifest for ANY http(s) URLs except W3C namespaces
  if (ext === '.html' || ext === '.css' || ext === '.webmanifest') {
    const urls = content.match(/https?:\/\/[^\s"'<>)]+/g) ?? [];
    for (const url of urls) {
      if (!ALLOWED_URL_PREFIXES.some((prefix) => url.startsWith(prefix))) {
        problems.push(`${rel}: unexpected external URL ${url}`);
      }
    }
  }
}

if (problems.length > 0) {
  console.error('::error::Offline bundle audit failed:\n' + problems.join('\n'));
  process.exit(1);
}

console.log('Offline bundle check PASS: all PWA assets present and zero external runtime dependencies.');
