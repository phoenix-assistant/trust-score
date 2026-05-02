import { describe, it, expect } from 'vitest';
import { detectAiGeneration } from '../src/ai-detector.js';

describe('AI Detection', () => {
  it('should return a score for normal code', () => {
    const source = `
function calculateTotal(items) {
  let total = 0;
  for (const item of items) {
    total += item.price * item.quantity;
  }
  return total;
}
`;
    const result = detectAiGeneration(source);
    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });

  it('should flag highly generic AI-like code', () => {
    const source = `
// This function processes the data and returns the result
function processData(data) {
  // Initialize the result variable
  const result = [];
  // Iterate over the input data
  for (const item of data) {
    // Process each item
    const value = item.value;
    // Add the processed value to the result
    result.push(value);
  }
  // Return the final result
  return result;
}

// This function validates the input
function validateInput(input) {
  // Check if the input is valid
  if (!input) {
    // Return false if the input is invalid
    return false;
  }
  // Return true if the input is valid
  return true;
}
`;
    const result = detectAiGeneration(source);
    // AI-like code should have lower trust score
    expect(result.score).toBeLessThan(85);
    expect(result.details).toHaveProperty('aiLikelihood');
  });

  it('should handle empty source', () => {
    const result = detectAiGeneration('');
    expect(result.score).toBe(50);
  });
});
