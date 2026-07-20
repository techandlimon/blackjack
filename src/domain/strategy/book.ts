import type { Card } from '../../helpers/deck';
import { cardValue } from '../../helpers/deck';
import { isPair } from '../actions';
import { evaluateHand } from '../hand';
import { HARD_CHART, PAIR_CHART, SOFT_CHART } from './charts';
import { actionLabel, compareRates, reasonForAdvice } from './reasons';
import {
  DEFAULT_BOOK_RULES,
  type BookAction,
  type BookAdvice,
  type BookOptions,
  type BookRules,
  type ChartCode,
  type DealerUpKey,
  type HandType,
} from './types';

export const dealerUpKey = (card: Card): DealerUpKey => {
  const value = cardValue(card);
  return (value === 11 ? 11 : Math.min(value, 10)) as DealerUpKey;
};

export const dealerUpLabel = (up: DealerUpKey): string => (up === 11 ? 'A' : String(up));

const pairKey = (cards: Card[]): number => {
  const face = cards[0].face;
  if (face === 'A') return 11;
  return Math.min(cardValue(cards[0]), 10);
};

const resolveChartCode = (
  code: ChartCode,
  rules: BookRules,
  canDouble: boolean,
  canSplit: boolean,
): BookAction => {
  switch (code) {
    case 'H':
      return 'hit';
    case 'S':
      return 'stand';
    case 'D':
      return canDouble ? 'double' : 'hit';
    case 'Ds':
      return canDouble ? 'double' : 'stand';
    case 'P':
      return canSplit ? 'split' : 'hit';
    case 'Rh':
      return rules.allowSurrender ? 'surrender' : 'hit';
    case 'Rs':
      return rules.allowSurrender ? 'surrender' : 'stand';
    default:
      return 'hit';
  }
};

const lookupCode = (
  handType: HandType,
  totalOrPair: number,
  dealerUp: DealerUpKey,
): ChartCode => {
  if (handType === 'pair') {
    return PAIR_CHART[totalOrPair]?.[dealerUp] ?? 'H';
  }
  if (handType === 'soft') {
    return SOFT_CHART[totalOrPair]?.[dealerUp] ?? 'H';
  }
  const hardTotal = Math.min(Math.max(totalOrPair, 5), 21);
  return HARD_CHART[hardTotal]?.[dealerUp] ?? (hardTotal >= 17 ? 'S' : 'H');
};

const classify = (
  cards: Card[],
  preferPair: boolean,
): { handType: HandType; key: number; label: string } => {
  if (preferPair && isPair(cards)) {
    const key = pairKey(cards);
    const label = key === 11 ? 'A,A' : `${key},${key}`;
    return { handType: 'pair', key, label };
  }

  const { total, soft } = evaluateHand(cards);
  if (soft && total < 21) {
    return { handType: 'soft', key: total, label: `soft ${total}` };
  }
  return { handType: 'hard', key: total, label: `hard ${total}` };
};

/**
 * Basic-strategy recommendation for a hand versus a dealer upcard.
 */
export const getBookAction = (
  cards: Card[],
  dealerUpcard: Card,
  options: BookOptions = {},
): BookAdvice => {
  const rules: BookRules = { ...DEFAULT_BOOK_RULES, ...options.rules };
  const canDouble = options.canDouble ?? cards.length === 2;
  const canSplit = options.canSplit ?? isPair(cards);
  const dealerUp = dealerUpKey(dealerUpcard);
  const preferPair = canSplit;

  const { handType, key, label } = classify(cards, preferPair);
  const chartCode = lookupCode(handType, key, dealerUp);
  const action = resolveChartCode(chartCode, rules, canDouble, canSplit);
  const { reason, confidence } = reasonForAdvice(
    action,
    handType,
    label,
    dealerUpLabel(dealerUp),
  );

  const compareKey = `${handType}:${key}:${dealerUp}:${action}`;
  const compare = compareRates[compareKey];

  const advice: BookAdvice = {
    action,
    chartCode,
    handType,
    playerLabel: label,
    dealerUp,
    confidence,
    reason,
  };

  if (compare) {
    advice.recommendedWinRate = compare.recommended;
    advice.alternate = {
      action: compare.alternateAction,
      label: compare.alternateLabel,
      winRate: compare.alternate,
    };
  }

  return advice;
};

export const formatBookHeadline = (advice: BookAdvice): string =>
  `Standard strategy says: ${actionLabel(advice.action)}.`;
