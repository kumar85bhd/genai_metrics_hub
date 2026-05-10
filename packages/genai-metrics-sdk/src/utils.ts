export function calculateGrowth(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return parseFloat((((current - previous) / previous) * 100).toFixed(2));
}

export function safeDivision(numerator: number, denominator: number, fallback: number = 0): number {
  if (denominator === 0) return fallback;
  return numerator / denominator;
}
