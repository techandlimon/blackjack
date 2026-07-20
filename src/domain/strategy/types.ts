/**
 * The Book — multi-deck basic strategy for v1 table rules:
 * - Dealer hits soft 17 (H17)
 * - Double after split allowed (DAS)
 * - No surrender in play yet (Rh/Rs fall back to Hit/Stand)
 * - Blackjack pays 3:2
 */

export type DealerUpKey = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** 11 = Ace upcard */
export const DEALER_UP_KEYS: DealerUpKey[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

export type ChartCode =
  | 'H' // Hit
  | 'S' // Stand
  | 'D' // Double else Hit
  | 'Ds' // Double else Stand
  | 'P' // Split
  | 'Rh' // Surrender else Hit
  | 'Rs'; // Surrender else Stand

export type BookAction = 'hit' | 'stand' | 'double' | 'split' | 'surrender';

export type HandType = 'hard' | 'soft' | 'pair';

export type Confidence = 'high' | 'medium' | 'low';

export type BookRules = {
  /** Dealer hits soft 17 */
  hitSoft17: boolean;
  /** Double after split allowed */
  doubleAfterSplit: boolean;
  /** Late surrender available at the table */
  allowSurrender: boolean;
};

export const DEFAULT_BOOK_RULES: BookRules = {
  hitSoft17: true,
  doubleAfterSplit: true,
  allowSurrender: false,
};

export type BookAdvice = {
  action: BookAction;
  chartCode: ChartCode;
  handType: HandType;
  playerLabel: string;
  dealerUp: DealerUpKey;
  confidence: Confidence;
  reason: string;
  recommendedWinRate?: number;
  alternate?: {
    action: BookAction;
    label: string;
    winRate?: number;
  };
};

export type BookOptions = {
  rules?: Partial<BookRules>;
  canDouble?: boolean;
  canSplit?: boolean;
};
