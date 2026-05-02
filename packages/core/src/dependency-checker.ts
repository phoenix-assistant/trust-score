/**
 * Dependency vulnerability checker.
 * Reads package-lock.json/requirements.txt and checks against local advisory DB.
 */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import type { SignalResult, Advisory } from './types.js';

interface DependencyInfo {
  name: string;
  version: string;
}

/**
 * Parse package-lock.json for dependencies
 */
function parsePackageLock(lockPath: string): DependencyInfo[] {
  const content = JSON.parse(readFileSync(lockPath, 'utf-8'));
  const deps: DependencyInfo[] = [];

  // v3 format (npm 7+)
  if (content.packages) {
    for (const [key, val] of Object.entries(content.packages)) {
      if (key === '') continue;
      const name = key.replace(/^node_modules\//, '');
      deps.push({ name, version: (val as { version?: string }).version ?? 'unknown' });
    }
  }
  // v1/v2 format
  else if (content.dependencies) {
    for (const [name, val] of Object.entries(content.dependencies)) {
      deps.push({ name, version: (val as { version?: string }).version ?? 'unknown' });
    }
  }

  return deps;
}

/**
 * Parse requirements.txt for Python dependencies
 */
function parseRequirementsTxt(reqPath: string): DependencyInfo[] {
  const content = readFileSync(reqPath, 'utf-8');
  return content.split('\n')
    .map(l => l.trim())
    .filter(l => l && !l.startsWith('#') && !l.startsWith('-'))
    .map(l => {
      const match = l.match(/^([a-zA-Z0-9_-]+)\s*[=<>!~]+\s*(.+)$/);
      if (match) return { name: match[1]!, version: match[2]! };
      return { name: l.split('[')[0]!.trim(), version: 'unknown' };
    });
}

/**
 * Load local advisory database.
 * Expected format: JSON array of Advisory objects in .trust-score/advisories.json
 */
function loadAdvisories(dir: string): Advisory[] {
  const paths = [
    join(dir, '.trust-score', 'advisories.json'),
    join(dir, 'advisories.json'),
  ];

  for (const p of paths) {
    if (existsSync(p)) {
      try {
        return JSON.parse(readFileSync(p, 'utf-8')) as Advisory[];
      } catch {
        continue;
      }
    }
  }

  return [];
}

/**
 * Check dependencies for known vulnerabilities.
 * Score 0-100 where 100 = no known vulnerabilities.
 */
export function checkDependencies(dir: string): SignalResult {
  // Find dependency files
  const lockPath = join(dir, 'package-lock.json');
  const reqPath = join(dir, 'requirements.txt');

  let deps: DependencyInfo[] = [];
  let source = 'none';

  if (existsSync(lockPath)) {
    deps = parsePackageLock(lockPath);
    source = 'package-lock.json';
  } else if (existsSync(reqPath)) {
    deps = parseRequirementsTxt(reqPath);
    source = 'requirements.txt';
  }

  if (deps.length === 0) {
    return {
      score: 70,
      weight: 0,
      weightedScore: 0,
      details: { reason: 'no dependency manifest found', source },
    };
  }

  const advisories = loadAdvisories(dir);
  const vulnerabilities: Array<{ dep: string; advisory: Advisory }> = [];

  for (const dep of deps) {
    for (const adv of advisories) {
      if (adv.package.toLowerCase() === dep.name.toLowerCase()) {
        vulnerabilities.push({ dep: `${dep.name}@${dep.version}`, advisory: adv });
      }
    }
  }

  // Score based on vulnerability count and severity
  let penalty = 0;
  for (const vuln of vulnerabilities) {
    switch (vuln.advisory.severity) {
      case 'critical': penalty += 30; break;
      case 'high': penalty += 20; break;
      case 'medium': penalty += 10; break;
      case 'low': penalty += 5; break;
    }
  }

  const score = Math.max(0, 100 - penalty);

  return {
    score,
    weight: 0,
    weightedScore: 0,
    details: {
      source,
      totalDependencies: deps.length,
      vulnerabilities: vulnerabilities.map(v => ({
        package: v.dep,
        severity: v.advisory.severity,
        title: v.advisory.title,
      })),
      vulnerabilityCount: vulnerabilities.length,
    },
  };
}
