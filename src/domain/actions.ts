import type { Card } from '../helpers/deck';
import { cardValue } from '../helpers/deck';

export type PlayerHand = {
  cards: Card[];
  bet: number;
  done: boolean;
  doubled: boolean;
  fromSplit: boolean;
  /** Split aces typically receive one card only. */
  splitAces: boolean;
};

export const isPair = (cards: Card[]): boolean =>
  cards.length === 2 && cards[0].face === cards[1].face;

export const canDouble = (hand: PlayerHand, bankroll: number): boolean =>
  !hand.done &&
  hand.cards.length === 2 &&
  !hand.splitAces &&
  bankroll >= hand.bet;

export const canSplit = (
  hand: PlayerHand,
  handCount: number,
  bankroll: number,
): boolean =>
  handCount === 1 &&
  !hand.done &&
  isPair(hand.cards) &&
  bankroll >= hand.bet;

export const canOfferInsurance = (dealerUpcard: Card | undefined, handActive: boolean): boolean =>
  handActive && dealerUpcard?.face === 'A';

export const createPlayerHand = (
  cards: Card[],
  bet: number,
  options: Partial<Pick<PlayerHand, 'fromSplit' | 'splitAces' | 'done' | 'doubled'>> = {},
): PlayerHand => ({
  cards,
  bet,
  done: options.done ?? false,
  doubled: options.doubled ?? false,
  fromSplit: options.fromSplit ?? false,
  splitAces: options.splitAces ?? false,
});

/** Ten-value faces share the same rank for pairing (already same face for 10s). */
export const pairRank = (card: Card): number => cardValue(card);
