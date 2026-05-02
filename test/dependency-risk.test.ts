import { describe, it, expect } from 'vitest';
import { scoreDependencyRisk } from '../src/factors/dependency-risk.js';
import { join } from 'node:path';

describe('Dependency Risk', () => {
  it('flags eval usage', async () => {
    const code = 'const result = eval("1+1");';
    const result = await scoreDependencyRisk(code, '/tmp/test.ts', '/tmp');
    expect(result.score).toBeLessThan(80);
    expect(result.details).toContain('eval');
  });

  it('flags child_process', async () => {
    const code = 'import { exec } from "child_process";';
    const result = await scoreDependencyRisk(code, '/tmp/test.ts', '/tmp');
    expect(result.score).toBeLessThan(80);
  });

  it('scores clean code well', async () => {
    const code = 'export const add = (a: number, b: number) => a + b;';
    const result = await scoreDependencyRisk(code, '/tmp/test.ts', '/tmp');
    expect(result.score).toBeGreaterThanOrEqual(70);
  });
});
