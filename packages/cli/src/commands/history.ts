import { resolve } from 'node:path';
import chalk from 'chalk';
import { ScoreStore } from '@phoenixaihub/trust-score-core';

export function historyCommand(options: { limit: string }): void {
  const dir = resolve('.');
  const limit = parseInt(options.limit, 10);

  let store: ScoreStore;
  try {
    store = new ScoreStore(resolve(dir, '.trust-score.db'));
  } catch {
    console.log(chalk.dim('No score history found. Run `trust-score scan` first.'));
    return;
  }

  const history = store.getHistory(limit);
  store.close();

  if (history.length === 0) {
    console.log(chalk.dim('No score history found. Run `trust-score scan` first.'));
    return;
  }

  console.log();
  console.log(chalk.bold('  Trust Score History'));
  console.log(chalk.dim('  ─'.repeat(30)));

  for (const entry of history) {
    const color = entry.score >= 80 ? chalk.green : entry.score >= 60 ? chalk.yellow : chalk.red;
    const ref = entry.ref ? chalk.dim(` (${entry.ref})`) : '';
    const date = new Date(entry.timestamp).toLocaleDateString();
    const bar = '█'.repeat(Math.round(entry.score / 5)) + '░'.repeat(20 - Math.round(entry.score / 5));
    console.log(`  ${chalk.dim(date)} ${color(String(entry.score).padStart(3))} ${chalk.dim(bar)}${ref}`);
  }
  console.log();
}
