// Public API
export { scanFile, scanDirectory, findRepoRoot } from './scanner.js';
export { formatTable, formatJson, formatHtml } from './report.js';
export { diffScores } from './diff.js';
export type { FileScore, ScoreFactors, FactorScore, ScanOptions, ReportOptions, DiffResult } from './types.js';
