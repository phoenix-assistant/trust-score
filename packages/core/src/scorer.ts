/**
 * Composite scoring engine — the main orchestrator.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { detectAiGeneration } from './ai-detector.js';
import { analyzeReviewDepth } from './git-analyzer.js';
import { getCoverageScore } from './coverage.js';
import { checkDependencies } from './dependency-checker.js';
import { analyzeComplexity } from './complexity.js';
import type {
  TrustScore,
  FileScore,
  SignalBreakdown,
  ScoringWeights,
  ScanOptions,
  DEFAULT_WEIGHTS,
} from './types.js';
import { DEFAULT_WEIGHTS as DEFAULTS } from './types.js';

const CODE_EXTENSIONS = new Set([
  '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
  '.py', '.pyw',
]);

const DEFAULT_EXCLUDE = [
  'node_modules', 'dist', 'build', '.git', '__pycache__',
  '.next', '.turbo', 'coverage', '.nyc_output',
];

/**
 * Recursively find code files
 */
function findCodeFiles(dir: string, exclude: string[]): string[] {
  const files: string[] = [];

  function walk(currentDir: string): void {
    const entries = readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (exclude.some(ex => entry.name === ex || entry.name.startsWith('.'))) continue;

      const fullPath = join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (CODE_EXTENSIONS.has(extname(entry.name))) {
        files.push(fullPath);
      }
    }
  }

  walk(dir);
  return files;
}

/**
 * Score a single file
 */
function scoreFile(
  filePath: string,
  repoDir: string,
  relPath: string,
  weights: ScoringWeights,
  coverageReport?: string,
): FileScore {
  const source = readFileSync(filePath, 'utf-8');

  const aiDetection = detectAiGeneration(source);
  const reviewDepth = analyzeReviewDepth(relPath, repoDir);
  const testCoverage = getCoverageScore(relPath, coverageReport);
  const dependencyHealth = checkDependencies(repoDir);
  const codeComplexity = analyzeComplexity(source);

  // Apply weights
  aiDetection.weight = weights.aiDetection;
  aiDetection.weightedScore = aiDetection.score * weights.aiDetection;

  reviewDepth.weight = weights.reviewDepth;
  reviewDepth.weightedScore = reviewDepth.score * weights.reviewDepth;

  testCoverage.weight = weights.testCoverage;
  testCoverage.weightedScore = testCoverage.score * weights.testCoverage;

  dependencyHealth.weight = weights.dependencyHealth;
  dependencyHealth.weightedScore = dependencyHealth.score * weights.dependencyHealth;

  codeComplexity.weight = weights.codeComplexity;
  codeComplexity.weightedScore = codeComplexity.score * weights.codeComplexity;

  const signals: SignalBreakdown = {
    aiDetection,
    reviewDepth,
    testCoverage,
    dependencyHealth,
    codeComplexity,
  };

  const score = Math.round(
    aiDetection.weightedScore +
    reviewDepth.weightedScore +
    testCoverage.weightedScore +
    dependencyHealth.weightedScore +
    codeComplexity.weightedScore
  );

  return { path: relPath, score, signals };
}

/**
 * Scan a directory and compute trust scores for all code files.
 */
export function scan(options: ScanOptions): TrustScore {
  const { dir, coverageReport, ref } = options;
  const weights: ScoringWeights = { ...DEFAULTS, ...options.weights };
  const exclude = options.exclude ?? DEFAULT_EXCLUDE;

  const codePaths = findCodeFiles(dir, exclude);
  const files: FileScore[] = [];

  for (const absPath of codePaths) {
    const relPath = relative(dir, absPath);
    files.push(scoreFile(absPath, dir, relPath, weights, coverageReport));
  }

  // Overall score = average of file scores (weighted by file size could be future improvement)
  const overallScore = files.length > 0
    ? Math.round(files.reduce((sum, f) => sum + f.score, 0) / files.length)
    : 0;

  return {
    score: overallScore,
    files,
    timestamp: new Date().toISOString(),
    ref,
  };
}
