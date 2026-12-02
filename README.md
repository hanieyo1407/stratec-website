# STRATEC Consultants and Associates Limited — Website Prototype

A responsive, multi-page website prototype using the supplied STRATEC emblem and founder portrait, and the company's supplied profile as the source for corporate messaging. The pages are plain static HTML, CSS and JavaScript, served by a small Node.js (Express) server (`server.js`). The design, markup and interactions are unchanged from the original static prototype.

## Pages

- `index.html` — Homepage
- `about.html` — Company overview, mission, vision and values
- `services.html` — Four consulting service areas and interactive FAQs
- `team.html` — Team directory with category filters, search and profile dialogs
- `contact.html` — Contact details, service preselection and email-preparation form
- `privacy-policy.html` — Draft website privacy notice
- `terms-and-conditions.html` — Draft website terms
- `404.html` — Not-found page

## Run locally

The site runs as a Node.js application (Express 5) from this folder:

```bash
npm install
npm start
```

Then visit `http://localhost:3000`. Set a custom port with `PORT=8000 npm start`.

Because the pages are plain static HTML, you can still open `index.html` directly in a modern browser, or serve the folder with any static file server (e.g. `python3 -m http.server 8000` on port 8000).

## Interactive features

- Responsive shared navigation and mobile menu on all pages
- Current-page navigation state, skip-to-content link and footer year
- Scroll reveal effects with reduced-motion CSS support
- Mobile navigation closes on Escape
- Service enquiry links that preselect the relevant service on the contact page
- Expandable FAQ accordions (including scoping and pricing questions)
- Team filters and live search
- Team profile detail dialogs
- Contact form validation, message character count, honeypot spam check and server-side submission to `POST /api/contact`
- Back-to-top control on all pages

## Search and social metadata

- `robots.txt` and `sitemap.xml` at the site root
- Open Graph image at `assets/og-image.png` (1200x630 social-share card)
- Canonical URLs and JSON-LD `ProfessionalService` structured data on every page
- Page-specific Open Graph titles and descriptions

## Contact form behaviour

The contact form submits to the site's own endpoint, `POST /api/contact`, provided by `server.js`. The endpoint validates every field server-side (same limits as the form), re-checks the honeypot, rate-limits submissions to 5 per 15 minutes per address, and delivers enquiries to `TO_EMAIL`.

Delivery depends on configuration in `.env` (see `.env.example`):

- **Production:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and enquiries are emailed via nodemailer (for Gmail, use an App Password).
- **Development:** leave the SMTP variables unset and enquiries are validated, then logged to the console and appended to `submissions/submissions.jsonl`. Nothing is emailed.

If the page is opened as plain static files with no server running, the form falls back to the previous behaviour and prepares a `mailto:` draft in the visitor's email application instead.

The draft Privacy Policy on the site has been updated to describe this transmission. It remains a draft for company and legal review before publication.

## Legal pages — important

The Privacy Policy and Terms & Conditions are **drafts for company and legal review**, not approved legal advice or a confirmation of STRATEC's actual internal practices. Before publishing, STRATEC should confirm:

1. The privacy contact person/mailbox and company data-handling practices.
2. The hosting provider, server logs, email provider and any third-party services.
3. Retention periods, security practices and any applicable data-subject processes.
4. Governing law, dispute process, liability language and intellectual-property terms.
5. Whether the site will add analytics, cookies, embedded media, a CRM or server-side forms.

The current site intentionally does not include analytics, ad pixels, account registration or online payments. Enquiries submitted through the contact form are forwarded to the company's email inbox; in development mode they are logged locally instead. Google Fonts are loaded from Google's font service; this is disclosed in the draft privacy notice.

## Items to confirm before public launch

- Confirm the final public-facing team biographies and any remaining portraits.
- Supply approved portraits and biographies for Joshua Chaula, Blessings Ghambi and Yohane H. Maluwa. Aisha Chikafa’s portrait has been added.
- Confirm the public-facing email address and telephone numbers.
- Provide an approved corrected wordmark: the supplied logo says `STRATECH`, while the official website name confirmed by the company is `STRATEC Consultants and Associates Limited`. The site uses only the supplied blue-and-gold emblem symbol.
- Approve all corporate wording and legal pages.
- A production contact endpoint is now implemented (`POST /api/contact`); configure SMTP delivery via `.env` and confirm the endpoint, rate limits and privacy wording with legal review.
- Test on the final hosting platform, domain and supported browsers.

## Assets

- `assets/stratec-emblem.png` — supplied blue-and-gold emblem, with the conflicting wordmark excluded.
- `assets/kumbukani-nyirenda.webp` — founder portrait extracted from the supplied company profile.
- `assets/aisha-chikafa.webp` — Aisha Chikafa portrait supplied for the team directory.
- `assets/og-image.png` — generated 1200x630 social-share image.
- `assets/site.css` and `assets/site.js` — shared visual and interaction systems.

## Deployment

**Local (Node)**
```bash
npm install
npm start
```
Then visit `http://localhost:3000`.

**Static hosts (Cloudflare Pages, Netlify) via the prebuilt artifact**
```bash
npm run build    # stages the static site into dist/
```
- **Cloudflare Pages**: connect the repository, set the build command to `npm run build` and the output directory to `dist`. Security headers (CSP, HSTS, nosniff, frame protection, Permissions-Policy) are configured in `_headers` and staged into `dist/` by the build. A custom domain is attached via a `CNAME` file once the real domain is confirmed.
- **Netlify**: set the build command to `npm run build` and the publish directory to `dist`; headers are configured in `netlify.toml` (`[[headers]]` for `/*`).

**Render (Node web service)**
Use the committed `render.yaml` blueprint: runtime Node, build `npm ci`, start `npm start`, health check on `/`, environment variable `TO_EMAIL` set to the enquiry inbox.

**Any static web host**
Upload the contents of `dist/` (or the repository root, omitting `server.js`, `package.json`, `node_modules` and `README.md` / `_headers` / `netlify.toml` / `render.yaml` / `scripts/` when appropriate). Configure the host to use `index.html` as the default document and `404.html` as the not-found page.

In all cases the design and behaviour are identical.
