import { useEffect, useState } from 'react';
import Card from '../card/Card';
import Score from '../score/Score';
import type { Card as DeckCard } from '../../helpers/deck';
import { cardValue } from '../../helpers/deck';
import {
  canDouble,
  canOfferInsurance,
  canSplit,
  createPlayerHand,
  createShoe,
  dealInitialHands,
  drawCard,
  ensureShoe,
  estimatedHandsPerShoe,
  evaluateHand,
  insuranceBetAmount,
  insurancePayout,
  isBlackjack,
  MIN_BET,
  CHIP_DENOMINATIONS,
  payoutForOutcome,
  playDealerHand,
  settleHand,
  STARTING_BANKROLL,
  type PlayerHand,
  type Shoe,
} from '../../domain';

type Phase = 'betting' | 'insurance' | 'playing' | 'settled';

type TableState = {
  shoe: Shoe;
  bankroll: number;
  bet: number;
  playerHands: PlayerHand[];
  activeHandIndex: number;
  dealerHand?: DeckCard[];
  insuranceBet: number;
  phase: Phase;
  won: number;
  lost: number;
  tie: number;
  currentResult: string;
  revealDealer: boolean;
  handsPlayed: number;
  handsThisShoe: number;
  autoDeal: boolean;
  reshuffledNotice: boolean;
};

const initialState = (): TableState => ({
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
});

