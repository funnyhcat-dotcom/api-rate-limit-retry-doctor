#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { auditRateLimitRetryDocs, formatReport, parseArgs } from '../src/index.js';

function main(argv) {
  let options;
  try { options = parseArgs(argv); } catch (error) { console.error(error.message); return 2; }
  if (options.help) {
    console.log(`api-rate-limit-retry-doctor

Usage:
  api-rate-limit-retry-doctor <README.md|docs.md> [--min-score 80] [--json] [--expect-fail]

Checks API rate limit/retry docs: policies, scope, headers, Retry-After, 429, backoff/jitter, burst/sustained limits, concurrency, examples, errors, client guidance, upgrades, compatibility.`);
    return 0;
  }
  if (!options.file) { console.error('Missing file. Run: api-rate-limit-retry-doctor <README.md|docs.md>'); return 2; }
  let text;
  try { text = readFileSync(resolve(options.file), 'utf8'); } catch (error) { console.error(`Cannot read ${options.file}: ${error.message}`); return 2; }
  const report = auditRateLimitRetryDocs(text, options);
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReport(report));
  const passed = report.score >= options.minScore;
  if (options.expectFail) return passed ? 1 : 0;
  return passed ? 0 : 1;
}
process.exitCode = main(process.argv.slice(2));
