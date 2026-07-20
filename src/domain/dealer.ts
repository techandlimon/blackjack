import type { Card } from '../helpers/deck';
import { evaluateHand } from './hand';

/** v1 table rule: dealer hits soft 17 (H17). */
export const shouldDealerHit = (hand: Card[]): boolean => {
  const { total, soft, bust } = evaluateHand(hand);
  if (bust) return false;
  if (total < 17) return true;
  if (total === 17 && soft) return true;
  return false;
};

/**
 * Draw until dealer stands under H17.
 * Returns the final hand and how many cards were taken from the shoe.
 */
export const playDealerHand = (
  hand: Card[],
  draw: () => Card,
): { hand: Card[]; cardsDrawn: number } => {
  let current = [...hand];
  let cardsDrawn = 0;

  while (shouldDealerHit(current)) {
    current = [...current, draw()];
    cardsDrawn += 1;
  }

  return { hand: current, cardsDrawn };
};
