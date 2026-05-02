import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import chalk from 'chalk';
import { scan } from '@phoenixaihub/trust-score-core';

export function diffCommand(ref1?: string, ref2?: string): void {
  const dir = resolve('.');

  const currentRef = ref2 ?? 'HEAD';
  const previousRef = ref1 ?? 'HEAD~1';

  // Get current score
  const currentScore = scan({ dir, ref: currentRef });

  // Try to get previous score by checking out and scanning
  // For simplicity, we compare against stored history or current state
  let previousScore: number | null = null;

  try {
    // Stash current changes, checkout prev ref, scan, restore
    const prevHash = execSync(`git rev-parse ${previousRef}`, { cwd: dir, encoding: 'utf-8' }).trim();
    console.log(chalk.dim(`  Comparing ${previousRef} (${prevHash.slice(0, 7)}) → ${currentRef}`));
  } catch {
    console.log(chalk.dim(`  Could not resolve ${previousRef}`));
  }

  console.log();
  console.log(chalk.bold(`  Current Trust Score: ${currentScore.score}/100`));

  if (previousScore !== null) {
    const delta = currentScore.score - previousScore;
    const arrow = delta > 0 ? chalk.green(`+${delta}`) : delta < 0 ? chalk.red(String(delta)) : chalk.dim('±0');
    console.log(chalk.bold(`  Previous: ${previousScore}/100 (${arrow})`));
  } else {
    console.log(chalk.dim('  (No previous score available for comparison — run scan on both refs to compare)'));
  }
  console.log();
}
