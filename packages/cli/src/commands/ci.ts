import { resolve } from 'node:path';
import chalk from 'chalk';
import { scan, ScoreStore } from '@phoenixaihub/trust-score-core';

export function ciCommand(options: { threshold: string }): void {
  const dir = resolve('.');
  const threshold = parseInt(options.threshold, 10);

  const result = scan({ dir });

  // Save to history
  try {
    const store = new ScoreStore(resolve(dir, '.trust-score.db'));
    store.save(result);
    store.close();
  } catch {
    // Non-fatal
  }

  console.log(`Trust Score: ${result.score}/100 (threshold: ${threshold})`);

  if (result.score < threshold) {
    console.log(chalk.red(`FAIL: Score ${result.score} is below threshold ${threshold}`));

    // Show worst files
    const worst = [...result.files].sort((a, b) => a.score - b.score).slice(0, 5);
    if (worst.length > 0) {
      console.log(chalk.dim('\nLowest scoring files:'));
      for (const f of worst) {
        console.log(chalk.dim(`  ${f.score} ${f.path}`));
      }
    }

    process.exit(1);
  }

  console.log(chalk.green('PASS'));
}
