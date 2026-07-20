import type { Card } from '../helpers/deck';
import { evaluateHand, isBlackjack } from './hand';

export type HandOutcome =
  | 'player_blackjack'
  | 'dealer_blackjack'
  | 'player_bust'
  | 'dealer_bust'
  | 'player_win'
  | 'dealer_win'
  | 'push';

export type SettleResult = {
  outcome: HandOutcome;
  message: string;
  /** Scoreboard delta: won / lost / tie */
  scoreDelta: 'won' | 'lost' | 'tie';
};

export type SettleOptions = {
  /** Split hands never pay blackjack (even on Ace+10). */
  fromSplit?: boolean;
};

export const settleHand = (
  playerHand: Card[],
  dealerHand: Card[],
  options: SettleOptions = {},
): SettleResult => {
  const playerBj = !options.fromSplit && isBlackjack(playerHand);
  const dealerBj = isBlackjack(dealerHand);

  if (playerBj && dealerBj) {
    return { outcome: 'push', message: 'Both have blackjack — push.', scoreDelta: 'tie' };
  }
  if (playerBj) {
    return {
      outcome: 'player_blackjack',
      message: 'Blackjack! You win.',
      scoreDelta: 'won',
    };
  }
  if (dealerBj) {
    return {
      outcome: 'dealer_blackjack',
      message: 'Dealer has blackjack.',
      scoreDelta: 'lost',
    };
  }

  const player = evaluateHand(playerHand);
  const dealer = evaluateHand(dealerHand);

  if (player.bust) {
    return { outcome: 'player_bust', message: 'You busted.', scoreDelta: 'lost' };
  }
  if (dealer.bust) {
    return {
      outcome: 'dealer_bust',
      message: 'Dealer busted — you win.',
      scoreDelta: 'won',
    };
  }
  if (player.total > dealer.total) {
    return { outcome: 'player_win', message: 'You win.', scoreDelta: 'won' };
  }
  if (player.total < dealer.total) {
    return { outcome: 'dealer_win', message: 'You lose.', scoreDelta: 'lost' };
  }
  return { outcome: 'push', message: 'Push.', scoreDelta: 'tie' };
};
