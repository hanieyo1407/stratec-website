'use strict';

/**
 * STRATEC Consultants and Associates Limited — Node.js web server.
 *
 * Serves the original static website (HTML pages, assets/site.css,
 * assets/site.js, images, robots.txt, sitemap.xml) byte-for-byte unchanged,
 * and receives contact-form enquiries at POST /api/contact.
 *
 * Routing behaviour matches the previous static hosting setup:
 *   /                -> index.html
 *   /<page>.html     -> the page
 *   unknown paths    -> 404.html (with HTTP 404 status)
 *
 * Enquiry delivery:
 *   - When SMTP_* variables are configured (see .env.example), submissions are
 *     emailed to TO_EMAIL via nodemailer.
 *   - Otherwise (development mode), submissions are logged to the console and
 *     appended to submissions/submissions.jsonl.
 */

const fs = require('fs');
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const TO_EMAIL = process.env.TO_EMAIL || 'kumbukanin209@gmail.com';
const SUBMISSIONS_DIR = path.join(ROOT, 'submissions');

// --- Security headers -------------------------------------------------------
// CSP keeps everything the site already loads working: external scripts from
// this origin, inline style attributes, JSON-LD data blocks (non-executable)
// and Google Fonts (see the draft privacy notice).
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com'],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        formAction: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'self'"],
        // Omitted deliberately: it would force-upgrade http:// subresources to
        // https:// and break local development. Use HSTS at the host instead.
        upgradeInsecureRequests: null
      }
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' }
  })
);

// Most PaaS hosts (Render, Railway, Fly.io) terminate TLS in front of the app;
// trust the first proxy so rate limiting keys on real client IPs.
app.set('trust proxy', 1);

// --- Static site ------------------------------------------------------------
// Files that belong to the Node app itself, not the public site.
// These are never served, exactly as they would not exist on a static host.
const nonSiteFiles = new Set([
  'server.js',
  'package.json',
  'package-lock.json',
  'README.md'
]);

app.use((req, res, next) => {
  const segments = req.path.split('/').filter(Boolean);
  const privateDirs = new Set(['node_modules', 'submissions']);
  const blocked =
    segments.some((segment) => nonSiteFiles.has(segment)) ||
    segments.some((segment) => privateDirs.has(segment) || segment.startsWith('.'));
  if (blocked) {
    return res.status(404).sendFile(path.join(ROOT, '404.html'));
  }
  next();
});

// Serve the site exactly as it exists on disk. express.static handles
// index.html, correct MIME types, ETag/Last-Modified and range requests.
app.use(
  express.static(ROOT, {
    index: 'index.html',
    dotfiles: 'ignore',
    fallthrough: true
  })
);

// --- Contact endpoint -------------------------------------------------------
const SERVICE_OPTIONS = new Set([
  'Business and strategy consulting',
  'HR training and workshops',
  'Proposal and business plan writing',
  'Logistics consulting',
  'Other / not sure yet'
]);

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many enquiries from this address. Please try again later.' }
});

app.use('/api/', contactLimiter);
app.use(express.json({ limit: '16kb' }));

function cleanText(value, maxLength) {
  if (typeof value !== 'string') return '';
  // Strip control characters, trim, and enforce the same limits as the form.
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLength);
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value) && value.length <= 160;
}

function deliverBySmtp(enquiry) {
  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
  const subject = `Consultation enquiry: ${enquiry.service} — ${enquiry.name}`;
  const text = [
    `Name: ${enquiry.name}`,
    `Email: ${enquiry.email}`,
    `Organization: ${enquiry.organization || 'Not provided'}`,
    `Area of interest: ${enquiry.service}`,
    '',
    'Message:',
    enquiry.message,
    '',
    'Submitted via the STRATEC website contact form.'
  ].join('\n');
  return transporter.sendMail({
    from: process.env.SMTP_USER,
    to: TO_EMAIL,
    replyTo: enquiry.email,
    subject,
    text
  });
}

function deliverByLog(enquiry) {
  const record = JSON.stringify({ receivedAt: new Date().toISOString(), ...enquiry });
  fs.mkdirSync(SUBMISSIONS_DIR, { recursive: true });
  fs.appendFileSync(path.join(SUBMISSIONS_DIR, 'submissions.jsonl'), record + '\n');
  console.log(`[contact] enquiry received (dev mode, logged to submissions/submissions.jsonl):\n${record}`);
}

app.post('/api/contact', (req, res) => {
  const body = req.body || {};

  // Honeypot: the "company" field is hidden from humans, so any value means a
  // bot. Accept silently and discard, so bots do not learn they were caught.
  if (cleanText(body.company, 200)) {
    return res.status(200).json({ ok: true });
  }

  const enquiry = {
    name: cleanText(body.name, 100),
    email: cleanText(body.email, 160).toLowerCase(),
    organization: cleanText(body.organization, 160),
    service: cleanText(body.service, 80),
    message: cleanText(body.message, 1500),
    privacyAcknowledged: body.privacyAcknowledgement === true
  };

  const errors = [];
  if (!enquiry.name) errors.push('Please provide your name.');
  if (!isValidEmail(enquiry.email)) errors.push('Please provide a valid email address.');
  if (!SERVICE_OPTIONS.has(enquiry.service)) errors.push('Please select an area of interest.');
  if (!enquiry.message) errors.push('Please include a short message.');
  if (!enquiry.privacyAcknowledged) errors.push('Please acknowledge the Privacy Policy.');
  if (errors.length) {
    return res.status(400).json({ ok: false, error: errors.join(' ') });
  }

  try {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      deliverBySmtp(enquiry)
        .then(() => console.log(`[contact] enquiry emailed to ${TO_EMAIL} from ${enquiry.email}`))
        .catch((err) => console.error('[contact] SMTP delivery failed:', err.message));
    } else {
      deliverByLog(enquiry);
    }
    return res.status(200).json({
      ok: true,
      message: 'Thank you. Your enquiry has been sent — STRATEC will get back to you at the address you provided.'
    });
  } catch (err) {
    console.error('[contact] enquiry handling failed:', err.message);
    return res.status(500).json({
      ok: false,
      error: 'Your enquiry could not be sent right now. Please try again, or email kumbukanin209@gmail.com directly.'
    });
  }
});

// --- 404 --------------------------------------------------------------------
// Everything else falls through to the site's 404 page.
app.use((req, res) => {
  res.status(404).sendFile(path.join(ROOT, '404.html'));
});

app.listen(PORT, () => {
  const mode =
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
      ? `SMTP delivery to ${TO_EMAIL}`
      : 'development mode (enquiries logged to submissions/submissions.jsonl)';
  console.log(`STRATEC website running at http://localhost:${PORT}`);
  console.log(`Contact endpoint: POST /api/contact — ${mode}`);
  console.log('Press Ctrl+C to stop.');
});
