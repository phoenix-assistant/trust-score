import { describe, it, expect } from 'vitest';
import { analyzeComplexity } from '../src/complexity.js';

describe('Complexity Analyzer', () => {
  it('should score simple code highly', () => {
    const source = `
function add(a, b) {
  return a + b;
}
`;
    const result = analyzeComplexity(source);
    expect(result.score).toBeGreaterThanOrEqual(60);
  });

  it('should penalize deeply nested code', () => {
    const source = `
function complex(data) {
  if (data) {
    for (const item of data) {
      if (item.active) {
        for (const sub of item.children) {
          if (sub.valid) {
            switch (sub.type) {
              case 'a':
                if (sub.value > 0) {
                  try {
                    process(sub);
                  } catch (e) {
                    if (e instanceof Error) {
                      log(e);
                    }
                  }
                }
                break;
            }
          }
        }
      }
    }
  }
}
`;
    const result = analyzeComplexity(source);
    expect(result.score).toBeLessThan(80);
  });

  it('should handle empty source', () => {
    const result = analyzeComplexity('');
    expect(result.score).toBe(50);
  });
});
