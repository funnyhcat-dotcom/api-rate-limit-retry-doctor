import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { auditRateLimitRetryDocs, formatReport, parseArgs } from '../src/index.js';

const good = readFileSync(new URL('../examples/good.md', import.meta.url), 'utf8');
const bad = readFileSync(new URL('../examples/bad.md', import.meta.url), 'utf8');

test('good rate limit retry docs score highly', () => {
  const report = auditRateLimitRetryDocs(good, { minScore: 90 });
  assert.equal(report.passed, true);
  assert.ok(report.score >= 95);
});

test('bad docs fail with recommendations', () => {
  const report = auditRateLimitRetryDocs(bad, { minScore: 80 });
  assert.equal(report.passed, false);
  assert.ok(report.score < 25);
  assert.ok(report.recommendations.some(r => r.includes('RateLimit')));
});

test('warnings catch rate limit rough edges', () => {
  const report = auditRateLimitRetryDocs('rate limit 429 quota retry headers', { minScore: 1 });
  assert.ok(report.warnings.length >= 2);
});

test('formats readable report', () => {
  assert.match(formatReport(auditRateLimitRetryDocs(bad)), /api-rate-limit-retry-doctor score/);
});

test('parses args', () => {
  assert.deepEqual(parseArgs(['docs.md', '--min-score', '90', '--json']), { file: 'docs.md', minScore: 90, json: true, help: false, expectFail: false });
});
