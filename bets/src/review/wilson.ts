// Copyright 2026 Derek Choy. Licensed under the Apache License, Version 2.0.

/** 95% Wilson score interval for a proportion. */
export function wilson(p: number, n: number, z = 1.96): [number, number] {
  const denom = 1 + (z * z) / n;
  const centre = p + (z * z) / (2 * n);
  const half = z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n));
  return [Math.max(0, (centre - half) / denom), Math.min(1, (centre + half) / denom)];
}
