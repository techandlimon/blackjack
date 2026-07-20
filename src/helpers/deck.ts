import { faces, suits, type Face, type Suit } from './data';

export type Card = {
  suit: Suit;
  face: Face;
};

export const buildDeck = (): Card[] =>
  suits.flatMap((suit) => faces.map((face) => ({ suit, face })));

export const shuffleDeck = (deck: Card[]): Card[] => {
  const newDeck = [...deck];
  for (let i = newDeck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [newDeck[i], newDeck[j]] = [newDeck[j], newDeck[i]];
  }
  return newDeck;
};

/** Face value only — soft-ace logic lands in the rules engine (TL-210). */
export const cardValue = (card: Card): number => {
  switch (card.face) {
    case 'J':
    case 'Q':
    case 'K':
      return 10;
    case 'A':
      return 11;
    default:
      return parseInt(card.face, 10);
  }
};
