import { describe, it, expect } from 'vitest';
import { formatJson, formatHtml, formatTable } from '../src/report.js';
import { FileScore } from '../src/types.js';

const mockScores: FileScore[] = [
  {
    file: 'src/index.ts',
    overall: 75,
    factors: {
      aiLikelihood: { score: 90, weight: 0.15, details: 'Clean' },
      reviewDepth: { score: 60, weight: 0.2, details: '5 commits' },
      testCoverage: { score: 70, weight: 0.15, details: 'Has tests' },
      codeAge: { score: 80, weight: 0.15, details: 'Old' },
      dependencyRisk: { score: 75, weight: 0.15, details: 'OK' },
      authorDiversity: { score: 60, weight: 0.2, details: '2 authors' },
    },
  },
  {
    file: 'src/bad.ts',
    overall: 25,
    factors: {
      aiLikelihood: { score: 20, weight: 0.15, details: 'AI markers' },
      reviewDepth: { score: 10, weight: 0.2, details: 'No reviews' },
      testCoverage: { score: 20, weight: 0.15, details: 'No tests' },
      codeAge: { score: 30, weight: 0.15, details: 'New' },
      dependencyRisk: { score: 40, weight: 0.15, details: 'Risky' },
      authorDiversity: { score: 30, weight: 0.2, details: '1 author' },
    },
  },
];

describe('Report Formatters', () => {
  it('formatJson returns valid JSON', () => {
    const json = formatJson(mockScores);
    const parsed = JSON.parse(json);
    expect(parsed).toHaveLength(2);
    expect(parsed[0].file).toBe('src/index.ts');
    expect(parsed[0].overall).toBe(75);
  });

  it('formatHtml returns HTML with table', () => {
    const html = formatHtml(mockScores);
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('src/index.ts');
    expect(html).toContain('src/bad.ts');
    expect(html).toContain('Trust Score Report');
  });

  it('formatTable returns string output', () => {
    const table = formatTable(mockScores);
    expect(typeof table).toBe('string');
    expect(table.length).toBeGreaterThan(0);
  });

  it('formatHtml applies correct CSS classes', () => {
    const html = formatHtml(mockScores);
    expect(html).toContain('class="score high"');
    expect(html).toContain('class="score low"');
  });
});
