# trust-score

> Composite trust scoring for code files. Know which files to trust and which need attention.

Every file in your codebase has a different level of trustworthiness. A battle-tested utility with 5 authors, thorough tests, and clean history is more reliable than a freshly AI-generated file with no reviews. **trust-score** quantifies this.

## Scores (0-100)

| Factor | Weight | What it measures |
|--------|--------|-----------------|
| AI Likelihood | 15% | Heuristic detection of AI-generated code patterns |
| Review Depth | 20% | Git history analysis: merge commits, co-authors, PR signals |
| Test Coverage | 15% | Corresponding test files, coverage reports |
| Code Age | 15% | How battle-tested: age, churn rate, maintenance activity |
| Dependency Risk | 15% | Dangerous patterns (`eval`, dynamic requires), dep count |
| Author Diversity | 20% | Bus factor — how many unique contributors |

## Install

```bash
npm install -g @phoenixaihub/trust-score
```

Or as a dev dependency:

```bash
npm install -D @phoenixaihub/trust-score
```

## Usage

### Scan files

```bash
# Score all files in a directory
trust-score scan ./src

# Score a single file
trust-score scan ./src/index.ts

# JSON output
trust-score scan ./src --format json

# Save to file
trust-score scan ./src --output report.html
```

### Full report

```bash
trust-score report ./src --format table
trust-score report ./src --format json
trust-score report ./src --format html --output report.html
```

### CI gate

Fail your pipeline if any file drops below a threshold:

```bash
trust-score ci ./src --threshold 60
```

Exit code 1 if any file scores below 60.

### Diff

See trust score changes in recent commits:

```bash
trust-score diff HEAD~1
trust-score diff main
```

## GitHub Action

```yaml
- name: Trust Score CI
  run: |
    npm install -g @phoenixaihub/trust-score
    trust-score ci ./src --threshold 60
```

See [`.github/workflows/trust-score.yml`](.github/workflows/trust-score.yml) for a full example.

## Programmatic API

```typescript
import { scanFile, scanDirectory, findRepoRoot } from '@phoenixaihub/trust-score';

const repoRoot = await findRepoRoot('./src');
const scores = await scanDirectory('./src', repoRoot);

for (const file of scores) {
  console.log(`${file.file}: ${file.overall}/100`);
}
```

## Example Output

```
┌────────────────────────────────────────┬────────┬──────┬────────┬───────┬──────┬──────┬─────────┐
│ File                                   │ Score  │ AI   │ Review │ Tests │ Age  │ Deps │ Authors │
├────────────────────────────────────────┼────────┼──────┼────────┼───────┼──────┼──────┼─────────┤
│ src/utils/logger.ts                    │ 82     │ 95   │ 70     │ 75    │ 90   │ 80   │ 80      │
│ src/handlers/webhook.ts                │ 45     │ 55   │ 30     │ 20    │ 40   │ 75   │ 30      │
│ src/generated/api-client.ts            │ 23     │ 10   │ 20     │ 35    │ 10   │ 60   │ 30      │
└────────────────────────────────────────┴────────┴──────┴────────┴───────┴──────┴──────┴─────────┘
```

## License

MIT
