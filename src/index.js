const CHECKS = [
  { id: 'limit-policy', points: 9, message: 'Documents rate limit policy.', test: t => /(rate limit|rate-limit|quota|requests per|limit)/i.test(t) && /(per minute|per hour|per day|window|bucket)/i.test(t) },
  { id: 'scope', points: 7, message: 'Explains limit scope.', test: t => /(per API key|per user|per tenant|per workspace|per endpoint|global|scope|bucket)/i.test(t) },
  { id: 'headers', points: 10, message: 'Documents rate limit headers.', test: t => /(RateLimit-Limit|RateLimit-Remaining|RateLimit-Reset|X-RateLimit|Retry-After|headers)/i.test(t) },
  { id: 'retry-after', points: 9, message: 'Explains Retry-After.', test: t => /(Retry-After|retry after|retry_after)/i.test(t) && /(seconds|HTTP-date|date|wait)/i.test(t) },
  { id: 'status-code', points: 7, message: 'Documents 429 response.', test: t => /(429|Too Many Requests|rate_limited|rate limited)/i.test(t) },
  { id: 'backoff-jitter', points: 8, message: 'Documents backoff/jitter.', test: t => /(backoff|exponential|jitter|delay|randomized)/i.test(t) },
  { id: 'burst-sustained', points: 6, message: 'Explains burst vs sustained limits.', test: t => /(burst|sustained|token bucket|leaky bucket|concurrency|spike)/i.test(t) },
  { id: 'concurrency', points: 6, message: 'Mentions concurrency limits.', test: t => /(concurrent|concurrency|in-flight|parallel|simultaneous)/i.test(t) },
  { id: 'examples', points: 10, message: 'Includes examples.', test: t => /(curl|```bash|```json|HTTP\/|headers)/i.test(t) && /(429|RateLimit|Retry-After)/i.test(t) },
  { id: 'errors', points: 8, message: 'Shows structured error body.', test: t => /(error|code|rate_limited|details|request_id)/i.test(t) && /```json/i.test(t) },
  { id: 'client-guidance', points: 7, message: 'Gives client implementation guidance.', test: t => /(client|SDK|queue|throttle|retry policy|respect|cache)/i.test(t) },
  { id: 'upgrade-contact', points: 4, message: 'Mentions quota increase path.', test: t => /(increase|upgrade|contact|support|higher limit|quota request)/i.test(t) },
  { id: 'compatibility', points: 9, message: 'Mentions compatibility/versioning.', test: t => /(version|backward compatible|breaking|migration|deprecat|policy change|header change)/i.test(t) }
];

export function parseArgs(argv) {
  const options = { file: '', minScore: 80, json: false, help: false, expectFail: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--expect-fail') options.expectFail = true;
    else if (arg === '--min-score') { const n = Number(argv[++i]); if (!Number.isFinite(n) || n < 0 || n > 100) throw new Error('--min-score must be 0-100'); options.minScore = n; }
    else if (arg.startsWith('--')) throw new Error(`Unknown option: ${arg}`);
    else if (!options.file) options.file = arg;
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  return options;
}

export function auditRateLimitRetryDocs(documentText, options = {}) {
  const text = String(documentText || '');
  const checks = CHECKS.map(c => ({ id: c.id, points: c.points, passed: c.test(text), message: c.message }));
  const earned = checks.filter(c => c.passed).reduce((s, c) => s + c.points, 0);
  const possible = checks.reduce((s, c) => s + c.points, 0);
  const score = Math.round((earned / possible) * 100);
  const minScore = options.minScore ?? 80;
  const warnings = buildWarnings(text);
  return { score, minScore, passed: score >= minScore, earned, possible, checks, warnings, recommendations: checks.filter(c => !c.passed).map(c => recommendationFor(c.id)) };
}

function buildWarnings(text) {
  const warnings = [];
  if (/(rate limit|429|quota)/i.test(text) && !/(Retry-After|RateLimit-Reset|backoff)/i.test(text)) warnings.push('Rate limit docs should tell clients exactly when/how to retry.');
  if (/(RateLimit|X-RateLimit|headers)/i.test(text) && !/(Limit|Remaining|Reset|Retry-After)/i.test(text)) warnings.push('Header docs should include limit, remaining, reset, and retry-after fields.');
  if (/(retry|Retry-After)/i.test(text) && !/(jitter|exponential|backoff|queue)/i.test(text)) warnings.push('Retry docs should recommend exponential backoff with jitter or queuing.');
  return warnings;
}

function recommendationFor(id) {
  return {
    'limit-policy': 'Document concrete rate limit windows and quotas.',
    scope: 'Explain whether limits are per API key, user, tenant, endpoint, or globally shared.',
    headers: 'Document RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, Retry-After, or legacy headers.',
    'retry-after': 'Explain Retry-After format and how long clients should wait.',
    'status-code': 'Document 429 Too Many Requests responses.',
    'backoff-jitter': 'Recommend exponential backoff with jitter.',
    'burst-sustained': 'Explain burst and sustained limit behavior.',
    concurrency: 'Document concurrent/in-flight request limits if any.',
    examples: 'Add curl/HTTP examples showing headers and 429 responses.',
    errors: 'Show structured rate_limited error bodies.',
    'client-guidance': 'Give SDK/client guidance for throttling, queuing, and retries.',
    'upgrade-contact': 'Explain how customers request higher limits or upgrades.',
    compatibility: 'Explain compatibility for changing rate limit policy or headers.'
  }[id] || `Improve ${id}.`;
}

export function formatReport(report) {
  const lines = [`${report.passed ? '✅' : '❌'} api-rate-limit-retry-doctor score: ${report.score}/100 (minimum ${report.minScore})`, ''];
  for (const c of report.checks) lines.push(`${c.passed ? '✅' : '❌'} ${c.id} (+${c.points}) — ${c.message}`);
  if (report.warnings.length) lines.push('', 'Warnings:', ...report.warnings.map(w => `- ${w}`));
  if (report.recommendations.length) lines.push('', 'Recommendations:', ...report.recommendations.map(r => `- ${r}`));
  return lines.join('\n');
}
