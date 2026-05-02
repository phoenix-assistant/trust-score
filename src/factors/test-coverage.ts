// Test coverage detection

import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join, dirname, basename, relative } from 'node:path';
import { glob } from 'glob';
import { FactorScore } from '../types.js';

export async function scoreTestCoverage(filePath: string, repoRoot: string): Promise<FactorScore> {
  const relPath = relative(repoRoot, filePath);
  const base = basename(filePath).replace(/\.[^.]+$/, '');
  const dir = dirname(filePath);

  // Look for corresponding test files
  const testPatterns = [
    join(repoRoot, 'test', `${base}.test.*`),
    join(repoRoot, 'test', '**', `${base}.test.*`),
    join(repoRoot, 'tests', `${base}.test.*`),
    join(repoRoot, 'tests', '**', `${base}.test.*`),
    join(repoRoot, '__tests__', `${base}.test.*`),
    join(dir, `${base}.test.*`),
    join(dir, `${base}.spec.*`),
    join(repoRoot, 'test', `${base}.spec.*`),
  ];

  let hasTest = false;
  for (const pattern of testPatterns) {
    const matches = await glob(pattern);
    if (matches.length > 0) {
      hasTest = true;
      break;
    }
  }

  // Check for coverage report
  let coveragePercent: number | null = null;
  const coveragePaths = [
    join(repoRoot, 'coverage', 'coverage-summary.json'),
    join(repoRoot, 'coverage', 'coverage-final.json'),
  ];

  for (const cp of coveragePaths) {
    if (existsSync(cp)) {
      try {
        const data = JSON.parse(await readFile(cp, 'utf-8'));
        if (data.total?.lines?.pct !== undefined) {
          coveragePercent = data.total.lines.pct;
        }
      } catch { /* ignore */ }
      break;
    }
  }

  let score = 20; // baseline
  if (hasTest) score += 40;
  if (coveragePercent !== null) {
    score += Math.round(coveragePercent * 0.4);
  } else if (hasTest) {
    score += 15; // bonus for having tests even without coverage data
  }

  const details: string[] = [];
  details.push(hasTest ? `Test file found for ${base}` : 'No test file found');
  if (coveragePercent !== null) details.push(`Coverage: ${coveragePercent}%`);

  return {
    score: Math.min(Math.round(score), 100),
    weight: 0.15,
    details: details.join('; '),
  };
}
