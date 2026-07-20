import type { Card } from '../helpers/deck';
import { cardValue } from '../helpers/deck';

export type HandEvaluation = {
  /** Best legal total (aces counted as 1 when needed). */
  total: number;
  /** True when at least one ace is still counted as 11. */
  soft: boolean;
  bust: boolean;
};

/**
 * Soft/hard blackjack totals: aces are 11 unless that busts, then 1.
 */
export const evaluateHand = (cards: Card[]): HandEvaluation => {
  let total = 0;
  let aces = 0;

  for (const card of cards) {
    const value = cardValue(card);
    total += value;
    if (card.face === 'A') aces += 1;
  }

  let softAces = aces;
  while (total > 21 && softAces > 0) {
    total -= 10;
    softAces -= 1;
  }

  return {
    total,
    soft: softAces > 0 && total <= 21,
    bust: total > 21,
  };
};

export const isBlackjack = (cards: Card[]): boolean =>
  cards.length === 2 && evaluateHand(cards).total === 21;

export const isBust = (cards: Card[]): boolean => evaluateHand(cards).bust;
