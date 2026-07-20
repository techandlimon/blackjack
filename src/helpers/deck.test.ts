import { describe, expect, it } from 'vitest';
import { buildDeck, cardValue, shuffleDeck } from './deck';

describe('deck helpers', () => {
  it('builds a 52-card deck', () => {
    const deck = buildDeck();
    expect(deck).toHaveLength(52);
  });

  it('shuffles without changing card count', () => {
    const deck = buildDeck();
    const shuffled = shuffleDeck(deck);
    expect(shuffled).toHaveLength(52);
    expect(shuffled).not.toBe(deck);
  });

  it('maps face cards and aces', () => {
    expect(cardValue({ suit: 'spade', face: 'K' })).toBe(10);
    expect(cardValue({ suit: 'heart', face: 'A' })).toBe(11);
    expect(cardValue({ suit: 'club', face: '7' })).toBe(7);
  });
});
