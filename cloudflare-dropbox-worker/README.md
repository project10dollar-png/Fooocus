# Fooocus → Cloudflare Workers AI → Dropbox

This Worker uses Cloudflare Workers AI (FLUX.1 Schnell) to generate a PNG and uploads it directly to the connected Dropbox account. It does not publish to GitHub Releases and does not run the Fooocus Python UI; it uses the image model hosted by Workers AI.

## Required Worker secrets

Set these with `wrangler secret put NAME` or in Cloudflare Dashboard → Workers & Pages → fooocus-dropbox-image → Settings → Variables and Secrets:

- `WORKER_ACCESS_KEY`: a long random bearer key used to prevent public/unauthorized generation requests.
- `DROPBOX_APP_KEY`: Dropbox app key.
- `DROPBOX_APP_SECRET`: Dropbox app secret.
- `DROPBOX_REFRESH_TOKEN`: long-lived OAuth refresh token for the Dropbox app.

Optional variable:
- `DROPBOX_DESTINATION`: full Dropbox path. Defaults to `/Apps/Fooocus/ibu-dan-anak-anjing.png`. The parent folder must exist.

## Dropbox setup

Create a Dropbox API app in the Dropbox App Console with the minimum `files.content.write` permission, authorize the account, and obtain an OAuth refresh token. Keep all credentials in Worker secrets; never commit them to this repository or send them in chat.

## Deploy

From this directory:

```sh
npx wrangler login
npx wrangler deploy
```

The `AI` binding is declared in `wrangler.toml`. Workers AI usage is subject to the Cloudflare account's current free allocation and paid overage rules.

## Generate and save

Send an authenticated POST request to the deployed Worker URL:

```sh
curl -X POST "https://fooocus-dropbox-image.<your-subdomain>.workers.dev" \
  -H "Authorization: Bearer $WORKER_ACCESS_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

Optional JSON body: `{"prompt":"..."}`.

The Worker returns Dropbox's saved path and file size. It does not return the image bytes or create a GitHub Release.
