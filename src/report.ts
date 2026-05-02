// Report formatters

import chalk from 'chalk';
import Table from 'cli-table3';
import { FileScore } from './types.js';

export function formatTable(scores: FileScore[]): string {
  const table = new Table({
    head: [
      chalk.bold('File'),
      chalk.bold('Score'),
      chalk.bold('AI'),
      chalk.bold('Review'),
      chalk.bold('Tests'),
      chalk.bold('Age'),
      chalk.bold('Deps'),
      chalk.bold('Authors'),
    ],
    colWidths: [40, 8, 6, 8, 7, 6, 6, 9],
  });

  for (const s of scores) {
    table.push([
      s.file.length > 38 ? '…' + s.file.slice(-37) : s.file,
      colorScore(s.overall),
      String(s.factors.aiLikelihood.score),
      String(s.factors.reviewDepth.score),
      String(s.factors.testCoverage.score),
      String(s.factors.codeAge.score),
      String(s.factors.dependencyRisk.score),
      String(s.factors.authorDiversity.score),
    ]);
  }

  return table.toString();
}

export function formatJson(scores: FileScore[]): string {
  return JSON.stringify(scores, null, 2);
}

export function formatHtml(scores: FileScore[]): string {
  const rows = scores.map(s => `
    <tr>
      <td>${s.file}</td>
      <td class="score ${scoreClass(s.overall)}">${s.overall}</td>
      <td>${s.factors.aiLikelihood.score}</td>
      <td>${s.factors.reviewDepth.score}</td>
      <td>${s.factors.testCoverage.score}</td>
      <td>${s.factors.codeAge.score}</td>
      <td>${s.factors.dependencyRisk.score}</td>
      <td>${s.factors.authorDiversity.score}</td>
    </tr>`).join('\n');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><title>Trust Score Report</title>
<style>
  body { font-family: -apple-system, sans-serif; margin: 2rem; background: #0d1117; color: #c9d1d9; }
  table { border-collapse: collapse; width: 100%; }
  th, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #21262d; }
  th { background: #161b22; color: #58a6ff; }
  .high { color: #3fb950; font-weight: bold; }
  .medium { color: #d29922; font-weight: bold; }
  .low { color: #f85149; font-weight: bold; }
  .score { font-size: 1.1em; }
</style></head><body>
<h1>🔒 Trust Score Report</h1>
<p>Generated: ${new Date().toISOString()}</p>
<table>
  <thead><tr><th>File</th><th>Score</th><th>AI</th><th>Review</th><th>Tests</th><th>Age</th><th>Deps</th><th>Authors</th></tr></thead>
  <tbody>${rows}</tbody>
</table>
</body></html>`;
}

function colorScore(score: number): string {
  if (score >= 70) return chalk.green.bold(String(score));
  if (score >= 40) return chalk.yellow.bold(String(score));
  return chalk.red.bold(String(score));
}

function scoreClass(score: number): string {
  if (score >= 70) return 'high';
  if (score >= 40) return 'medium';
  return 'low';
}
