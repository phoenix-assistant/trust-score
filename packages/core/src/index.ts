export { scan } from './scorer.js';
export { detectAiGeneration } from './ai-detector.js';
export { analyzeReviewDepth } from './git-analyzer.js';
export { getCoverageScore, parseLcov, parseCobertura } from './coverage.js';
export { checkDependencies } from './dependency-checker.js';
export { analyzeComplexity } from './complexity.js';
export { ScoreStore } from './store.js';
export type {
  TrustScore,
  FileScore,
  SignalBreakdown,
  SignalResult,
  ScoringWeights,
  ScanOptions,
  Advisory,
  SupportedLanguage,
} from './types.js';
export { DEFAULT_WEIGHTS } from './types.js';
