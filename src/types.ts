// Types for trust-score

export interface FileScore {
  file: string;
  overall: number;
  factors: ScoreFactors;
}

export interface ScoreFactors {
  aiLikelihood: FactorScore;
  reviewDepth: FactorScore;
  testCoverage: FactorScore;
  codeAge: FactorScore;
  dependencyRisk: FactorScore;
  authorDiversity: FactorScore;
}

export interface FactorScore {
  score: number; // 0-100
  weight: number;
  details: string;
}

export interface ScanOptions {
  path: string;
  extensions?: string[];
}

export interface ReportOptions {
  format: 'json' | 'table' | 'html';
}

export interface DiffResult {
  file: string;
  before: number | null;
  after: number;
  delta: number;
}
