// AI-generated code likelihood detection (heuristic)

import { FactorScore } from '../types.js';

const AI_COMMENT_PATTERNS = [
  /\/\/\s*generated\s+by/i,
  /\/\/\s*auto-?generated/i,
  /\/\*\*?\s*@generated/i,
  /\/\/\s*copilot/i,
  /\/\/\s*chatgpt/i,
  /\/\/\s*claude/i,
  /\/\/\s*AI\s+generated/i,
  /#\s*generated\s+by/i,
  /#\s*auto-?generated/i,
];

const AI_STRUCTURAL_SIGNALS = [
  // Overly verbose JSDoc on trivial functions
  /\/\*\*\s*\n\s*\*\s*@param\s+\w+\s+-?\s*The\s+\w+/,
  // "This function" / "This method" style comments
  /\/\/\s*This\s+(function|method|class)\s/,
  // Excessive inline comments explaining obvious code
  /\/\/\s*(increment|decrement|return|initialize|set|get)\s+the\s/i,
];

export function scoreAiLikelihood(content: string): FactorScore {
  let signals = 0;
  const lines = content.split('\n');
  const details: string[] = [];

  // Check explicit AI markers
  for (const pattern of AI_COMMENT_PATTERNS) {
    if (pattern.test(content)) {
      signals += 3;
      details.push('AI generation marker found');
      break;
    }
  }

  // Structural signals
  for (const pattern of AI_STRUCTURAL_SIGNALS) {
    if (pattern.test(content)) {
      signals += 1;
    }
  }

  // Comment-to-code ratio (AI tends to over-comment)
  const commentLines = lines.filter(l => /^\s*(\/\/|#|\*|\/\*)/.test(l)).length;
  const codeLines = lines.filter(l => l.trim().length > 0 && !/^\s*(\/\/|#|\*|\/\*)/.test(l)).length;
  const commentRatio = codeLines > 0 ? commentLines / codeLines : 0;
  if (commentRatio > 0.5) {
    signals += 1;
    details.push(`High comment ratio: ${(commentRatio * 100).toFixed(0)}%`);
  }

  // Uniform naming (AI tends to use very consistent patterns)
  const funcNames = [...content.matchAll(/(?:function|const|let|var)\s+([a-zA-Z_]\w*)/g)].map(m => m[1]);
  if (funcNames.length > 5) {
    const camelCase = funcNames.filter(n => /^[a-z][a-zA-Z]*$/.test(n));
    if (camelCase.length === funcNames.length) {
      signals += 0.5;
    }
  }

  // Score: lower AI likelihood = higher trust
  const aiScore = Math.min(signals * 15, 100);
  const trustScore = Math.max(0, 100 - aiScore);

  return {
    score: Math.round(trustScore),
    weight: 0.15,
    details: details.length > 0 ? details.join('; ') : 'No AI signals detected',
  };
}
