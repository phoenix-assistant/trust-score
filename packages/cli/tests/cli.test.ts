import { describe, it, expect } from 'vitest';

describe('CLI', () => {
  it('should export scan command', async () => {
    const mod = await import('../src/commands/scan.js');
    expect(typeof mod.scanCommand).toBe('function');
  });

  it('should export ci command', async () => {
    const mod = await import('../src/commands/ci.js');
    expect(typeof mod.ciCommand).toBe('function');
  });
});
