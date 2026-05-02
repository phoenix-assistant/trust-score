// Code age & churn analysis

import { simpleGit, SimpleGit } from 'simple-git';
import { FactorScore } from '../types.js';

export async function scoreCodeAge(filePath: string, repoRoot: string): Promise<FactorScore> {
  try {
    const git: SimpleGit = simpleGit(repoRoot);
    const log = await git.log({ file: filePath, maxCount: 100 });

    if (log.total === 0) {
      return { score: 10, weight: 0.15, details: 'No git history (new/untracked)' };
    }

    const now = Date.now();
    const firstCommit = new Date(log.all[log.all.length - 1].date).getTime();
    const lastCommit = new Date(log.all[0].date).getTime();
    const ageDays = (now - firstCommit) / (1000 * 60 * 60 * 24);
    const daysSinceLastChange = (now - lastCommit) / (1000 * 60 * 60 * 24);

    // Churn: commits per month
    const ageMonths = Math.max(ageDays / 30, 1);
    const churnRate = log.total / ageMonths;

    let score = 30;

    // Older code = more battle-tested (up to +30)
    if (ageDays > 365) score += 30;
    else if (ageDays > 180) score += 25;
    else if (ageDays > 90) score += 20;
    else if (ageDays > 30) score += 10;

    // Moderate churn is healthy; very high churn is unstable
    if (churnRate < 0.5) score += 10; // stable
    else if (churnRate < 2) score += 20; // actively maintained
    else if (churnRate < 5) score += 10; // somewhat volatile
    else score -= 10; // very high churn

    // Recent activity bonus (not abandoned)
    if (daysSinceLastChange < 90) score += 10;

    return {
      score: Math.min(Math.max(Math.round(score), 0), 100),
      weight: 0.15,
      details: `Age: ${Math.round(ageDays)}d, ${log.total} commits, churn: ${churnRate.toFixed(1)}/mo`,
    };
  } catch {
    return { score: 10, weight: 0.15, details: 'Git analysis failed' };
  }
}
