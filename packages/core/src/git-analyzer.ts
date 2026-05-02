/**
 * Git history analyzer — compute review depth per file.
 */

import { execSync } from 'node:child_process';
import { resolve } from 'node:path';
import type { SignalResult } from './types.js';

interface GitFileInfo {
  uniqueAuthors: number;
  uniqueReviewers: number;
  totalCommits: number;
  avgTimeBetweenCommits: number; // hours
  lastModified: string;
}

/**
 * Get git log info for a specific file
 */
function getGitFileInfo(filePath: string, repoDir: string): GitFileInfo | null {
  try {
    const absPath = resolve(repoDir, filePath);
    const relPath = filePath;

    // Get commit authors and timestamps
    const log = execSync(
      `git log --format="%H|%aN|%aI" -- "${relPath}"`,
      { cwd: repoDir, encoding: 'utf-8', timeout: 10000 }
    ).trim();

    if (!log) return null;

    const entries = log.split('\n').map(line => {
      const [hash, author, date] = line.split('|');
      return { hash: hash!, author: author!, date: date! };
    });

    const uniqueAuthors = new Set(entries.map(e => e.author)).size;

    // Try to find reviewers from merge commits
    let uniqueReviewers = 0;
    try {
      const merges = execSync(
        `git log --merges --format="%aN" -- "${relPath}"`,
        { cwd: repoDir, encoding: 'utf-8', timeout: 10000 }
      ).trim();
      if (merges) {
        const mergeAuthors = new Set(merges.split('\n'));
        // Reviewers = merge authors who aren't the only commit author
        uniqueReviewers = mergeAuthors.size;
      }
    } catch {
      // No merge history
    }

    // Calculate time between commits
    const timestamps = entries.map(e => new Date(e.date).getTime()).sort((a, b) => a - b);
    let avgTime = 0;
    if (timestamps.length > 1) {
      const diffs: number[] = [];
      for (let i = 1; i < timestamps.length; i++) {
        diffs.push((timestamps[i]! - timestamps[i - 1]!) / (1000 * 60 * 60));
      }
      avgTime = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    }

    return {
      uniqueAuthors,
      uniqueReviewers,
      totalCommits: entries.length,
      avgTimeBetweenCommits: avgTime,
      lastModified: entries[0]?.date ?? '',
    };
  } catch {
    return null;
  }
}

/**
 * Analyze review depth for a file.
 * Score 0-100 where 100 = deeply reviewed code.
 */
export function analyzeReviewDepth(filePath: string, repoDir: string): SignalResult {
  const info = getGitFileInfo(filePath, repoDir);

  if (!info) {
    return {
      score: 30, // Unknown git history = lower trust
      weight: 0,
      weightedScore: 0,
      details: { reason: 'no git history found' },
    };
  }

  let score = 30; // Base score

  // Multiple authors = more eyes on code
  if (info.uniqueAuthors >= 3) score += 25;
  else if (info.uniqueAuthors >= 2) score += 15;

  // Reviewers (from merges) add trust
  if (info.uniqueReviewers >= 2) score += 25;
  else if (info.uniqueReviewers >= 1) score += 15;

  // More commits = more iteration
  if (info.totalCommits >= 10) score += 10;
  else if (info.totalCommits >= 5) score += 5;

  // Not too fast (rushed code) but not too slow (abandoned)
  if (info.avgTimeBetweenCommits > 1 && info.avgTimeBetweenCommits < 720) {
    score += 10;
  }

  return {
    score: Math.min(100, score),
    weight: 0,
    weightedScore: 0,
    details: {
      uniqueAuthors: info.uniqueAuthors,
      uniqueReviewers: info.uniqueReviewers,
      totalCommits: info.totalCommits,
      avgTimeBetweenCommits: Math.round(info.avgTimeBetweenCommits * 10) / 10,
      lastModified: info.lastModified,
    },
  };
}
