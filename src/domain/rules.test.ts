import { describe, expect, it } from 'vitest';
import type { Card } from '../helpers/deck';
import { evaluateHand, isBlackjack, isBust } from './hand';
import { shouldDealerHit, playDealerHand } from './dealer';
import { settleHand } from './settle';
import { canDealRound, createShoe, dealInitialHands, drawCard } from './shoe';

const c = (face: Card['face'], suit: Card['suit'] = 'spade'): Card => ({ face, suit });

describe('evaluateHand', () => {
  it('counts hard totals', () => {
    expect(evaluateHand([c('10'), c('6')]).total).toBe(16);
    expect(evaluateHand([c('10'), c('6')]).soft).toBe(false);
  });

  it('treats ace as 11 when it does not bust', () => {
    const hand = evaluateHand([c('A'), c('6')]);
    expect(hand.total).toBe(17);
    expect(hand.soft).toBe(true);
  });

  it('downgrades aces so A+6+5 is 12, not bust', () => {
    const hand = evaluateHand([c('A'), c('6'), c('5')]);
    expect(hand.total).toBe(12);
    expect(hand.soft).toBe(false);
    expect(hand.bust).toBe(false);
  });

  it('handles multiple aces', () => {
    const hand = evaluateHand([c('A'), c('A'), c('9')]);
    expect(hand.total).toBe(21);
    expect(hand.soft).toBe(true);
  });

  it('detects bust', () => {
    expect(isBust([c('10'), c('9'), c('5')])).toBe(true);
  });

  it('detects natural blackjack', () => {
    expect(isBlackjack([c('A'), c('K')])).toBe(true);
    expect(isBlackjack([c('A'), c('9'), c('A')])).toBe(false);
    expect(isBlackjack([c('10'), c('7'), c('4')])).toBe(false);
  });
});

describe('dealer H17', () => {
  it('hits below 17', () => {
    expect(shouldDealerHit([c('10'), c('6')])).toBe(true);
  });

  it('hits soft 17', () => {
    expect(shouldDealerHit([c('A'), c('6')])).toBe(true);
  });

  it('stands on hard 17+', () => {
    expect(shouldDealerHit([c('10'), c('7')])).toBe(false);
    expect(shouldDealerHit([c('10'), c('9')])).toBe(false);
  });

  it('stands on soft 18+', () => {
    expect(shouldDealerHit([c('A'), c('7')])).toBe(false);
  });

  it('auto-plays until stand', () => {
    const draws = [c('2'), c('9')];
    let i = 0;
    const { hand, cardsDrawn } = playDealerHand([c('10'), c('5')], () => draws[i++]);
    expect(cardsDrawn).toBe(1);
    expect(evaluateHand(hand).total).toBe(17);
  });
});

describe('settleHand', () => {
  it('awards player blackjack', () => {
    const result = settleHand([c('A'), c('K')], [c('9'), c('8')]);
    expect(result.outcome).toBe('player_blackjack');
    expect(result.scoreDelta).toBe('won');
  });

  it('pushes on both blackjacks', () => {
    const result = settleHand([c('A'), c('Q')], [c('A'), c('K')]);
    expect(result.outcome).toBe('push');
    expect(result.scoreDelta).toBe('tie');
  });

  it('settles player bust without needing dealer total', () => {
    const result = settleHand([c('10'), c('9'), c('5')], [c('2'), c('3')]);
    expect(result.outcome).toBe('player_bust');
    expect(result.scoreDelta).toBe('lost');
  });

  it('awards win when dealer busts', () => {
    const result = settleHand([c('10'), c('8')], [c('10'), c('6'), c('8')]);
    expect(result.outcome).toBe('dealer_bust');
    expect(result.scoreDelta).toBe('won');
  });

  it('compares totals', () => {
    expect(settleHand([c('10'), c('9')], [c('10'), c('8')]).outcome).toBe('player_win');
    expect(settleHand([c('10'), c('8')], [c('10'), c('9')]).outcome).toBe('dealer_win');
    expect(settleHand([c('10'), c('9')], [c('K'), c('9')]).outcome).toBe('push');
  });
});

describe('shoe', () => {
  it('draws without skipping cards', () => {
    const shoe = createShoe(1);
    const first = shoe.cards[0];
    const { card, shoe: next } = drawCard(shoe);
    expect(card).toEqual(first);
    expect(next.nextIndex).toBe(1);
  });

  it('deals player/dealer/player/dealer in order', () => {
    const shoe = {
      cards: [c('A'), c('2'), c('3'), c('4'), c('5')],
      nextIndex: 0,
      deckCount: 1,
      penetrationLimit: 4,
    };
    const dealt = dealInitialHands(shoe);
    expect(dealt.playerHand).toEqual([c('A'), c('3')]);
    expect(dealt.dealerHand).toEqual([c('2'), c('4')]);
    expect(dealt.shoe.nextIndex).toBe(4);
  });

  it('blocks dealing past penetration', () => {
    const shoe = createShoe(1);
    const spent = { ...shoe, nextIndex: shoe.penetrationLimit };
    expect(canDealRound(spent)).toBe(false);
  });
});
