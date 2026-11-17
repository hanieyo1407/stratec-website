'use strict';

/**
 * STRATEC Consultants and Associates Limited — Node.js web server.
 *
 * Serves the original static website (HTML pages, assets/site.css,
 * assets/site.js, images, robots.txt, sitemap.xml) byte-for-byte unchanged.
 *
 * Behaviour matches the previous static hosting setup:
 *   /                -> index.html
 *   /<page>.html     -> the page
 *   unknown paths    -> 404.html (with HTTP 404 status)
 */

const path = require('path');
const express = require('express');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

// Files that belong to the Node app itself, not the public site.
// These are never served, exactly as they would not exist on a static host.
const nonSiteFiles = new Set([
  'server.js',
  'package.json',
  'package-lock.json',
  'README.md'
]);

app.disable('x-powered-by');

// Block access to application files and internals (checked per path segment,
// without decoding, so malformed URIs cannot bypass the check).
app.use((req, res, next) => {
  const segments = req.path.split('/').filter(Boolean);
  const blocked =
    segments.some((segment) => nonSiteFiles.has(segment)) ||
    segments.some((segment) => segment === 'node_modules' || segment.startsWith('.'));
  if (blocked) {
    return res.status(404).sendFile(path.join(ROOT, '404.html'));
  }
  next();
});

// Serve the site exactly as it exists on disk.
// express.static handles index.html, correct MIME types (.html, .css, .js,
// .webp, .png, .xml, .txt), ETag/Last-Modified and range requests.
app.use(
  express.static(ROOT, {
    index: 'index.html',
    dotfiles: 'ignore',
    fallthrough: true
  })
);

// Everything else falls through to the site's 404 page.
app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT, '404.html'));
});

app.listen(PORT, () => {
  console.log(`STRATEC website running at http://localhost:${PORT}`);
  console.log('Press Ctrl+C to stop.');
});
