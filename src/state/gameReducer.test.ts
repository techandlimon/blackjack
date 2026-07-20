import { describe, expect, it } from 'vitest';
import { createInitialState, gameReducer } from './gameReducer';

describe('gameReducer', () => {
  it('adds chips in betting phase', () => {
    const state = createInitialState();
    const next = gameReducer(state, { type: 'ADD_CHIP', amount: 25 });
    expect(next.bet).toBe(50);
  });

  it('toggles hide book', () => {
    const state = createInitialState();
    const next = gameReducer(state, { type: 'TOGGLE_HIDE_BOOK' });
    expect(next.hideBook).toBe(true);
  });

  it('changes view', () => {
    const state = createInitialState();
    const next = gameReducer(state, { type: 'SET_VIEW', view: 'strategy' });
    expect(next.view).toBe('strategy');
  });

  it('deals a new hand from betting', () => {
    const state = createInitialState();
    const next = gameReducer(state, { type: 'NEW_HAND' });
    expect(next.playerHands[0]?.cards).toHaveLength(2);
    expect(next.dealerHand).toHaveLength(2);
    expect(['playing', 'insurance', 'settled']).toContain(next.phase);
  });
});
