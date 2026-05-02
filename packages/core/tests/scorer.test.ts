import { describe, it, expect } from 'vitest';
import { scan } from '../src/scorer.js';
import { resolve } from 'node:path';

describe('Scorer', () => {
  it('should scan the core package itself', () => {
    const result = scan({ dir: resolve(__dirname, '..', 'src') });
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(result.files.length).toBeGreaterThan(0);
    expect(result.timestamp).toBeTruthy();
  });

  it('should include signal breakdown per file', () => {
    const result = scan({ dir: resolve(__dirname, '..', 'src') });
    for (const file of result.files) {
      expect(file.signals).toHaveProperty('aiDetection');
      expect(file.signals).toHaveProperty('reviewDepth');
      expect(file.signals).toHaveProperty('testCoverage');
      expect(file.signals).toHaveProperty('dependencyHealth');
      expect(file.signals).toHaveProperty('codeComplexity');
    }
  });
});
