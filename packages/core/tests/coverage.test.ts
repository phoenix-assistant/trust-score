import { describe, it, expect } from 'vitest';
import { parseLcov, parseCobertura } from '../src/coverage.js';

describe('Coverage Parser', () => {
  it('should parse LCOV format', () => {
    const lcov = `SF:src/index.ts
LF:20
LH:15
end_of_record
SF:src/utils.ts
LF:10
LH:10
end_of_record
`;
    const result = parseLcov(lcov);
    expect(result.overall).toBe(83.33333333333334);
    expect(result.files.size).toBe(2);
    expect(result.files.get('src/index.ts')).toBe(75);
    expect(result.files.get('src/utils.ts')).toBe(100);
  });

  it('should parse Cobertura XML format', () => {
    const xml = `<?xml version="1.0" ?>
<coverage line-rate="0.85" branch-rate="0.75">
  <packages>
    <package>
      <classes>
        <class filename="src/index.ts" line-rate="0.80" />
        <class filename="src/utils.ts" line-rate="0.90" />
      </classes>
    </package>
  </packages>
</coverage>`;
    const result = parseCobertura(xml);
    expect(result.overall).toBe(85);
    expect(result.files.get('src/index.ts')).toBe(80);
    expect(result.files.get('src/utils.ts')).toBe(90);
  });
});
