/**
 * Code complexity analyzer using AST-like heuristics.
 */

import type { SignalResult } from './types.js';

interface ComplexityMetrics {
  cyclomaticComplexity: number;
  maxNestingDepth: number;
  avgFunctionLength: number;
  totalLines: number;
  codeToCommentRatio: number;
}

/**
 * Estimate cyclomatic complexity from source code.
 * Counts decision points: if, else if, for, while, case, &&, ||, ?, catch
 */
function estimateCyclomaticComplexity(source: string): number {
  const patterns = [
    /\bif\s*\(/g,
    /\belse\s+if\s*\(/g,
    /\bfor\s*\(/g,
    /\bwhile\s*\(/g,
    /\bcase\s+/g,
    /&&/g,
    /\|\|/g,
    /\?[^?:]/g,  // ternary (not ??)
    /\bcatch\s*\(/g,
    /\belif\s+/g,  // Python
    /\bexcept\s*/g, // Python
  ];

  let complexity = 1; // Base complexity
  for (const pattern of patterns) {
    const matches = source.match(pattern);
    if (matches) complexity += matches.length;
  }

  return complexity;
}

/**
 * Estimate max nesting depth from indentation
 */
function estimateMaxNesting(source: string): number {
  let maxDepth = 0;
  for (const line of source.split('\n')) {
    if (line.trim().length === 0) continue;
    const leadingSpaces = line.match(/^(\s*)/)?.[1]?.length ?? 0;
    const depth = line.startsWith('\t')
      ? (line.match(/^\t*/)?.[0]?.length ?? 0)
      : Math.floor(leadingSpaces / 2);
    if (depth > maxDepth) maxDepth = depth;
  }
  return maxDepth;
}

/**
 * Estimate average function length
 */
function estimateAvgFunctionLength(source: string): number {
  // Match function declarations/expressions
  const funcPattern = /(?:function\s+\w+|(?:const|let|var)\s+\w+\s*=\s*(?:async\s+)?(?:function|\([^)]*\)\s*=>)|\bdef\s+\w+)/g;
  const matches = source.match(funcPattern);
  if (!matches || matches.length === 0) return 0;

  const totalCodeLines = source.split('\n').filter(l => l.trim().length > 0).length;
  return totalCodeLines / matches.length;
}

/**
 * Analyze code complexity.
 * Score 0-100 where 100 = simple, well-structured code.
 */
export function analyzeComplexity(source: string): SignalResult {
  if (source.trim().length === 0) {
    return { score: 50, weight: 0, weightedScore: 0, details: { reason: 'empty file' } };
  }

  const lines = source.split('\n');
  const codeLines = lines.filter(l => l.trim().length > 0);
  const commentLines = lines.filter(l => {
    const t = l.trim();
    return t.startsWith('//') || t.startsWith('#') || t.startsWith('*') || t.startsWith('/*');
  });

  const metrics: ComplexityMetrics = {
    cyclomaticComplexity: estimateCyclomaticComplexity(source),
    maxNestingDepth: estimateMaxNesting(source),
    avgFunctionLength: estimateAvgFunctionLength(source),
    totalLines: codeLines.length,
    codeToCommentRatio: codeLines.length / (commentLines.length || 1),
  };

  let score = 100;

  // Penalize high cyclomatic complexity (per 100 lines)
  const complexityPer100 = (metrics.cyclomaticComplexity / (metrics.totalLines || 1)) * 100;
  if (complexityPer100 > 30) score -= 30;
  else if (complexityPer100 > 20) score -= 20;
  else if (complexityPer100 > 10) score -= 10;

  // Penalize deep nesting
  if (metrics.maxNestingDepth > 8) score -= 25;
  else if (metrics.maxNestingDepth > 5) score -= 15;
  else if (metrics.maxNestingDepth > 3) score -= 5;

  // Penalize very long functions
  if (metrics.avgFunctionLength > 100) score -= 20;
  else if (metrics.avgFunctionLength > 50) score -= 10;

  // Slight penalty for no comments at all
  if (commentLines.length === 0 && codeLines.length > 20) score -= 5;

  return {
    score: Math.max(0, Math.min(100, score)),
    weight: 0,
    weightedScore: 0,
    details: { metrics },
  };
}
