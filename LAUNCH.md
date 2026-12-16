# Callback intake launch checklist

The website now persists minimal callback requests, not case intake or documents. No email/SMS is sent. Staff must actively retrieve requests and follow up manually.

## Required deployment
- Node >=22.13 (verified locally with Node 24), `npm ci`, `npm run build`, then `npm start`.
- One long-running server instance with a **private persistent volume**, not static-only or ephemeral/serverless hosting. Set `INTAKE_DB_PATH` to an absolute path outside the repository, public directory, and dist (for example `/var/lib/aftercourt/intake.sqlite`). Restrict directory to the service user (0700). SQLite file is 0600. Do not publish, commit, or expose this volume. Use encrypted storage/backups and restrict staff/server access. SQLite is not itself encrypted.
- Set `INTAKE_STAFF_TOKEN` to a unique cryptographically random secret of at least 32 characters, injected server-side by your deployment secret manager. Never prefix with VITE_, put it in a URL, or share it in chat. Rotate if disclosed. Missing configuration/storage fails closed with 503.
- Set `PUBLIC_ORIGIN` to the exact HTTPS website origin, no trailing slash; configure TLS and reverse proxy to the Node service. API is same-origin only. Do not cache API responses, log bodies, authorization headers, or personal data in infrastructure tracing.
- Configure edge abuse protection before public launch. Built-in limits are five attempts per 15 minutes per socket address, 2 KB request bodies, validation, origin restriction and honeypot. Forwarded IP headers are deliberately ignored. A reverse proxy shares the limit across all visitors; configure a trusted edge limiter before changing that policy. In-memory limits reset on process restart and are not sufficient for a large/distributed deployment.

## Private staff receipt and operational ownership
In a private authorized terminal, inject `PUBLIC_ORIGIN` and `INTAKE_STAFF_TOKEN` from your secret manager, then run `node scripts/receipts.js`. This reads the latest 100 requests with timestamps and consent evidence. Never run it in public build logs, recordings, shared chat, or screenshot receipts. This simple MVP uses one shared staff bearer secret, not per-user accounts. Restrict staff membership, monitor the private queue daily, and establish a response-time owner before directing clients here. Add pagination/account-based access before exceeding this small pilot scope.

Owner must confirm service jurisdiction/eligibility, contact/privacy identity, response expectations, a retention/deletion policy, consent/privacy language and marketing claims before launch. Implement that retention schedule operationally on the private database and backups. Requests do not create an engagement or preserve deadlines. No production configuration was made by this task.

## Local verification
`npm test` covers valid persistence, reopening storage, invalid consent/phone, honeypot, body limit, origin, rate limit, unauthorized retrieval and unavailable configuration. Browser QA uses synthetic names and reserved fictional phone numbers only. Sandbox proof is not production delivery proof. The configured sandbox test receipt is disposable, not a launch database.
