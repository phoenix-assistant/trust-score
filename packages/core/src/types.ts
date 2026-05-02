/**
 * Trust Score types and interfaces
 */

export interface TrustScore {
  /** Overall score 0-100 */
  score: number;
  /** Per-file scores */
  files: FileScore[];
  /** When this score was computed */
  timestamp: string;
  /** Git ref if available */
  ref?: string;
}

export interface FileScore {
  path: string;
  score: number;
  signals: SignalBreakdown;
}

export interface SignalBreakdown {
  aiDetection: SignalResult;
  reviewDepth: SignalResult;
  testCoverage: SignalResult;
  dependencyHealth: SignalResult;
  codeComplexity: SignalResult;
}

export interface SignalResult {
  score: number;
  weight: number;
  weightedScore: number;
  details: Record<string, unknown>;
}

export interface ScoringWeights {
  aiDetection: number;
  reviewDepth: number;
  testCoverage: number;
  dependencyHealth: number;
  codeComplexity: number;
}

export const DEFAULT_WEIGHTS: ScoringWeights = {
  aiDetection: 0.25,
  reviewDepth: 0.20,
  testCoverage: 0.25,
  dependencyHealth: 0.15,
  codeComplexity: 0.15,
};

export interface ScanOptions {
  /** Directory to scan */
  dir: string;
  /** File patterns to include */
  include?: string[];
  /** File patterns to exclude */
  exclude?: string[];
  /** Custom weights */
  weights?: Partial<ScoringWeights>;
  /** Path to lcov or cobertura report */
  coverageReport?: string;
  /** Git ref to analyze */
  ref?: string;
}

export interface Advisory {
  id: string;
  package: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  versions: string;
}

export type SupportedLanguage = 'javascript' | 'typescript' | 'python';
