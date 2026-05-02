import { resolve } from 'node:path';
import { writeFileSync } from 'node:fs';
import chalk from 'chalk';
import { scan, ScoreStore } from '@phoenixaihub/trust-score-core';

function scoreColor(score: number): (text: string) => string {
  if (score >= 80) return chalk.green;
  if (score >= 60) return chalk.yellow;
  return chalk.red;
}

export function scanCommand(
  dir: string | undefined,
  options: { report?: boolean; coverage?: string; output?: string; json?: boolean },
): void {
  const targetDir = resolve(dir ?? '.');

  const result = scan({
    dir: targetDir,
    coverageReport: options.coverage,
  });

  // Save to history
  try {
    const store = new ScoreStore(resolve(targetDir, '.trust-score.db'));
    store.save(result);
    store.close();
  } catch {
    // Non-fatal if DB save fails
  }

  if (options.json) {
    const output = JSON.stringify(result, null, 2);
    if (options.output) {
      writeFileSync(options.output, output);
      console.log(`Results saved to ${options.output}`);
    } else {
      console.log(output);
    }
    return;
  }

  // Pretty output
  const color = scoreColor(result.score);
  console.log();
  console.log(chalk.bold(`  Trust Score: ${color(String(result.score))}/100`));
  console.log(chalk.dim(`  Files: ${result.files.length} | ${result.timestamp}`));
  console.log();

  if (options.report && result.files.length > 0) {
    // Sort by score ascending (worst first)
    const sorted = [...result.files].sort((a, b) => a.score - b.score);

    console.log(chalk.bold('  Per-file scores:'));
    console.log(chalk.dim('  ─'.repeat(35)));

    for (const file of sorted) {
      const fc = scoreColor(file.score);
      const bar = '█'.repeat(Math.round(file.score / 5)) + '░'.repeat(20 - Math.round(file.score / 5));
      console.log(`  ${fc(String(file.score).padStart(3))} ${chalk.dim(bar)} ${file.path}`);
    }
    console.log();

    // Signal breakdown for worst file
    if (sorted.length > 0) {
      const worst = sorted[0]!;
      console.log(chalk.bold(`  Signal breakdown for ${worst.path}:`));
      const s = worst.signals;
      console.log(`    AI Detection:      ${scoreColor(s.aiDetection.score)(String(s.aiDetection.score))} (weight: ${s.aiDetection.weight})`);
      console.log(`    Review Depth:      ${scoreColor(s.reviewDepth.score)(String(s.reviewDepth.score))} (weight: ${s.reviewDepth.weight})`);
      console.log(`    Test Coverage:     ${scoreColor(s.testCoverage.score)(String(s.testCoverage.score))} (weight: ${s.testCoverage.weight})`);
      console.log(`    Dep Health:        ${scoreColor(s.dependencyHealth.score)(String(s.dependencyHealth.score))} (weight: ${s.dependencyHealth.weight})`);
      console.log(`    Code Complexity:   ${scoreColor(s.codeComplexity.score)(String(s.codeComplexity.score))} (weight: ${s.codeComplexity.weight})`);
      console.log();
    }
  }

  if (options.output) {
    writeFileSync(options.output, JSON.stringify(result, null, 2));
    console.log(`  Results saved to ${options.output}`);
  }
}
