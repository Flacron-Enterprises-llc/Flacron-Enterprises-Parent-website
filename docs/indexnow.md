# IndexNow

IndexNow tells Bing (which also feeds Copilot and ChatGPT search) and the other IndexNow engines that pages were added or changed, so they are crawled within hours instead of waiting for the next routine crawl.

## When to run it

After a deploy that adds or changes pages (new product, new blog post, changed copy, removed page), once the deploy is live on https://www.flacronenterprises.com:

```bash
npm run indexnow
```

This downloads the live sitemap (https://www.flacronenterprises.com/sitemap.xml), collects every `<loc>`, and submits them all in one request to `https://api.indexnow.org/indexnow`. It prints the HTTP status.

To submit only a few URLs instead of the whole sitemap:

```bash
npm run indexnow -- https://www.flacronenterprises.com/apps/some-product https://www.flacronenterprises.com/blog/some-post
```

All URLs must be on `www.flacronenterprises.com`.

## Reading the result

| Status | Meaning |
| --- | --- |
| 200 | Accepted. |
| 202 | Accepted; the key is still being validated. Normal on the first submissions. |
| 400 | Bad request (malformed JSON or URL list). |
| 403 | The key file was not found or does not match. Check the key URL below. |
| 422 | A URL is not on the host, or the key does not match the host. |
| 429 | Too many requests. Wait and try again; do not submit unchanged URLs repeatedly. |

The script exits with code 1 for anything other than 200 or 202.

## The key

- Key: `fdd9ed0d774f69ef48b4739b98da9457`
- Key file: `public/fdd9ed0d774f69ef48b4739b98da9457.txt`, served at https://www.flacronenterprises.com/fdd9ed0d774f69ef48b4739b98da9457.txt. It contains only the key.
- The key is also set in `scripts/indexnow.mjs`. To rotate it, rename the file in `public/`, put the new key inside it, update the constant in the script, deploy, then run `npm run indexnow`.

Do not delete the key file: the engines re-check it on later submissions.
