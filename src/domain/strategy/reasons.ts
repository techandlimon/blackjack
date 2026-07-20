import type { BookAction, Confidence, HandType } from './types';

export const actionLabel = (action: BookAction): string => {
  switch (action) {
    case 'hit':
      return 'HIT';
    case 'stand':
      return 'STAND';
    case 'double':
      return 'DOUBLE';
    case 'split':
      return 'SPLIT';
    case 'surrender':
      return 'SURRENDER';
  }
};

export const reasonForAdvice = (
  action: BookAction,
  handType: HandType,
  playerLabel: string,
  dealerUpLabel: string,
): { reason: string; confidence: Confidence } => {
  if (action === 'split') {
    return {
      confidence: 'high',
      reason: `Splitting ${playerLabel} is the book play versus a dealer ${dealerUpLabel}.`,
    };
  }

  if (action === 'double') {
    return {
      confidence: 'high',
      reason: `Doubling ${playerLabel} versus ${dealerUpLabel} maximizes expected value when the dealer is vulnerable.`,
    };
  }

  if (action === 'stand') {
    if (handType === 'hard' && playerLabel.includes('16') && dealerUpLabel === '6') {
      return {
        confidence: 'high',
        reason:
          'Standing is the best play. Hitting increases the risk of busting without enough upside against a weak dealer upcard.',
      };
    }
    return {
      confidence: 'high',
      reason: `Standing on ${playerLabel} versus ${dealerUpLabel} beats hitting over the long run.`,
    };
  }

  if (action === 'surrender') {
    return {
      confidence: 'medium',
      reason: `Surrendering ${playerLabel} versus ${dealerUpLabel} loses less than playing the hand out.`,
    };
  }

  // hit
  if (handType === 'soft') {
    return {
      confidence: 'medium',
      reason: `Hitting soft ${playerLabel} versus ${dealerUpLabel} improves the hand without an immediate bust risk.`,
    };
  }

  return {
    confidence: 'medium',
    reason: `Hitting ${playerLabel} versus ${dealerUpLabel} is correct — the dealer is too strong to stand on this total.`,
  };
};

/**
 * Illustrative long-run win rates for a few coaching comparisons (not full EV tables).
 * Values are approximate player win% including pushes as non-wins style display rates
 * for UI compare cards — good enough for coaching, not for card counting.
 */
export const compareRates: Record<
  string,
  { recommended: number; alternateAction: BookAction; alternate: number; alternateLabel: string }
> = {
  'hard:16:6:stand': {
    recommended: 45.2,
    alternateAction: 'hit',
    alternate: 37.6,
    alternateLabel: 'Hit and hope',
  },
  'hard:12:3:hit': {
    recommended: 39.0,
    alternateAction: 'stand',
    alternate: 36.5,
    alternateLabel: 'Stand early',
  },
  'hard:11:6:double': {
    recommended: 58.0,
    alternateAction: 'hit',
    alternate: 52.0,
    alternateLabel: 'Hit only',
  },
  'pair:8:10:split': {
    recommended: 43.0,
    alternateAction: 'hit',
    alternate: 30.0,
    alternateLabel: 'Hit the 16',
  },
  'soft:18:9:hit': {
    recommended: 41.0,
    alternateAction: 'stand',
    alternate: 37.0,
    alternateLabel: 'Stand soft 18',
  },
};
