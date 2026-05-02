#!/usr/bin/env node

import { Command } from 'commander';
import { scanCommand } from './commands/scan.js';
import { diffCommand } from './commands/diff.js';
import { badgeCommand } from './commands/badge.js';
import { ciCommand } from './commands/ci.js';
import { historyCommand } from './commands/history.js';

const program = new Command();

program
  .name('trust-score')
  .description('Composite trust scoring for code')
  .version('0.1.0');

program
  .command('scan [dir]')
  .description('Scan directory and compute trust scores')
  .option('-r, --report', 'Output detailed report')
  .option('-c, --coverage <path>', 'Path to coverage report (lcov or cobertura)')
  .option('-o, --output <path>', 'Save results to JSON file')
  .option('--json', 'Output as JSON')
  .action(scanCommand);

program
  .command('diff [ref1] [ref2]')
  .description('Compare trust scores between git refs')
  .action(diffCommand);

program
  .command('badge')
  .description('Generate SVG trust score badge')
  .option('-o, --output <path>', 'Output file path', 'trust-score-badge.svg')
  .action(badgeCommand);

program
  .command('ci')
  .description('CI mode — exit 1 if score below threshold')
  .option('-t, --threshold <score>', 'Minimum trust score', '60')
  .action(ciCommand);

program
  .command('history')
  .description('Show trust score trend over time')
  .option('-n, --limit <count>', 'Number of entries', '20')
  .action(historyCommand);

program.parse();
