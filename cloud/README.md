# Hosted portfolio

The public target runs on Cloudflare Workers Free with one D1 database. The Node filesystem service is an alternative for local testing and dedicated hosts only. Never transfer its inbox or key to the public source tree. No remote resources are created by the build or the tests.

## Release gate

- Check the intended Cloudflare account uses Workers Free. Avoid subscriptions, paid add-ons or custom domains. Free quotas are shared across the account. Reaching a quota can interrupt service. Review [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/).
- Run the project build, tests and dependency audit first. Use a current Wrangler 4 CLI from a trusted local installation. Check the target account, ensure the worker name is unused or already belongs to this project, and select a workers.dev subdomain.
- Create a dedicated D1 database named erich-portfolio-inbox with EU jurisdiction where supported. Copy wrangler.jsonc to ignored wrangler.production.json and replace the zero database ID with its assigned ID. Keep deployment credentials out of Git and logs. Apply cloud/schema.sql to that database before serving traffic.
- Provision INBOX_KEY as a Worker secret using a secure deployment path. It must contain exactly 32 independent random bytes encoded in base64. Keep a recoverable encrypted backup separately. Never replace a live key without first migrating existing ciphertext.
- Deploy the bundled site and Worker using the production configuration together with its secret. The example config is intentionally unbound. Verify HTTPS, CSP, HSTS, /healthz, the form, authorized D1 access, cron execution, backup availability and a synthetic recovery test. Never test a restore by overwriting the live database.
- Set the public repository variable PUBLIC_ORIGIN to the verified HTTPS origin, without a trailing slash. The scheduled public health workflow checks availability and certificate lifetime twice per 12 hours. Configure GitHub notifications, secret scanning, push protection and repository access separately. No scheduled production checks run from local source.
- Review privacy disclosures, transfers, logging and processor terms against the actual deployment before accepting real inquiries.

## Messages and recovery

The Worker uses parameterized SQL with a per-minute rate budget, a rolling daily limit of 100 stored inquiries, and authenticated encryption. Submitted names, addresses and messages are encrypted. D1 stores timestamp, record ID and ciphertext. The site does not provide an inbox read endpoint. No automatic mail is sent.

Use an authenticated D1 read in a private terminal to obtain id, created and envelope as JSON. The local cloud/open.mjs module exports decrypt(secret,row) for authorized offline decryption. Keep outputs private. The recovery key is never part of the archive. Email is separate. The hourly job removes old requests and expires messages after 90 days. Check [D1 Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/) for recovery windows. Provider recovery is not a separate off-site backup. Keep periodic access-controlled encrypted exports with the disclosed retention period.

The bundled deployment differs from the private Node server. Caddy, Linux service files and local snapshot commands apply only to the Node variant.
