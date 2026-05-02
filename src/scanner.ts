// Core scanner — computes trust scores for files

import { readFile, stat } from 'node:fs/promises';
import { resolve, relative } from 'node:path';
import { glob } from 'glob';
import { FileScore, ScoreFactors } from './types.js';
import {
  scoreAiLikelihood,
  scoreReviewDepth,
  scoreTestCoverage,
  scoreCodeAge,
  scoreDependencyRisk,
  scoreAuthorDiversity,
} from './factors/index.js';

const DEFAULT_EXTENSIONS = ['ts', 'tsx', 'js', 'jsx', 'py', 'rs', 'go', 'java', 'rb', 'c', 'cpp', 'h'];

export async function scanFile(filePath: string, repoRoot: string): Promise<FileScore> {
  const absPath = resolve(filePath);
  const content = await readFile(absPath, 'utf-8');
  const relPath = relative(repoRoot, absPath);

  const [aiLikelihood, reviewDepth, testCoverage, codeAge, dependencyRisk, authorDiversity] =
    await Promise.all([
      scoreAiLikelihood(content),
      scoreReviewDepth(relPath, repoRoot),
      scoreTestCoverage(absPath, repoRoot),
      scoreCodeAge(relPath, repoRoot),
      scoreDependencyRisk(content, absPath, repoRoot),
      scoreAuthorDiversity(relPath, repoRoot),
    ]);

  const factors: ScoreFactors = {
    aiLikelihood,
    reviewDepth,
    testCoverage,
    codeAge,
    dependencyRisk,
    authorDiversity,
  };

  const overall = computeOverall(factors);

  return { file: relPath, overall, factors };
}

export async function scanDirectory(dirPath: string, repoRoot: string, extensions?: string[]): Promise<FileScore[]> {
  const exts = extensions || DEFAULT_EXTENSIONS;
  const pattern = exts.length === 1
    ? `${dirPath}/**/*.${exts[0]}`
    : `${dirPath}/**/*.{${exts.join(',')}}`;

  const files = await glob(pattern, { ignore: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.git/**'] });
  const results: FileScore[] = [];

  for (const file of files) {
    try {
      const s = await stat(file);
      if (s.isFile()) {
        results.push(await scanFile(file, repoRoot));
      }
    } catch { /* skip */ }
  }

  return results.sort((a, b) => a.overall - b.overall);
}

function computeOverall(factors: ScoreFactors): number {
  let totalWeight = 0;
  let weightedSum = 0;

  for (const factor of Object.values(factors)) {
    weightedSum += factor.score * factor.weight;
    totalWeight += factor.weight;
  }

  return Math.round(totalWeight > 0 ? weightedSum / totalWeight : 0);
}

export async function findRepoRoot(startPath: string): Promise<string> {
  const { simpleGit } = await import('simple-git');
  try {
    const git = simpleGit(startPath);
    return await git.revparse(['--show-toplevel']);
  } catch {
    return resolve(startPath);
  }
}
