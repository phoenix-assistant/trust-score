// Dependency risk scoring

import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { FactorScore } from '../types.js';

const KNOWN_RISKY_PATTERNS = [
  /eval\s*\(/,
  /Function\s*\(/,
  /child_process/,
  /require\s*\(\s*[^'"]/,  // dynamic require
];

export async function scoreDependencyRisk(content: string, filePath: string, repoRoot: string): Promise<FactorScore> {
  let score = 80; // start optimistic
  const details: string[] = [];

  // Check for risky patterns in code
  for (const pattern of KNOWN_RISKY_PATTERNS) {
    if (pattern.test(content)) {
      score -= 10;
      details.push(`Risky pattern: ${pattern.source}`);
    }
  }

  // Check npm audit if package.json exists
  const pkgPath = join(repoRoot, 'package.json');
  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(await readFile(pkgPath, 'utf-8'));
      const deps = Object.keys(pkg.dependencies || {});
      const totalDeps = deps.length;

      // More dependencies = more risk surface
      if (totalDeps > 50) { score -= 20; details.push(`High dep count: ${totalDeps}`); }
      else if (totalDeps > 20) { score -= 10; details.push(`Moderate dep count: ${totalDeps}`); }
    } catch { /* ignore */ }
  }

  // Check for lockfile (good practice)
  const hasLock = existsSync(join(repoRoot, 'package-lock.json')) ||
                  existsSync(join(repoRoot, 'yarn.lock')) ||
                  existsSync(join(repoRoot, 'pnpm-lock.yaml'));
  if (!hasLock) {
    score -= 5;
    details.push('No lockfile found');
  }

  return {
    score: Math.min(Math.max(Math.round(score), 0), 100),
    weight: 0.15,
    details: details.length > 0 ? details.join('; ') : 'No dependency risks detected',
  };
}
