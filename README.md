# trust-score

Composite trust scoring for code. Analyze codebases across multiple trust signals — AI-generation detection, review depth, test coverage, dependency health, and code complexity — to produce an explainable 0-100 trust score.

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## Why?

Not all code is created equal. A function written by a senior engineer, reviewed by two peers, backed by 95% test coverage, and using well-maintained dependencies deserves more trust than AI-generated boilerplate with no reviews and no tests.

**trust-score** quantifies this intuition into a single, actionable number.

## Packages

| Package | Description |
|---------|-------------|
| [`@phoenixaihub/trust-score-core`](packages/core) | Scoring engine, analyzers, SQLite storage |
| [`@phoenixaihub/trust-score-cli`](packages/cli) | CLI tool for scanning, CI gates, badges |
| [`@phoenixaihub/trust-score-github`](packages/github) | GitHub webhook for PR comments + status checks |

## Quick Start

```bash
npm install @phoenixaihub/trust-score-cli -g

# Scan current directory
trust-score scan --report

# CI gate (exit 1 if below threshold)
trust-score ci --threshold 60

# Generate badge
trust-score badge -o badge.svg

# View history
trust-score history
```

## Trust Signals

| Signal | Weight | What it measures |
|--------|--------|-----------------|
| **AI Detection** | 25% | Stylometric heuristics — entropy, naming patterns, comment density, generic name ratio |
| **Review Depth** | 20% | Git history — unique authors, reviewers (from merges), commit frequency |
| **Test Coverage** | 25% | Line coverage from lcov or Cobertura reports |
| **Dependency Health** | 15% | Known vulnerabilities in package-lock.json / requirements.txt |
| **Code Complexity** | 15% | Cyclomatic complexity, nesting depth, function length |

Each signal produces a 0-100 score. The composite score is a weighted average with full explainability — every file shows which signals contributed what.

## CLI Commands

### `trust-score scan [dir]`

Scan a directory and compute trust scores for all code files.

```bash
trust-score scan ./src --report           # Pretty output with per-file breakdown
trust-score scan ./src --json             # JSON output
trust-score scan ./src -c coverage/lcov.info  # Include coverage data
trust-score scan ./src -o results.json    # Save to file
```

### `trust-score ci`

CI mode — fails if score is below threshold.

```bash
trust-score ci --threshold 70
```

### `trust-score diff [ref1] [ref2]`

Compare trust scores between git refs.

```bash
trust-score diff HEAD~5 HEAD
```

### `trust-score badge`

Generate an SVG badge for your README.

```bash
trust-score badge -o trust-score-badge.svg
```

### `trust-score history`

Show trust score trend over time (from local SQLite DB).

```bash
trust-score history -n 30
```

## GitHub Integration

Deploy the webhook handler to receive PR events and automatically:
- Comment with per-file trust score table
- Set commit status check (pass/fail based on threshold)

```typescript
import { createWebhookHandler } from '@phoenixaihub/trust-score-github';

const app = createWebhookHandler({
  token: process.env.GITHUB_TOKEN!,
  threshold: 60,
  workDir: '/tmp/repo',
});

export default app; // Deploy to Cloudflare Workers, Vercel, etc.
```

## Programmatic API

```typescript
import { scan, detectAiGeneration, ScoreStore } from '@phoenixaihub/trust-score-core';

// Full scan
const result = scan({ dir: './src', coverageReport: './coverage/lcov.info' });
console.log(`Trust Score: ${result.score}/100`);

// Individual signals
const aiResult = detectAiGeneration(sourceCode);
console.log(`AI likelihood: ${aiResult.details.aiLikelihood}`);

// Score history
const store = new ScoreStore('.trust-score.db');
store.save(result);
const history = store.getHistory(10);
```

## Custom Weights

```typescript
const result = scan({
  dir: './src',
  weights: {
    aiDetection: 0.30,
    reviewDepth: 0.25,
    testCoverage: 0.20,
    dependencyHealth: 0.15,
    codeComplexity: 0.10,
  },
});
```

## Supported Languages

- JavaScript / TypeScript (.js, .jsx, .ts, .tsx, .mjs, .cjs)
- Python (.py, .pyw)

## Development

```bash
git clone https://github.com/phoenix-assistant/trust-score.git
cd trust-score
npm install
npm run build
npm test
```

## License

MIT
