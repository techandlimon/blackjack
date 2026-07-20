import type { ChartCode, DealerUpKey } from './types';
import { DEALER_UP_KEYS } from './types';

/** Build a row keyed by dealer upcard 2..10,A(11). */
const row = (codes: ChartCode[]): Record<DealerUpKey, ChartCode> => {
  if (codes.length !== 10) {
    throw new Error('Strategy row must have 10 dealer columns');
  }
  return Object.fromEntries(
    DEALER_UP_KEYS.map((up, index) => [up, codes[index]]),
  ) as Record<DealerUpKey, ChartCode>;
};

/**
 * Hard totals — multi-deck H17.
 * Keys are hard totals 5–21.
 */
export const HARD_CHART: Record<number, Record<DealerUpKey, ChartCode>> = {
  5: row(['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H']),
  6: row(['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H']),
  7: row(['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H']),
  8: row(['H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H', 'H']),
  9: row(['H', 'D', 'D', 'D', 'D', 'H', 'H', 'H', 'H', 'H']),
  10: row(['D', 'D', 'D', 'D', 'D', 'D', 'D', 'D', 'H', 'H']),
  11: row(['D', 'D', 'D', 'D', 'D', 'D', 'D', 'D', 'D', 'D']),
  12: row(['H', 'H', 'S', 'S', 'S', 'H', 'H', 'H', 'H', 'H']),
  13: row(['S', 'S', 'S', 'S', 'S', 'H', 'H', 'H', 'H', 'H']),
  14: row(['S', 'S', 'S', 'S', 'S', 'H', 'H', 'H', 'H', 'H']),
  15: row(['S', 'S', 'S', 'S', 'S', 'H', 'H', 'H', 'Rh', 'H']),
  16: row(['S', 'S', 'S', 'S', 'S', 'H', 'H', 'Rh', 'Rh', 'Rh']),
  17: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']),
  18: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']),
  19: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']),
  20: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']),
  21: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']),
};

/**
 * Soft totals — multi-deck H17.
 * Keys are soft totals 13–21 (A,2 … A,9 / A,10).
 */
export const SOFT_CHART: Record<number, Record<DealerUpKey, ChartCode>> = {
  13: row(['H', 'H', 'H', 'D', 'D', 'H', 'H', 'H', 'H', 'H']), // A,2
  14: row(['H', 'H', 'H', 'D', 'D', 'H', 'H', 'H', 'H', 'H']), // A,3
  15: row(['H', 'H', 'D', 'D', 'D', 'H', 'H', 'H', 'H', 'H']), // A,4
  16: row(['H', 'H', 'D', 'D', 'D', 'H', 'H', 'H', 'H', 'H']), // A,5
  17: row(['H', 'D', 'D', 'D', 'D', 'H', 'H', 'H', 'H', 'H']), // A,6
  18: row(['Ds', 'Ds', 'Ds', 'Ds', 'Ds', 'S', 'S', 'H', 'H', 'H']), // A,7
  19: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']), // A,8
  20: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']), // A,9
  21: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']), // A,10
};

/**
 * Pairs — multi-deck H17, DAS.
 * Keys: 11 = aces, 10 = tens, 2–9 = pair rank.
 */
export const PAIR_CHART: Record<number, Record<DealerUpKey, ChartCode>> = {
  11: row(['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P']), // A,A
  10: row(['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S']), // 10s
  9: row(['P', 'P', 'P', 'P', 'P', 'S', 'P', 'P', 'S', 'S']),
  8: row(['P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P', 'P']),
  7: row(['P', 'P', 'P', 'P', 'P', 'P', 'H', 'H', 'H', 'H']),
  6: row(['P', 'P', 'P', 'P', 'P', 'H', 'H', 'H', 'H', 'H']),
  5: row(['D', 'D', 'D', 'D', 'D', 'D', 'D', 'D', 'H', 'H']),
  4: row(['H', 'H', 'H', 'P', 'P', 'H', 'H', 'H', 'H', 'H']),
  3: row(['P', 'P', 'P', 'P', 'P', 'P', 'H', 'H', 'H', 'H']),
  2: row(['P', 'P', 'P', 'P', 'P', 'P', 'H', 'H', 'H', 'H']),
};
