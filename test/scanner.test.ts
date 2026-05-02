import { describe, it, expect } from 'vitest';
import { resolve } from 'node:path';

// Integration test using this repo itself
describe('Scanner Integration', () => {
  it('scanFile works on a real file', async () => {
    const { scanFile, findRepoRoot } = await import('../src/scanner.js');
    const testFile = resolve('src/types.ts');
    const repoRoot = await findRepoRoot(resolve('.'));
    const result = await scanFile(testFile, repoRoot);

    expect(result.file).toContain('types.ts');
    expect(result.overall).toBeGreaterThanOrEqual(0);
    expect(result.overall).toBeLessThanOrEqual(100);
    expect(result.factors).toHaveProperty('aiLikelihood');
    expect(result.factors).toHaveProperty('reviewDepth');
    expect(result.factors).toHaveProperty('testCoverage');
    expect(result.factors).toHaveProperty('codeAge');
    expect(result.factors).toHaveProperty('dependencyRisk');
    expect(result.factors).toHaveProperty('authorDiversity');
  });

  it('scanDirectory finds files', async () => {
    const { scanDirectory, findRepoRoot } = await import('../src/scanner.js');
    const repoRoot = await findRepoRoot(resolve('.'));
    const results = await scanDirectory(resolve('src'), repoRoot, ['ts']);

    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      expect(r.overall).toBeGreaterThanOrEqual(0);
      expect(r.overall).toBeLessThanOrEqual(100);
    }
  });

  it('scores are sorted ascending', async () => {
    const { scanDirectory, findRepoRoot } = await import('../src/scanner.js');
    const repoRoot = await findRepoRoot(resolve('.'));
    const results = await scanDirectory(resolve('src'), repoRoot, ['ts']);

    for (let i = 1; i < results.length; i++) {
      expect(results[i].overall).toBeGreaterThanOrEqual(results[i - 1].overall);
    }
  });
});
