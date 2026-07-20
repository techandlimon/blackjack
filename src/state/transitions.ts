import type { Card } from '../helpers/deck';
import {
  canDouble,
  canOfferInsurance,
  canSplit,
  createPlayerHand,
  createShoe,
  dealInitialHands,
  drawCard,
  ensureShoe,
  evaluateHand,
  insuranceBetAmount,
  insurancePayout,
  isBlackjack,
  MIN_BET,
  payoutForOutcome,
  playDealerHand,
  settleHand,
  STARTING_BANKROLL,
  type PlayerHand,
  type Shoe,
} from '../domain';
import type { GameState, SessionStats } from './types';

export const emptySession = (): SessionStats => ({
  decisions: [],
  followedBook: 0,
  wentWild: 0,
  bookUnits: 0,
  wildUnits: 0,
  currentStreak: 0,
  bestStreak: 0,
  accuracyBaseline: null,
});

export const createInitialState = (): GameState => ({
  shoe: createShoe(6),
  bankroll: STARTING_BANKROLL,
  bet: 25,
  playerHands: [],
  activeHandIndex: 0,
  insuranceBet: 0,
  phase: 'betting',
  won: 0,
  lost: 0,
  tie: 0,
  currentResult: '',
  revealDealer: false,
  handsPlayed: 0,
  handsThisShoe: 0,
  autoDeal: false,
  reshuffledNotice: false,
  hideBook: false,
  view: 'play',
  session: emptySession(),
  roundFollowedBook: true,
});

const bumpScore = (
  base: GameState,
  deltas: Array<'won' | 'lost' | 'tie'>,
): Pick<GameState, 'won' | 'lost' | 'tie'> => {
  let { won, lost, tie } = base;
  for (const delta of deltas) {
    if (delta === 'won') won += 1;
    if (delta === 'lost') lost += 1;
    if (delta === 'tie') tie += 1;
  }
  return { won, lost, tie };
};

const settleRound = (
  base: GameState,
  playerHands: PlayerHand[],
  dealerHand: Card[],
  shoe: Shoe,
  insuranceBet: number,
): GameState => {
  let bankroll = base.bankroll;
  const messages: string[] = [];
  const deltas: Array<'won' | 'lost' | 'tie'> = [];
  let mainNet = 0;

  const dealerBj = isBlackjack(dealerHand);
  if (insuranceBet > 0) {
    const insured = insurancePayout(insuranceBet, dealerBj);
    bankroll += insured;
    mainNet += insured - insuranceBet;
    messages.push(dealerBj ? `Insurance wins $${insuranceBet * 2}.` : 'Insurance lost.');
  }

  for (const hand of playerHands) {
    const settled = settleHand(hand.cards, dealerHand, { fromSplit: hand.fromSplit });
    const returned = payoutForOutcome(settled.outcome, hand.bet);
    bankroll += returned;
    mainNet += returned - hand.bet;
    deltas.push(settled.scoreDelta);
    messages.push(playerHands.length > 1 ? `Hand: ${settled.message}` : settled.message);
  }

  const followed = base.roundFollowedBook;
  const session = { ...base.session };
  if (followed) {
    session.bookUnits += mainNet;
  } else {
    session.wildUnits += mainNet;
  }

  return {
    ...base,
    ...bumpScore(base, deltas),
    shoe,
    bankroll,
    playerHands,
    dealerHand,
    insuranceBet: 0,
    phase: 'settled',
    revealDealer: true,
    currentResult: messages.join(' '),
    handsPlayed: base.handsPlayed + 1,
    handsThisShoe: base.handsThisShoe + 1,
    session,
  };
};

const finishDealerIfNeeded = (
  base: GameState,
  playerHands: PlayerHand[],
  dealerHand: Card[],
  shoe: Shoe,
): GameState => {
  const needsDealer = playerHands.some((hand) => !evaluateHand(hand.cards).bust);
  if (!needsDealer) {
    return settleRound(base, playerHands, dealerHand, shoe, base.insuranceBet);
  }

  let currentShoe = shoe;
  const { hand: finalDealer } = playDealerHand(dealerHand, () => {
    const drawn = drawCard(currentShoe);
    currentShoe = drawn.shoe;
    return drawn.card;
  });
  return settleRound(base, playerHands, finalDealer, currentShoe, base.insuranceBet);
};

const advanceAfterHandDone = (
  base: GameState,
  playerHands: PlayerHand[],
  shoe: Shoe,
): GameState => {
  const nextIndex = playerHands.findIndex(
    (hand, index) => index > base.activeHandIndex && !hand.done,
  );
  if (nextIndex >= 0) {
    return {
      ...base,
      shoe,
      playerHands,
      activeHandIndex: nextIndex,
      phase: 'playing',
    };
  }

  if (playerHands.every((hand) => hand.done)) {
    return finishDealerIfNeeded(base, playerHands, base.dealerHand ?? [], shoe);
  }

  return { ...base, shoe, playerHands, phase: 'playing' };
};

const resolveInsuranceAndPeek = (base: GameState, tookInsurance: boolean): GameState => {
  let bankroll = base.bankroll;
  let insuranceBet = 0;
  if (tookInsurance) {
    insuranceBet = insuranceBetAmount(base.bet);
    if (bankroll < insuranceBet) return base;
    bankroll -= insuranceBet;
  }

  const playerHand = base.playerHands[0];
  const dealerHand = base.dealerHand ?? [];
  const playerBj = isBlackjack(playerHand.cards);
  const dealerBj = isBlackjack(dealerHand);

  if (playerBj || dealerBj) {
    return settleRound(
      { ...base, bankroll, insuranceBet },
      base.playerHands,
      dealerHand,
      base.shoe,
      insuranceBet,
    );
  }

  return {
    ...base,
    bankroll,
    insuranceBet,
    phase: 'playing',
    currentResult: tookInsurance ? 'Insurance taken.' : '',
  };
};

