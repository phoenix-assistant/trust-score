// Author diversity / bus factor

import { simpleGit, SimpleGit } from 'simple-git';
import { FactorScore } from '../types.js';

export async function scoreAuthorDiversity(filePath: string, repoRoot: string): Promise<FactorScore> {
  try {
    const git: SimpleGit = simpleGit(repoRoot);
    const log = await git.log({ file: filePath, maxCount: 100 });

    if (log.total === 0) {
      return { score: 10, weight: 0.2, details: 'No git history' };
    }

    const authors = new Set(log.all.map(c => c.author_email || c.author_name));
    const authorCount = authors.size;

    let score: number;
    if (authorCount >= 5) score = 100;
    else if (authorCount >= 3) score = 80;
    else if (authorCount >= 2) score = 60;
    else score = 30; // single author = bus factor risk

    return {
      score,
      weight: 0.2,
      details: `${authorCount} unique author(s): ${[...authors].slice(0, 3).join(', ')}${authorCount > 3 ? '...' : ''}`,
    };
  } catch {
    return { score: 10, weight: 0.2, details: 'Git analysis failed' };
  }
}
