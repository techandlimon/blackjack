import { buildDeck, shuffleDeck, type Card } from '../helpers/deck';

export type Shoe = {
  cards: Card[];
  nextIndex: number;
};

/** Penetration stop — leave ~25% in a single deck (matches prior CARD_LIMIT idea). */
export const DEFAULT_PENETRATION_LIMIT = 39;

export const createShoe = (): Shoe => ({
  cards: shuffleDeck(buildDeck()),
  nextIndex: 0,
});

export const remainingCards = (shoe: Shoe): number => shoe.cards.length - shoe.nextIndex;

export const canDealRound = (
  shoe: Shoe,
  cardsNeeded = 4,
  penetrationLimit = DEFAULT_PENETRATION_LIMIT,
): boolean =>
  shoe.nextIndex + cardsNeeded <= penetrationLimit &&
  remainingCards(shoe) >= cardsNeeded;

/** Draw the next card without skipping indices. */
export const drawCard = (shoe: Shoe): { card: Card; shoe: Shoe } => {
  if (shoe.nextIndex >= shoe.cards.length) {
    throw new Error('Shoe is empty');
  }
  const card = shoe.cards[shoe.nextIndex];
  return {
    card,
    shoe: { ...shoe, nextIndex: shoe.nextIndex + 1 },
  };
};

/** Standard deal order: player, dealer, player, dealer. */
export const dealInitialHands = (
  shoe: Shoe,
): { playerHand: Card[]; dealerHand: Card[]; shoe: Shoe } => {
  let current = shoe;

  const first = drawCard(current);
  current = first.shoe;
  const second = drawCard(current);
  current = second.shoe;
  const third = drawCard(current);
  current = third.shoe;
  const fourth = drawCard(current);
  current = fourth.shoe;

  return {
    playerHand: [first.card, third.card],
    dealerHand: [second.card, fourth.card],
    shoe: current,
  };
};
