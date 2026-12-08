# Fooocus → Cloudflare Workers AI → R2

This Worker generates a PNG with Cloudflare Workers AI (FLUX.1 Schnell) and stores it directly in the Cloudflare R2 bucket `fooocus-images`. It does not publish to GitHub Releases and does not run the Fooocus Python UI; inference is performed by Workers AI.

## Configuration

The R2 bucket is provisioned in the Cloudflare account and bound as `IMAGES_BUCKET` in `wrangler.toml`.

Set one secret in Cloudflare Dashboard → Workers & Pages → fooocus-r2-image → Settings → Variables and Secrets:

- `WORKER_ACCESS_KEY`: a long random bearer key to prevent unauthorized generation requests.

Optional Worker variable:
- `R2_OBJECT_KEY`: object key. Defaults to `generated/ibu-dan-anak-anjing.png`.

No Dropbox app, OAuth token, or Dropbox credentials are required.

## Deploy

From this directory:

```sh
npx wrangler login
npx wrangler deploy
```

Workers AI usage is subject to the Cloudflare account's current free allocation and paid overage rules. R2 storage and operations are subject to current R2 pricing and allowances; check the account billing page before large batches.

## Generate and save

Send an authenticated POST request to the deployed Worker URL:

```sh
curl -X POST "https://fooocus-r2-image.<your-subdomain>.workers.dev" \
  -H "Authorization: Bearer $WORKER_ACCESS_KEY" \
  -H "Content-Type: application/json" \
  -d '{}'
```

Optional JSON body: `{"prompt":"..."}`.

The Worker returns the bucket name, object key, ETag, and byte count. The bucket remains private by default; use an authenticated Worker route or a time-limited presigned URL when you need to download an object. Do not enable public access unless intentionally required.
