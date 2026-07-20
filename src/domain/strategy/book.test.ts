import { describe, expect, it } from 'vitest';
import type { Card } from '../../helpers/deck';
import { getBookAction, formatBookHeadline } from './book';

const c = (face: Card['face'], suit: Card['suit'] = 'spade'): Card => ({ face, suit });

describe('getBookAction', () => {
  it('stands hard 16 vs 6', () => {
    const advice = getBookAction([c('10'), c('6')], c('6', 'club'));
    expect(advice.action).toBe('stand');
    expect(advice.handType).toBe('hard');
    expect(advice.confidence).toBe('high');
    expect(advice.recommendedWinRate).toBe(45.2);
    expect(advice.alternate?.action).toBe('hit');
    expect(formatBookHeadline(advice)).toContain('STAND');
  });

  it('hits hard 16 vs 10', () => {
    const advice = getBookAction([c('10'), c('6')], c('K'), {
      rules: { allowSurrender: false },
    });
    expect(advice.chartCode).toBe('Rh');
    expect(advice.action).toBe('hit');
  });

  it('surrenders hard 16 vs 10 when allowed', () => {
    const advice = getBookAction([c('10'), c('6')], c('K'), {
      rules: { allowSurrender: true },
    });
    expect(advice.action).toBe('surrender');
  });

  it('splits eights vs anything', () => {
    const advice = getBookAction([c('8'), c('8', 'heart')], c('A', 'diamond'), {
      canSplit: true,
    });
    expect(advice.action).toBe('split');
    expect(advice.handType).toBe('pair');
  });

  it('doubles hard 11 vs 6', () => {
    const advice = getBookAction([c('5'), c('6')], c('6'), { canDouble: true });
    expect(advice.action).toBe('double');
  });

  it('falls back from double to hit when double is not allowed', () => {
    const advice = getBookAction([c('5'), c('6')], c('6'), { canDouble: false });
    expect(advice.chartCode).toBe('D');
    expect(advice.action).toBe('hit');
  });

  it('hits soft 18 vs 9', () => {
    const advice = getBookAction([c('A'), c('7')], c('9'));
    expect(advice.handType).toBe('soft');
    expect(advice.action).toBe('hit');
  });

  it('stands soft 18 vs 7', () => {
    const advice = getBookAction([c('A'), c('7')], c('7'));
    expect(advice.action).toBe('stand');
  });

  it('doubles soft 18 vs 6 when allowed (Ds)', () => {
    const advice = getBookAction([c('A'), c('7')], c('6'), { canDouble: true });
    expect(advice.chartCode).toBe('Ds');
    expect(advice.action).toBe('double');
  });

  it('never splits tens', () => {
    const advice = getBookAction([c('K'), c('Q')], c('6'), { canSplit: true });
    expect(advice.action).toBe('stand');
  });

  it('always splits aces', () => {
    const advice = getBookAction([c('A'), c('A', 'heart')], c('10'), { canSplit: true });
    expect(advice.action).toBe('split');
  });

  it('hits hard 12 vs 3', () => {
    const advice = getBookAction([c('10'), c('2')], c('3'));
    expect(advice.action).toBe('hit');
  });
});
