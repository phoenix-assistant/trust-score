#!/usr/bin/env node

import { Command } from 'commander';
import { resolve, extname } from 'node:path';
import { stat, writeFile } from 'node:fs/promises';
import chalk from 'chalk';
import { scanFile, scanDirectory, findRepoRoot } from './scanner.js';
import { formatTable, formatJson, formatHtml } from './report.js';
import { diffScores } from './diff.js';

const program = new Command();

program
  .name('trust-score')
  .description('Composite trust scoring for code files (0-100)')
  .version('0.1.0');

program
  .command('scan')
  .description('Score files or directories')
  .argument('<path>', 'File or directory to scan')
  .option('-e, --extensions <exts>', 'File extensions to include (comma-separated)', 'ts,tsx,js,jsx,py')
  .option('-f, --format <format>', 'Output format: table, json', 'table')
  .option('-o, --output <file>', 'Write output to file')
  .action(async (targetPath: string, opts: { extensions: string; format: string; output?: string }) => {
    const absPath = resolve(targetPath);
    const repoRoot = await findRepoRoot(absPath);
    const exts = opts.extensions.split(',').map(e => e.trim());

    const info = await stat(absPath);
    const scores = info.isDirectory()
      ? await scanDirectory(absPath, repoRoot, exts)
      : [await scanFile(absPath, repoRoot)];

    if (scores.length === 0) {
      console.log(chalk.yellow('No files found to scan.'));
      return;
    }

    let output: string;
    if (opts.format === 'json') {
      output = formatJson(scores);
    } else {
      output = formatTable(scores);
    }

    if (opts.output) {
      await writeFile(opts.output, opts.format === 'json' ? formatJson(scores) : formatHtml(scores));
      console.log(chalk.green(`Report written to ${opts.output}`));
    } else {
      console.log(output);
    }

    // Summary
    const avg = Math.round(scores.reduce((sum, s) => sum + s.overall, 0) / scores.length);
    const low = scores.filter(s => s.overall < 40).length;
    console.log(`\n${chalk.bold('Summary:')} ${scores.length} files, avg score: ${colorScore(avg)}, ${chalk.red(String(low))} below 40`);
  });

program
  .command('report')
  .description('Generate a full report')
  .argument('[path]', 'Directory to scan', '.')
  .option('-f, --format <format>', 'Output format: json, table, html', 'table')
  .option('-o, --output <file>', 'Write to file')
  .action(async (targetPath: string, opts: { format: string; output?: string }) => {
    const absPath = resolve(targetPath);
    const repoRoot = await findRepoRoot(absPath);
    const scores = await scanDirectory(absPath, repoRoot);

    let output: string;
    switch (opts.format) {
      case 'json': output = formatJson(scores); break;
      case 'html': output = formatHtml(scores); break;
      default: output = formatTable(scores);
    }

    if (opts.output) {
      await writeFile(opts.output, output);
      console.log(chalk.green(`Report written to ${opts.output}`));
    } else {
      console.log(output);
    }
  });

program
  .command('ci')
  .description('CI gate — fail if any file below threshold')
  .argument('[path]', 'Directory to scan', '.')
  .option('-t, --threshold <score>', 'Minimum trust score', '60')
  .action(async (targetPath: string, opts: { threshold: string }) => {
    const absPath = resolve(targetPath);
    const repoRoot = await findRepoRoot(absPath);
    const threshold = parseInt(opts.threshold, 10);
    const scores = await scanDirectory(absPath, repoRoot);

    const failing = scores.filter(s => s.overall < threshold);

    if (failing.length > 0) {
      console.log(chalk.red.bold(`❌ ${failing.length} file(s) below threshold (${threshold}):\n`));
      console.log(formatTable(failing));
      process.exit(1);
    } else {
      console.log(chalk.green.bold(`✅ All ${scores.length} files pass threshold (${threshold})`));
    }
  });

program
  .command('diff')
  .description('Show trust score changes for modified files')
  .argument('[ref]', 'Git ref to diff against', 'HEAD~1')
  .action(async (ref: string) => {
    const results = await diffScores(ref);

    if (results.length === 0) {
      console.log(chalk.yellow('No changed files found.'));
      return;
    }

    for (const r of results) {
      const icon = r.after >= 70 ? '🟢' : r.after >= 40 ? '🟡' : '🔴';
      console.log(`${icon} ${r.file}: ${r.after}`);
    }
  });

function colorScore(score: number): string {
  if (score >= 70) return chalk.green.bold(String(score));
  if (score >= 40) return chalk.yellow.bold(String(score));
  return chalk.red.bold(String(score));
}

program.parse();
