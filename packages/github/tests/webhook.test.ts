import { describe, it, expect } from 'vitest';
import { formatPRComment } from '../src/webhook.js';
import type { TrustScore } from '@phoenixaihub/trust-score-core';

describe('GitHub Webhook', () => {
  it('should format PR comment with scores table', () => {
    const result: TrustScore = {
      score: 75,
      timestamp: '2026-05-02T00:00:00.000Z',
      files: [
        {
          path: 'src/index.ts',
          score: 80,
          signals: {
            aiDetection: { score: 85, weight: 0.25, weightedScore: 21.25, details: {} },
            reviewDepth: { score: 70, weight: 0.20, weightedScore: 14, details: {} },
            testCoverage: { score: 90, weight: 0.25, weightedScore: 22.5, details: {} },
            dependencyHealth: { score: 60, weight: 0.15, weightedScore: 9, details: {} },
            codeComplexity: { score: 75, weight: 0.15, weightedScore: 11.25, details: {} },
          },
        },
      ],
    };

    const comment = formatPRComment(result);
    expect(comment).toContain('Trust Score: 75/100');
    expect(comment).toContain('src/index.ts');
    expect(comment).toContain('| File |');
  });
});
