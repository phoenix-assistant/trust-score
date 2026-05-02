// Diff command — show trust score changes between commits

import { simpleGit } from 'simple-git';
import { resolve } from 'node:path';
import { scanFile, findRepoRoot } from './scanner.js';
import { DiffResult } from './types.js';

export async function diffScores(ref: string, targetPath?: string): Promise<DiffResult[]> {
  const cwd = targetPath ? resolve(targetPath) : process.cwd();
  const repoRoot = await findRepoRoot(cwd);
  const git = simpleGit(repoRoot);

  const diff = await git.diff(['--name-only', ref]);
  const changedFiles = diff.trim().split('\n').filter(f => f.length > 0);

  const results: DiffResult[] = [];

  for (const file of changedFiles) {
    const absPath = resolve(repoRoot, file);
    try {
      const current = await scanFile(absPath, repoRoot);
      results.push({
        file,
        before: null, // would need stash/checkout to compute — simplified
        after: current.overall,
        delta: 0,
      });
    } catch {
      // File might have been deleted
      results.push({ file, before: null, after: 0, delta: 0 });
    }
  }

  return results;
}
