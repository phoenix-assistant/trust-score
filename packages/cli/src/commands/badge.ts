import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import { scan } from '@phoenixaihub/trust-score-core';

function generateBadgeSvg(score: number): string {
  const color = score >= 80 ? '#4c1' : score >= 60 ? '#dfb317' : '#e05d44';
  const label = 'trust score';
  const value = `${score}/100`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="20" role="img" aria-label="${label}: ${value}">
  <title>${label}: ${value}</title>
  <linearGradient id="s" x2="0" y2="100%">
    <stop offset="0" stop-color="#bbb" stop-opacity=".1"/>
    <stop offset="1" stop-opacity=".1"/>
  </linearGradient>
  <clipPath id="r">
    <rect width="140" height="20" rx="3" fill="#fff"/>
  </clipPath>
  <g clip-path="url(#r)">
    <rect width="80" height="20" fill="#555"/>
    <rect x="80" width="60" height="20" fill="${color}"/>
    <rect width="140" height="20" fill="url(#s)"/>
  </g>
  <g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" text-rendering="geometricPrecision" font-size="11">
    <text aria-hidden="true" x="40" y="15" fill="#010101" fill-opacity=".3">${label}</text>
    <text x="40" y="14">${label}</text>
    <text aria-hidden="true" x="110" y="15" fill="#010101" fill-opacity=".3">${value}</text>
    <text x="110" y="14">${value}</text>
  </g>
</svg>`;
}

export function badgeCommand(options: { output: string }): void {
  const dir = resolve('.');
  const result = scan({ dir });
  const svg = generateBadgeSvg(result.score);

  writeFileSync(options.output, svg);
  console.log(`Badge saved to ${options.output} (score: ${result.score}/100)`);
}
