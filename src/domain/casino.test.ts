import { describe, expect, it } from 'vitest';
import type { Card } from '../helpers/deck';
import {
  canDouble,
  canOfferInsurance,
  canSplit,
  createPlayerHand,
  isPair,
} from './actions';
import {
  insuranceBetAmount,
  insurancePayout,
  payoutForOutcome,
} from './betting';
import { createShoe, ensureShoe, needsReshuffle, remainingCards } from './shoe';
import { settleHand } from './settle';

const c = (face: Card['face'], suit: Card['suit'] = 'spade'): Card => ({ face, suit });

describe('betting', () => {
  it('pays blackjack 3:2', () => {
    expect(payoutForOutcome('player_blackjack', 10)).toBe(25);
  });

  it('pays even money wins and returns stake on push', () => {
    expect(payoutForOutcome('player_win', 10)).toBe(20);
    expect(payoutForOutcome('push', 10)).toBe(10);
    expect(payoutForOutcome('player_bust', 10)).toBe(0);
  });

  it('pays insurance 2:1', () => {
    expect(insuranceBetAmount(25)).toBe(12);
    expect(insurancePayout(10, true)).toBe(30);
    expect(insurancePayout(10, false)).toBe(0);
  });
});

describe('actions', () => {
  it('detects pairs by face', () => {
    expect(isPair([c('8'), c('8', 'heart')])).toBe(true);
    expect(isPair([c('8'), c('7')])).toBe(false);
  });

  it('allows double on two-card hands with bankroll', () => {
    const hand = createPlayerHand([c('5'), c('6')], 25);
    expect(canDouble(hand, 25)).toBe(true);
    expect(canDouble(hand, 10)).toBe(false);
    expect(canDouble({ ...hand, cards: [c('5'), c('6'), c('2')] }, 100)).toBe(false);
  });

  it('allows one split when bankroll covers', () => {
    const hand = createPlayerHand([c('8'), c('8', 'heart')], 25);
    expect(canSplit(hand, 1, 25)).toBe(true);
    expect(canSplit(hand, 2, 100)).toBe(false);
  });

  it('offers insurance on dealer ace', () => {
    expect(canOfferInsurance(c('A'), true)).toBe(true);
    expect(canOfferInsurance(c('K'), true)).toBe(false);
  });
});

describe('multi-deck shoe', () => {
  it('builds a 6-deck shoe', () => {
    const shoe = createShoe(6);
    expect(shoe.cards).toHaveLength(52 * 6);
    expect(shoe.deckCount).toBe(6);
  });

  it('reshuffles when past penetration', () => {
    const shoe = createShoe(1);
    const spent = { ...shoe, nextIndex: shoe.penetrationLimit };
    expect(needsReshuffle(spent)).toBe(true);
    const fresh = ensureShoe(spent);
    expect(fresh.nextIndex).toBe(0);
    expect(remainingCards(fresh)).toBe(52);
  });
});

describe('settle split hands', () => {
  it('does not pay blackjack on split Ace+10', () => {
    const result = settleHand([c('A'), c('K')], [c('9'), c('8')], { fromSplit: true });
    expect(result.outcome).toBe('player_win');
  });
});
