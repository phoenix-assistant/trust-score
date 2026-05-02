/**
 * Test coverage integrator — parse lcov and cobertura XML reports.
 */

import { readFileSync, existsSync } from 'node:fs';
import type { SignalResult } from './types.js';

interface CoverageData {
  /** Per-file line coverage percentage */
  files: Map<string, number>;
  /** Overall line coverage */
  overall: number;
}

/**
 * Parse LCOV format coverage report
 */
export function parseLcov(content: string): CoverageData {
  const files = new Map<string, number>();
  let currentFile = '';
  let linesHit = 0;
  let linesFound = 0;
  let totalHit = 0;
  let totalFound = 0;

  for (const line of content.split('\n')) {
    const trimmed = line.trim();
    if (trimmed.startsWith('SF:')) {
      currentFile = trimmed.slice(3);
      linesHit = 0;
      linesFound = 0;
    } else if (trimmed.startsWith('LH:')) {
      linesHit = parseInt(trimmed.slice(3), 10);
    } else if (trimmed.startsWith('LF:')) {
      linesFound = parseInt(trimmed.slice(3), 10);
    } else if (trimmed === 'end_of_record') {
      if (currentFile && linesFound > 0) {
        files.set(currentFile, (linesHit / linesFound) * 100);
        totalHit += linesHit;
        totalFound += linesFound;
      }
      currentFile = '';
    }
  }

  return {
    files,
    overall: totalFound > 0 ? (totalHit / totalFound) * 100 : 0,
  };
}

/**
 * Parse Cobertura XML coverage report (simple regex-based, no XML lib needed)
 */
export function parseCobertura(content: string): CoverageData {
  const files = new Map<string, number>();

  // Extract overall line-rate from root coverage element
  const rootMatch = content.match(/<coverage[^>]+line-rate="([^"]+)"/);
  const overall = rootMatch ? parseFloat(rootMatch[1]!) * 100 : 0;

  // Extract per-file coverage
  const classRegex = /<class[^>]+filename="([^"]+)"[^>]+line-rate="([^"]+)"/g;
  let match;
  while ((match = classRegex.exec(content)) !== null) {
    files.set(match[1]!, parseFloat(match[2]!) * 100);
  }

  return { files, overall };
}

/**
 * Get coverage score for a specific file.
 * Score 0-100 based on line coverage percentage.
 */
export function getCoverageScore(
  filePath: string,
  coverageReportPath?: string,
): SignalResult {
  if (!coverageReportPath || !existsSync(coverageReportPath)) {
    return {
      score: 40, // No coverage report = moderate penalty
      weight: 0,
      weightedScore: 0,
      details: { reason: 'no coverage report found' },
    };
  }

  const content = readFileSync(coverageReportPath, 'utf-8');
  const isXml = content.trim().startsWith('<?xml') || content.trim().startsWith('<coverage');

  const coverage = isXml ? parseCobertura(content) : parseLcov(content);

  // Try to find the file in coverage data
  let fileCoverage: number | undefined;
  for (const [covPath, pct] of coverage.files) {
    if (covPath.endsWith(filePath) || filePath.endsWith(covPath)) {
      fileCoverage = pct;
      break;
    }
  }

  if (fileCoverage === undefined) {
    // File not in coverage report — might be untested
    return {
      score: 20,
      weight: 0,
      weightedScore: 0,
      details: { reason: 'file not found in coverage report', overallCoverage: Math.round(coverage.overall) },
    };
  }

  return {
    score: Math.round(fileCoverage),
    weight: 0,
    weightedScore: 0,
    details: {
      lineCoverage: Math.round(fileCoverage * 10) / 10,
      overallCoverage: Math.round(coverage.overall * 10) / 10,
    },
  };
}