function Table() {
  const [state, setState] = useState<TableState>(initialState);

  const activeHand = state.playerHands[state.activeHandIndex];

  const bumpScore = (
    base: TableState,
    deltas: Array<'won' | 'lost' | 'tie'>,
  ): Pick<TableState, 'won' | 'lost' | 'tie'> => {
    let { won, lost, tie } = base;
    for (const delta of deltas) {
      if (delta === 'won') won += 1;
      if (delta === 'lost') lost += 1;
      if (delta === 'tie') tie += 1;
    }
    return { won, lost, tie };
  };

  const settleRound = (
    base: TableState,
    playerHands: PlayerHand[],
    dealerHand: DeckCard[],
    shoe: Shoe,
    insuranceBet: number,
  ): TableState => {
    let bankroll = base.bankroll;
    const messages: string[] = [];
    const deltas: Array<'won' | 'lost' | 'tie'> = [];

    const dealerBj = isBlackjack(dealerHand);
    if (insuranceBet > 0) {
      const insured = insurancePayout(insuranceBet, dealerBj);
      bankroll += insured;
      messages.push(
        dealerBj
          ? `Insurance wins $${insuranceBet * 2}.`
          : 'Insurance lost.',
      );
    }

    for (const hand of playerHands) {
      const settled = settleHand(hand.cards, dealerHand, { fromSplit: hand.fromSplit });
      bankroll += payoutForOutcome(settled.outcome, hand.bet);
      deltas.push(settled.scoreDelta);
      messages.push(
        playerHands.length > 1
          ? `Hand: ${settled.message}`
          : settled.message,
      );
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
    };
  };

  const finishDealerIfNeeded = (
    base: TableState,
    playerHands: PlayerHand[],
    dealerHand: DeckCard[],
    shoe: Shoe,
  ): TableState => {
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
    base: TableState,
    playerHands: PlayerHand[],
    shoe: Shoe,
  ): TableState => {
    const nextIndex = playerHands.findIndex((hand, index) => index > base.activeHandIndex && !hand.done);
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

  const addChip = (amount: number) => {
    if (state.phase !== 'betting' && state.phase !== 'settled') return;
    if (state.bankroll < state.bet + amount) return;
    setState({
      ...state,
      phase: 'betting',
      bet: state.bet + amount,
      currentResult: state.phase === 'settled' ? state.currentResult : '',
      reshuffledNotice: false,
    });
  };

  const clearBet = () => {
    if (state.phase !== 'betting' && state.phase !== 'settled') return;
    setState({ ...state, phase: 'betting', bet: MIN_BET });
  };

  const resolveInsuranceAndPeek = (base: TableState, tookInsurance: boolean) => {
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
      phase: 'playing' as const,
      currentResult: tookInsurance ? 'Insurance taken.' : '',
    };
  };

  const newHand = () => {
    if (state.phase === 'playing' || state.phase === 'insurance') return;
    if (state.bet < MIN_BET || state.bankroll < state.bet) {
      setState({ ...state, currentResult: 'Not enough bankroll for that bet.' });
      return;
    }

    const before = state.shoe;
    const shoe = ensureShoe(state.shoe);
    const reshuffled = shoe !== before && before.nextIndex > 0;
    const dealt = dealInitialHands(shoe);
    const playerHand = createPlayerHand(dealt.playerHand, state.bet);
    const handsThisShoe = reshuffled ? 0 : state.handsThisShoe;

    let next: TableState = {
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
    };

    const dealerUp = dealt.dealerHand[0];
    if (canOfferInsurance(dealerUp, true)) {
      next = { ...next, phase: 'insurance' };
      setState(next);
      return;
    }

    const playerBj = isBlackjack(dealt.playerHand);
    const dealerBj = isBlackjack(dealt.dealerHand);
    if (playerBj || dealerBj) {
      setState(
        settleRound(next, next.playerHands, dealt.dealerHand, dealt.shoe, 0),
      );
      return;
    }

    setState(next);
  };

  const takeInsurance = (take: boolean) => {
    if (state.phase !== 'insurance') return;
    setState(resolveInsuranceAndPeek(state, take));
  };

  const hit = () => {
    if (state.phase !== 'playing' || !activeHand || activeHand.done) return;
    if (activeHand.splitAces) return;

    const drawn = drawCard(state.shoe);
    const cards = [...activeHand.cards, drawn.card];
    const bust = evaluateHand(cards).bust;
    const playerHands = state.playerHands.map((hand, index) =>
      index === state.activeHandIndex
        ? { ...hand, cards, done: bust }
        : hand,
    );

    if (bust) {
      setState(advanceAfterHandDone({ ...state }, playerHands, drawn.shoe));
      return;
    }

    setState({ ...state, shoe: drawn.shoe, playerHands });
  };

  const stand = () => {
    if (state.phase !== 'playing' || !activeHand || activeHand.done) return;
    const playerHands = state.playerHands.map((hand, index) =>
      index === state.activeHandIndex ? { ...hand, done: true } : hand,
    );
    setState(advanceAfterHandDone(state, playerHands, state.shoe));
  };

  const doubleDown = () => {
    if (state.phase !== 'playing' || !activeHand) return;
    if (!canDouble(activeHand, state.bankroll)) return;

    const drawn = drawCard(state.shoe);
    const cards = [...activeHand.cards, drawn.card];
    const playerHands = state.playerHands.map((hand, index) =>
      index === state.activeHandIndex
        ? {
            ...hand,
            cards,
            bet: hand.bet * 2,
            doubled: true,
            done: true,
          }
        : hand,
    );

    setState(
      advanceAfterHandDone(
        { ...state, bankroll: state.bankroll - activeHand.bet },
        playerHands,
        drawn.shoe,
      ),
    );
  };

  const split = () => {
    if (state.phase !== 'playing' || !activeHand) return;
    if (!canSplit(activeHand, state.playerHands.length, state.bankroll)) return;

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
      setState(finishDealerIfNeeded(base, playerHands, state.dealerHand ?? [], shoe));
      return;
    }

    setState(base);
  };

  useEffect(() => {
    if (!state.autoDeal || state.phase !== 'settled') return undefined;
    if (state.bankroll < state.bet) return undefined;
    const timer = window.setTimeout(() => {
      newHand();
    }, 900);
    return () => window.clearTimeout(timer);
    // intentionally only react to phase/autoDeal for auto-deal loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.autoDeal, state.phase]);

  const renderCards = (cards: DeckCard[], hideHole = false) => {
    const shown = hideHole ? cards.slice(0, 1) : cards;
    return (
      <div className="cards_container">
        {shown.map((card, index) => (
          <Card key={`${card.face}-${card.suit}-${index}`} face={card.face} suit={card.suit} />
        ))}
        {hideHole && cards.length > 1 ? <div className="card card-back">?</div> : null}
      </div>
    );
  };

  const dealerUp = state.dealerHand?.[0];
  const dealerTotal = state.dealerHand ? evaluateHand(state.dealerHand).total : 0;
  const handsEstimate = estimatedHandsPerShoe(state.shoe);
  const showActions = state.phase === 'playing' && activeHand && !activeHand.done;

  return (
    <>
      <div className="table-meta">
        <Score won={state.won} lost={state.lost} tie={state.tie} />
        <div className="bankroll">Bankroll: ${state.bankroll.toFixed(0)}</div>
      </div>

      {state.reshuffledNotice ? (
        <p className="result">Shoe reshuffled.</p>
      ) : null}
      {state.currentResult ? <p className="result">{state.currentResult}</p> : null}

      <section className="table">
        <p className="felt-rules">
          BLACKJACK PAYS 3 TO 2 · DEALER MUST HIT SOFT 17 · INSURANCE PAYS 2 TO 1
        </p>

        {(state.phase === 'playing' ||
          state.phase === 'insurance' ||
          state.phase === 'settled') && (
          <>
            <div className="hand dealer">
              {state.revealDealer ? (
                <>
                  <h3>Dealer has: {dealerTotal}</h3>
                  {renderCards(state.dealerHand ?? [])}
                </>
              ) : (
                <>
                  <h3>Dealer shows: {dealerUp ? cardValue(dealerUp) : ''}</h3>
                  {renderCards(state.dealerHand ?? [], true)}
                </>
              )}
            </div>

            <div className="player-hands">
              {state.playerHands.map((hand, index) => {
                const total = evaluateHand(hand.cards).total;
                const isActive = index === state.activeHandIndex && state.phase === 'playing';
                return (
                  <div
                    key={`hand-${index}`}
                    className={`hand player ${isActive ? 'hand-active' : ''}`}
                  >
                    <h3>
                      {state.playerHands.length > 1 ? `Hand ${index + 1}: ` : 'You have: '}
                      {total}
                      <span className="hand-bet"> · ${hand.bet}</span>
                    </h3>
                    {renderCards(hand.cards)}
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div className="bet-circle" aria-label={`Current bet ${state.bet}`}>
          ${state.bet}
        </div>
      </section>

      {state.phase === 'betting' || state.phase === 'settled' ? (
        <div className="chip-row">
          {CHIP_DENOMINATIONS.map((chip) => (
            <button
              key={chip}
              type="button"
              className="chip"
              onClick={() => addChip(chip)}
              disabled={state.phase === 'playing' || state.bankroll < state.bet + chip}
            >
              ${chip}
            </button>
          ))}
          <button type="button" className="chip chip-clear" onClick={clearBet}>
            Reset ${MIN_BET}
          </button>
        </div>
      ) : null}

      {state.phase === 'insurance' ? (
        <div className="action-row">
          <p>Dealer shows Ace. Insurance?</p>
          <button type="button" className="action-double" onClick={() => takeInsurance(true)}>
            Take insurance (${insuranceBetAmount(state.bet)})
          </button>
          <button type="button" className="negative" onClick={() => takeInsurance(false)}>
            No insurance
          </button>
        </div>
      ) : null}

      {showActions ? (
        <div className="action-row">
          <button type="button" className="positive" onClick={hit}>
            Hit
          </button>
          <button type="button" className="negative" onClick={stand}>
            Stand
          </button>
          <button
            type="button"
            className="action-double"
            onClick={doubleDown}
            disabled={!canDouble(activeHand, state.bankroll)}
          >
            Double
          </button>
          <button
            type="button"
            className="action-split"
            onClick={split}
            disabled={!canSplit(activeHand, state.playerHands.length, state.bankroll)}
          >
            Split
          </button>
        </div>
      ) : null}

      <div className="table-footer">
        <span>
          Game {state.handsThisShoe} / {handsEstimate}
        </span>
        <span>Shoe: {state.shoe.deckCount} decks</span>
        <label className="auto-deal">
          <input
            type="checkbox"
            checked={state.autoDeal}
            onChange={(event) => setState({ ...state, autoDeal: event.target.checked })}
          />
          Auto-deal
        </label>
        <button
          type="button"
          className="positive"
          onClick={newHand}
          disabled={state.phase === 'playing' || state.phase === 'insurance'}
        >
          New Hand
        </button>
      </div>
    </>
  );
}

export default Table;
