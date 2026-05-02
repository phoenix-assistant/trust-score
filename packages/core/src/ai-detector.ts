/**
 * AI-generation detector using stylometric heuristics.
 * No LLM dependency — pure statistical analysis.
 */

import type { SignalResult } from './types.js';

interface StyleMetrics {
  /** Shannon entropy of identifier names */
  namingEntropy: number;
  /** Ratio of comments to code lines */
  commentDensity: number;
  /** Average AST depth */
  avgAstDepth: number;
  /** Variance in line lengths */
  lineLengthVariance: number;
  /** Ratio of unique variable names to total */
  namingDiversity: number;
  /** Whether naming follows overly consistent patterns */
  namingConsistency: number;
  /** Ratio of generic names (data, result, value, item, etc.) */
  genericNameRatio: number;
}

const GENERIC_NAMES = new Set([
  'data', 'result', 'results', 'value', 'values', 'item', 'items',
  'response', 'output', 'input', 'temp', 'tmp', 'ret', 'res', 'val',
  'obj', 'arr', 'str', 'num', 'idx', 'elem', 'element', 'entry',
  'config', 'options', 'params', 'args', 'info', 'context', 'ctx',
]);

/** Compute Shannon entropy of a string array */
function shannonEntropy(tokens: string[]): number {
  if (tokens.length === 0) return 0;
  const freq = new Map<string, number>();
  for (const t of tokens) {
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }
  let entropy = 0;
  for (const count of freq.values()) {
    const p = count / tokens.length;
    if (p > 0) entropy -= p * Math.log2(p);
  }
  return entropy;
}

/** Extract identifiers from source code (simple regex-based) */
function extractIdentifiers(source: string): string[] {
  // Match camelCase, snake_case, PascalCase identifiers
  const matches = source.match(/\b[a-zA-Z_$][a-zA-Z0-9_$]*\b/g) ?? [];
  // Filter out keywords
  const keywords = new Set([
    'const', 'let', 'var', 'function', 'class', 'if', 'else', 'for', 'while',
    'return', 'import', 'export', 'from', 'default', 'new', 'this', 'super',
    'try', 'catch', 'throw', 'async', 'await', 'yield', 'typeof', 'instanceof',
    'in', 'of', 'switch', 'case', 'break', 'continue', 'do', 'void', 'delete',
    'true', 'false', 'null', 'undefined', 'def', 'self', 'None', 'True', 'False',
    'print', 'type', 'interface', 'extends', 'implements', 'public', 'private',
    'protected', 'static', 'readonly', 'abstract', 'override', 'enum',
  ]);
  return matches.filter(m => !keywords.has(m));
}

/** Count nesting depth from indentation */
function estimateAstDepth(source: string): number {
  const lines = source.split('\n').filter(l => l.trim().length > 0);
  if (lines.length === 0) return 0;
  const depths = lines.map(l => {
    const match = l.match(/^(\s+)/);
    if (!match) return 0;
    const indent = match[1];
    return indent.includes('\t') ? indent.length * 2 : Math.floor(indent.length / 2);
  });
  return depths.reduce((a, b) => a + b, 0) / depths.length;
}

function computeStyleMetrics(source: string): StyleMetrics {
  const lines = source.split('\n');
  const codeLines = lines.filter(l => l.trim().length > 0);
  const commentLines = lines.filter(l => {
    const t = l.trim();
    return t.startsWith('//') || t.startsWith('#') || t.startsWith('*') || t.startsWith('/*');
  });

  const identifiers = extractIdentifiers(source);
  const uniqueIdents = new Set(identifiers);

  const lineLengths = codeLines.map(l => l.length);
  const avgLen = lineLengths.reduce((a, b) => a + b, 0) / (lineLengths.length || 1);
  const variance = lineLengths.reduce((a, b) => a + (b - avgLen) ** 2, 0) / (lineLengths.length || 1);

  // Check naming consistency — AI tends to use very consistent patterns
  const camelCount = identifiers.filter(i => /^[a-z][a-zA-Z0-9]*$/.test(i)).length;
  const snakeCount = identifiers.filter(i => /^[a-z][a-z0-9_]*$/.test(i) && i.includes('_')).length;
  const total = identifiers.length || 1;
  const namingConsistency = Math.max(camelCount, snakeCount) / total;

  const genericCount = identifiers.filter(i => GENERIC_NAMES.has(i.toLowerCase())).length;

  return {
    namingEntropy: shannonEntropy(identifiers),
    commentDensity: commentLines.length / (codeLines.length || 1),
    avgAstDepth: estimateAstDepth(source),
    lineLengthVariance: variance,
    namingDiversity: uniqueIdents.size / (identifiers.length || 1),
    namingConsistency,
    genericNameRatio: genericCount / (identifiers.length || 1),
  };
}

/**
 * Detect likelihood that code is AI-generated.
 * Returns score 0-100 where 100 = highly likely human-written, 0 = likely AI-generated.
 */
export function detectAiGeneration(source: string): SignalResult {
  if (source.trim().length === 0) {
    return { score: 50, weight: 0, weightedScore: 0, details: { reason: 'empty file' } };
  }

  const metrics = computeStyleMetrics(source);
  let aiScore = 0; // Higher = more likely AI

  // AI code tends to have very high comment density
  if (metrics.commentDensity > 0.4) aiScore += 15;
  else if (metrics.commentDensity > 0.25) aiScore += 8;

  // AI code tends to have very consistent naming
  if (metrics.namingConsistency > 0.9) aiScore += 15;
  else if (metrics.namingConsistency > 0.8) aiScore += 8;

  // AI code uses many generic names
  if (metrics.genericNameRatio > 0.15) aiScore += 20;
  else if (metrics.genericNameRatio > 0.08) aiScore += 10;

  // AI code tends to have lower line-length variance (uniform formatting)
  if (metrics.lineLengthVariance < 100) aiScore += 10;

  // AI code tends to have moderate, uniform nesting
  if (metrics.avgAstDepth > 1.5 && metrics.avgAstDepth < 3.5) aiScore += 5;

  // Low naming entropy suggests repetitive patterns
  if (metrics.namingEntropy < 3) aiScore += 10;

  // High naming diversity is more human-like
  if (metrics.namingDiversity < 0.3) aiScore += 10;

  // Clamp to 0-100 and invert (high score = trustworthy = human)
  const trustScore = Math.max(0, Math.min(100, 100 - aiScore));

  return {
    score: trustScore,
    weight: 0,
    weightedScore: 0,
    details: {
      metrics,
      aiLikelihood: aiScore,
    },
  };
}
