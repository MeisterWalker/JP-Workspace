# Connect the live tool counters

The website now includes a shared live usage counter. It requires a persistent Upstash Redis database. Uploading the frontend alone does not create shared storage.

## 1. Upload the complete update to GitHub

Extract `JP-Workspace-GitHub-Vercel.zip` and upload its contents to the existing repository. Keep the `api` folder and its file together:

| File | Action |
| --- | --- |
| `index.html` | Replace |
| `app.js` | Replace |
| `style.css` | Replace |
| `vercel.json` | Replace; allows the frontend to reach its own API |
| `favicon.svg` | Keep the included version |
| `api/usage.mjs` | Add this file inside the `api` folder |
| `README.md` and `COUNTER-SETUP.md` | Include the updated instructions |
| `.gitignore` | Keep the included version |

Commit the update. Leave Framework Preset as Other, Root Directory as the repository root, Build Command empty, Install Command empty, and Output Directory `.`. Vercel deploys `api/usage.mjs` as a server-side function at `/api/usage`. It uses native Node.js APIs and requires no npm packages.

## 2. Create or connect Upstash Redis

Option A: Open https://console.upstash.com, sign in, create a Redis database for JP Workspace, and open its connection details. Copy its REST HTTPS URL and REST token. Use the write-capable REST token, not the read-only token.

Option B: In Vercel, use Marketplace/Storage to add Upstash Redis and connect it to this project. Check which variable names the integration provides. The endpoint supports both `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` and `KV_REST_API_URL` / `KV_REST_API_TOKEN`.

Use a database that will remain available for your production site. Keep the same database when deploying future website updates so cumulative totals are retained. Provider usage limits and charges depend on your chosen plan.

## 3. Set the connection in Vercel

Open the existing Vercel project, then **Settings > Environment Variables**. Add:

| Variable name | Value |
| --- | --- |
| `UPSTASH_REDIS_REST_URL` | The REST HTTPS URL from Upstash |
| `UPSTASH_REDIS_REST_TOKEN` | The REST write token from Upstash |

Select **Production**. Select Preview too if you want to test preview deployments; preview totals are stored separately from production totals.

These values belong in Vercel's environment settings. Do not put them in `app.js`, `index.html`, `vercel.json`, or GitHub. No credential is included in the ZIP.

If the integration already supplied one of the supported variable pairs, another copy is unnecessary. If it used a custom prefix, add the two supported names above with the corresponding values.

## 4. Redeploy

After saving the variables, open **Deployments**, select the latest production deployment's menu, and choose **Redeploy**. Then open the production site.

Without a working connection, the panel displays “Usage counter is not connected yet” or “temporarily unavailable.” It does not invent counts. Chat formatting and payoff/deposit tools continue to work.

## 5. Verify the counter

1. On the home page, inspect the **Tools in use** table.
2. Open Chat formatter and keep that tab visible. Within roughly 30 seconds it should appear online.
3. Load the fictional example. Merely loading it must not increase the use total.
4. Click **Copy transcript**. The Chat formatter total should increase by one after the request completes.
5. Copy the same result again immediately. The total should remain unchanged.
6. Try PIF Quote and Payroll Deposit Finder with fictional inputs. Each tool has its own count.
7. For Pay Off, copying the question, authorization, and follow-up from the same response within five minutes should count as one use.
8. Open a separate browser or private window to check shared online counts. Two tabs in the same browser are deduplicated per tool.
9. Close or hide a tool tab. Its presence expires within 90 seconds if the immediate leave signal is not delivered.

The API code and client behavior were checked with mocked storage/transport. The connection to your actual Redis database and production Vercel deployment still need this verification.

## What the numbers mean

- **Online in tools:** Unique random browser IDs with a visible tool tab that sent a presence signal within 90 seconds. Home-page-only visitors are excluded.
- **Online per tool:** The same browser is counted once per tool, even if it has several visible tabs on that tool. A browser using multiple tools may appear in several rows, but once in the overall online number.
- **Total tool uses:** Successful Copy-button actions, not page views or input edits.
- **Repeated copies:** The same result copied again within five minutes in the same page session counts once. A new result or a later copy can count again.
- **Pay Off stages:** Copies of the question, authorization, and follow-up use the same response signature and count once within five minutes.
- **Manual Ctrl+C:** Manual selection and copying are not counted. Only the website's Copy buttons produce use events.
- **Refresh rate:** The panel refreshes approximately every 30 seconds while the page is visible. Pending events retry while the page remains open.
- **Totals start here:** Prior website activity cannot be reconstructed. Counts begin with this tracking version and the connected database.
- **Visibility:** The aggregate counts are public in the website's activity panel. No sign-in is required, so these are operational estimates rather than authenticated unique-person counts.

## Data sent and stored

The client sends only the action, tool identifier, random browser ID, random tab ID, and random event ID. It never sends the chat, customer name, bank digits, payroll keyword, date, amount, statement, or copied response. A local result signature prevents repeat counting; that signature is not transmitted.

Redis stores cumulative counts by tool, short-lived presence records, and seven-day retry-deduplication event IDs. A one-minute rate-limit key uses a salted hash of the request IP; the application does not store the raw IP in Redis. The random browser ID and the existing theme/brand settings are stored in the user's browser. Customer inputs are not stored by the counter.

Preview and production deployments use separate Redis key namespaces. The Redis token is read only by `api/usage.mjs` on the server.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Counter not connected | Confirm the two REST variables are set for Production, then redeploy. |
| `/api/usage` returns 404 | Confirm `api/usage.mjs` was uploaded in its folder, not beside `index.html`; use the Vercel production site. |
| Counter temporarily unavailable | Check the REST URL, write token, database availability, and provider usage limits. |
| Counters never refresh | Replace `vercel.json` with this version. Its Content Security Policy allows `connect-src 'self'`. |
| Tools work but counters do not in the downloaded HTML | Shared counters require the hosted site and its API. The standalone file shows a hosted-site message. |
| Viewing a tool did not raise Total uses | Correct: only successful Copy-button actions count. |
| Repeated copies did not raise Total uses | Copies of the same result within five minutes count once. |
| Online count is lower than the tab count | Multiple tabs in the same browser are deduplicated per tool; hidden tabs stop sending presence signals. |

References:

- https://vercel.com/docs/functions/configuring-functions/runtime
- https://vercel.com/docs/redis
- https://vercel.com/docs/environment-variables/managing-environment-variables
- https://upstash.com/docs/redis/features/restapi
- https://upstash.com/docs/redis/howto/connect-with-upstash-redis
