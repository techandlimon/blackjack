import type { HandOutcome } from './settle';

export const STARTING_BANKROLL = 1000;
export const MIN_BET = 5;
export const CHIP_DENOMINATIONS = [5, 10, 25, 50, 100] as const;

/** Amount returned to bankroll for a settled main bet (includes stake on win/push). */
export const payoutForOutcome = (outcome: HandOutcome, bet: number): number => {
  switch (outcome) {
    case 'player_blackjack':
      return bet + bet * 1.5; // 3:2
    case 'player_win':
    case 'dealer_bust':
      return bet * 2;
    case 'push':
      return bet;
    case 'dealer_blackjack':
    case 'player_bust':
    case 'dealer_win':
      return 0;
    default:
      return 0;
  }
};

/** Insurance pays 2:1 — return stake + 2× profit when dealer has blackjack. */
export const insurancePayout = (insuranceBet: number, dealerHasBlackjack: boolean): number =>
  dealerHasBlackjack ? insuranceBet + insuranceBet * 2 : 0;

export const insuranceBetAmount = (mainBet: number): number => Math.floor(mainBet / 2);
