# api-rate-limit-retry-doctor

A tiny zero-dependency CLI that grades API documentation for rate limit and retry quality. It helps teams document limit windows, quota scope, RateLimit headers, `Retry-After`, 429 responses, exponential backoff, burst/sustained limits, concurrency limits, examples, errors, client guidance, upgrades, and compatibility.

## Why people use it

Rate limit docs should answer:

- What are the actual limits and time windows?
- Are limits per API key, user, tenant, endpoint, or global?
- Which headers should clients read?
- How should clients handle `429 Too Many Requests`?
- Does `Retry-After` use seconds or HTTP-date?
- Should clients use backoff, jitter, queues, or SDK throttling?
- How do customers request higher limits?

`api-rate-limit-retry-doctor` turns those questions into a repeatable score.

## Run

```bash
npx api-rate-limit-retry-doctor docs/rate-limits.md
npx api-rate-limit-retry-doctor README.md --min-score 90
npx api-rate-limit-retry-doctor docs/rate-limits.md --json
```

No dependencies. Node.js 18+.

## What it checks

- Concrete rate limit policy and windows
- Limit scope/bucket
- Rate limit headers
- `Retry-After` format and behavior
- `429 Too Many Requests` response
- Backoff and jitter guidance
- Burst vs sustained limits
- Concurrency/in-flight limits
- Examples
- Structured error body
- SDK/client retry guidance
- Quota increase path
- Compatibility/versioning

## CLI

```text
api-rate-limit-retry-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]
```

Exit codes:

- `0` passes the minimum score
- `1` fails the minimum score
- `2` invalid CLI usage or unreadable file

## Development

```bash
npm test
npm run check
```

## License

MIT
