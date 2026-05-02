// Git-based review depth analysis

import { simpleGit, SimpleGit } from 'simple-git';
import { FactorScore } from '../types.js';

export async function scoreReviewDepth(filePath: string, repoRoot: string): Promise<FactorScore> {
  try {
    const git: SimpleGit = simpleGit(repoRoot);
    const log = await git.log({ file: filePath, maxCount: 50 });

    if (log.total === 0) {
      return { score: 20, weight: 0.2, details: 'No git history' };
    }

    // Check for merge commits (proxy for PR reviews)
    const mergeCommits = log.all.filter(c => c.message.startsWith('Merge'));
    const mergeRatio = mergeCommits.length / log.total;

    // Check for co-authors (sign of review)
    const coAuthorCommits = log.all.filter(c => /co-authored-by/i.test(c.body || ''));

    let score = 30; // baseline
    score += Math.min(mergeRatio * 40, 40); // up to 40 for merge commits
    score += Math.min(coAuthorCommits.length * 10, 20); // up to 20 for co-authors
    score += Math.min(log.total * 2, 10); // up to 10 for commit count

    return {
      score: Math.min(Math.round(score), 100),
      weight: 0.2,
      details: `${log.total} commits, ${mergeCommits.length} merges, ${coAuthorCommits.length} co-authored`,
    };
  } catch {
    return { score: 10, weight: 0.2, details: 'Git analysis failed' };
  }
}