export const addChip = (state: GameState, amount: number): GameState => {
  if (state.phase !== 'betting' && state.phase !== 'settled') return state;
  if (state.bankroll < state.bet + amount) return state;
  return {
    ...state,
    phase: 'betting',
    bet: state.bet + amount,
    currentResult: state.phase === 'settled' ? state.currentResult : '',
    reshuffledNotice: false,
  };
};

export const clearBet = (state: GameState): GameState => {
  if (state.phase !== 'betting' && state.phase !== 'settled') return state;
  return { ...state, phase: 'betting', bet: MIN_BET };
};

export const newHand = (state: GameState): GameState => {
  if (state.phase === 'playing' || state.phase === 'insurance') return state;
  if (state.bet < MIN_BET || state.bankroll < state.bet) {
    return { ...state, currentResult: 'Not enough bankroll for that bet.' };
  }

  const before = state.shoe;
  const shoe = ensureShoe(state.shoe);
  const reshuffled = shoe !== before && before.nextIndex > 0;
  const dealt = dealInitialHands(shoe);
  const playerHand = createPlayerHand(dealt.playerHand, state.bet);
  const handsThisShoe = reshuffled ? 0 : state.handsThisShoe;

  const next: GameState = {
    ...state,
    shoe: dealt.shoe,
    bankroll: state.bankroll - state.bet,
    playerHands: [playerHand],
    activeHandIndex: 0,
    dealerHand: dealt.dealerHand,
    insuranceBet: 0,
    revealDealer: false,
    currentResult: '',
    reshuffledNotice: reshuffled,
    handsThisShoe,
    phase: 'playing',
    roundFollowedBook: true,
  };

  const dealerUp = dealt.dealerHand[0];
  if (canOfferInsurance(dealerUp, true)) {
    return { ...next, phase: 'insurance' };
  }

  const playerBj = isBlackjack(dealt.playerHand);
  const dealerBj = isBlackjack(dealt.dealerHand);
  if (playerBj || dealerBj) {
    return settleRound(next, next.playerHands, dealt.dealerHand, dealt.shoe, 0);
  }

  return next;
};

export const takeInsurance = (state: GameState, take: boolean): GameState => {
  if (state.phase !== 'insurance') return state;
  return resolveInsuranceAndPeek(state, take);
};

export const hit = (state: GameState): GameState => {
  const activeHand = state.playerHands[state.activeHandIndex];
  if (state.phase !== 'playing' || !activeHand || activeHand.done) return state;
  if (activeHand.splitAces) return state;

  const drawn = drawCard(state.shoe);
  const cards = [...activeHand.cards, drawn.card];
  const bust = evaluateHand(cards).bust;
  const playerHands = state.playerHands.map((hand, index) =>
    index === state.activeHandIndex ? { ...hand, cards, done: bust } : hand,
  );

  if (bust) {
    return advanceAfterHandDone({ ...state }, playerHands, drawn.shoe);
  }

  return { ...state, shoe: drawn.shoe, playerHands };
};

export const stand = (state: GameState): GameState => {
  const activeHand = state.playerHands[state.activeHandIndex];
  if (state.phase !== 'playing' || !activeHand || activeHand.done) return state;
  const playerHands = state.playerHands.map((hand, index) =>
    index === state.activeHandIndex ? { ...hand, done: true } : hand,
  );
  return advanceAfterHandDone(state, playerHands, state.shoe);
};

export const doubleDown = (state: GameState): GameState => {
  const activeHand = state.playerHands[state.activeHandIndex];
  if (state.phase !== 'playing' || !activeHand) return state;
  if (!canDouble(activeHand, state.bankroll)) return state;

  const drawn = drawCard(state.shoe);
  const cards = [...activeHand.cards, drawn.card];
  const playerHands = state.playerHands.map((hand, index) =>
    index === state.activeHandIndex
      ? { ...hand, cards, bet: hand.bet * 2, doubled: true, done: true }
      : hand,
  );

  return advanceAfterHandDone(
    { ...state, bankroll: state.bankroll - activeHand.bet },
    playerHands,
    drawn.shoe,
  );
};

export const split = (state: GameState): GameState => {
  const activeHand = state.playerHands[state.activeHandIndex];
  if (state.phase !== 'playing' || !activeHand) return state;
  if (!canSplit(activeHand, state.playerHands.length, state.bankroll)) return state;

  const [first, second] = activeHand.cards;
  const splitAces = first.face === 'A';
  let shoe = state.shoe;

  const drawOne = () => {
    const drawn = drawCard(shoe);
    shoe = drawn.shoe;
    return drawn.card;
  };

  const hand1 = createPlayerHand([first, drawOne()], activeHand.bet, {
    fromSplit: true,
    splitAces,
    done: splitAces,
  });
  const hand2 = createPlayerHand([second, drawOne()], activeHand.bet, {
    fromSplit: true,
    splitAces,
    done: splitAces,
  });

  const playerHands = [hand1, hand2];
  const base = {
    ...state,
    bankroll: state.bankroll - activeHand.bet,
    shoe,
    playerHands,
    activeHandIndex: 0,
  };

  if (splitAces) {
    return finishDealerIfNeeded(base, playerHands, state.dealerHand ?? [], shoe);
  }

  return base;
};
