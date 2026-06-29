# Rate limits and retries

The API uses token bucket rate limits with separate burst and sustained limits. Limits are scoped per workspace and API key, with stricter per-endpoint buckets for expensive endpoints.

## Policy and scope

| Bucket | Limit | Scope |
|---|---:|---|
| Global API requests | 600 requests per minute | per workspace + API key |
| Search endpoints | 60 requests per minute | per workspace + endpoint |
| Exports | 10 requests per hour | per workspace |
| Concurrent requests | 20 in-flight requests | per API key |

Burst traffic can use up to 100 requests immediately, then refills at the sustained rate. Requests above the burst bucket or concurrency limit return `429 Too Many Requests`.

## Headers

Successful and rate-limited responses include standard headers:

| Header | Meaning |
|---|---|
| `RateLimit-Limit` | Maximum requests in the current window |
| `RateLimit-Remaining` | Requests remaining in the current window |
| `RateLimit-Reset` | Unix timestamp when the window resets |
| `Retry-After` | Seconds to wait before retrying after a `429` |

Legacy `X-RateLimit-Limit`, `X-RateLimit-Remaining`, and `X-RateLimit-Reset` headers remain available during migration.

## 429 response example

```bash
curl -i 'https://api.example.com/v1/search?q=ada' \
  -H 'Authorization: Bearer sk_test_123'
```

```text
HTTP/1.1 429 Too Many Requests
RateLimit-Limit: 60
RateLimit-Remaining: 0
RateLimit-Reset: 1790000600
Retry-After: 30
```

```json
{
  "error": {
    "code": "rate_limited",
    "message": "Too many requests for the search endpoint",
    "details": [
      { "bucket": "search", "retry_after": 30, "limit": 60, "window": "1 minute" }
    ],
    "request_id": "req_123"
  }
}
```

## Client retry guidance

Clients must respect `Retry-After`. The value is seconds when numeric; HTTP-date format can also be returned by older edge gateways. Use exponential backoff with jitter for repeated 429 or 5xx responses. Queue or throttle requests locally instead of retrying all workers at the same time.

Official SDK retry policy waits for `Retry-After` when present, otherwise uses exponential backoff with randomized jitter. Clients should cache stable reads, batch writes when possible, and avoid polling faster than documented.

## Quota increases and compatibility

Customers can contact support or upgrade plans to request higher limits. Increasing limits is backward compatible. Lowering limits, removing headers, changing `Retry-After` format, or changing bucket scope is a breaking policy change requiring migration notes and a deprecation window.
