import { buildDeck, shuffleDeck, type Card } from '../helpers/deck';

export type Shoe = {
  cards: Card[];
  nextIndex: number;
  deckCount: number;
  /** Reshuffle when nextIndex reaches this cut card index. */
  penetrationLimit: number;
};

export const DEFAULT_DECK_COUNT = 6;
/** Cut ~75% through the shoe. */
export const DEFAULT_PENETRATION_RATIO = 0.75;

export const createShoe = (deckCount = DEFAULT_DECK_COUNT): Shoe => {
  const cards: Card[] = [];
  for (let i = 0; i < deckCount; i += 1) {
    cards.push(...buildDeck());
  }
  const shuffled = shuffleDeck(cards);
  return {
    cards: shuffled,
    nextIndex: 0,
    deckCount,
    penetrationLimit: Math.floor(shuffled.length * DEFAULT_PENETRATION_RATIO),
  };
};

export const remainingCards = (shoe: Shoe): number => shoe.cards.length - shoe.nextIndex;

export const needsReshuffle = (shoe: Shoe, cardsNeeded = 4): boolean =>
  shoe.nextIndex + cardsNeeded > shoe.penetrationLimit || remainingCards(shoe) < cardsNeeded;

/** Reshuffle a fresh shoe with the same deck count. */
export const reshuffleShoe = (shoe: Shoe): Shoe => createShoe(shoe.deckCount);

export const ensureShoe = (shoe: Shoe, cardsNeeded = 4): Shoe =>
  needsReshuffle(shoe, cardsNeeded) ? reshuffleShoe(shoe) : shoe;

/** @deprecated use needsReshuffle — kept for older call sites */
export const canDealRound = (shoe: Shoe, cardsNeeded = 4): boolean =>
  !needsReshuffle(shoe, cardsNeeded);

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

/** Rough hands-per-shoe estimate for footer UI (Game N / M). */
export const estimatedHandsPerShoe = (shoe: Shoe): number =>
  Math.max(1, Math.floor(shoe.penetrationLimit / 5.5));
