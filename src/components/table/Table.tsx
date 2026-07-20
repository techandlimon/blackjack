import { useState } from 'react';
import Card from '../card/Card';
import Score from '../score/Score';
import type { Card as DeckCard } from '../../helpers/deck';
import { cardValue } from '../../helpers/deck';
import {
  canDealRound,
  createShoe,
  dealInitialHands,
  drawCard,
  evaluateHand,
  isBlackjack,
  playDealerHand,
  settleHand,
  type Shoe,
} from '../../domain';

type TableState = {
  shoe: Shoe;
  won: number;
  lost: number;
  tie: number;
  currentResult: string;
  handActive: boolean;
  gameActive: boolean;
  playerHand?: DeckCard[];
  dealerHand?: DeckCard[];
  /** Hole card revealed (player done or naturals settled). */
  revealDealer: boolean;
};

function Table() {
  const [state, setState] = useState<TableState>({
    shoe: createShoe(),
    won: 0,
    lost: 0,
    tie: 0,
    currentResult: '',
    handActive: false,
    gameActive: false,
    revealDealer: false,
  });

  const applyScore = (
    base: TableState,
    scoreDelta: 'won' | 'lost' | 'tie',
    message: string,
    patch: Partial<TableState> = {},
  ): TableState => ({
    ...base,
    ...patch,
    currentResult: message,
    handActive: false,
    revealDealer: true,
    won: scoreDelta === 'won' ? base.won + 1 : base.won,
    lost: scoreDelta === 'lost' ? base.lost + 1 : base.lost,
    tie: scoreDelta === 'tie' ? base.tie + 1 : base.tie,
  });

  const finishWithDealer = (base: TableState, playerHand: DeckCard[], dealerHand: DeckCard[], shoe: Shoe) => {
    let currentShoe = shoe;
    const { hand: finalDealer } = playDealerHand(dealerHand, () => {
      const drawn = drawCard(currentShoe);
      currentShoe = drawn.shoe;
      return drawn.card;
    });
    const settled = settleHand(playerHand, finalDealer);
    return applyScore(
      { ...base, shoe: currentShoe, playerHand, dealerHand: finalDealer },
      settled.scoreDelta,
      settled.message,
    );
  };

  const newDeal = () => {
    if (!canDealRound(state.shoe)) return;

    const dealt = dealInitialHands(state.shoe);
    const base: TableState = {
      ...state,
      shoe: dealt.shoe,
      playerHand: dealt.playerHand,
      dealerHand: dealt.dealerHand,
      gameActive: true,
      currentResult: '',
      revealDealer: false,
      handActive: true,
    };

    const playerBj = isBlackjack(dealt.playerHand);
    const dealerBj = isBlackjack(dealt.dealerHand);

    if (playerBj || dealerBj) {
      const settled = settleHand(dealt.playerHand, dealt.dealerHand);
      setState(applyScore(base, settled.scoreDelta, settled.message));
      return;
    }

    setState(base);
  };

  const hit = () => {
    if (!state.handActive || !state.playerHand) return;

    const drawn = drawCard(state.shoe);
    const playerHand = [...state.playerHand, drawn.card];
    const { bust } = evaluateHand(playerHand);

    if (bust) {
      const settled = settleHand(playerHand, state.dealerHand ?? []);
      setState(
        applyScore(
          { ...state, shoe: drawn.shoe, playerHand },
          settled.scoreDelta,
          settled.message,
        ),
      );
      return;
    }

    setState({
      ...state,
      shoe: drawn.shoe,
      playerHand,
    });
  };

  const stand = () => {
    if (!state.handActive || !state.playerHand || !state.dealerHand) return;
    setState(finishWithDealer(state, state.playerHand, state.dealerHand, state.shoe));
  };

  const renderHand = (hand: DeckCard[] | undefined, hideHole = false) => {
    if (!hand) return null;
    const cards = hideHole ? hand.slice(0, 1) : hand;
    return (
      <div className="cards_container">
        {cards.map((card, index) => (
          <Card key={`${card.face}-${card.suit}-${index}`} face={card.face} suit={card.suit} />
        ))}
        {hideHole && hand.length > 1 ? <div className="card card-back">?</div> : null}
      </div>
    );
  };

  const playerTotal = state.playerHand ? evaluateHand(state.playerHand).total : 0;
  const dealerTotal = state.dealerHand ? evaluateHand(state.dealerHand).total : 0;
  const dealerUp = state.dealerHand?.[0];
  const canDeal = canDealRound(state.shoe);

  return (
    <>
      <Score won={state.won} lost={state.lost} tie={state.tie} />
      {state.currentResult ? <p className="result">{state.currentResult}</p> : null}
      {state.gameActive && (
        <section className="table">
          <div className="hand player">
            <h3>You have: {playerTotal}</h3>
            {renderHand(state.playerHand)}
            {state.handActive && (
              <>
                <button className="positive" onClick={hit} type="button">
                  Hit
                </button>
                <button className="negative" onClick={stand} type="button">
                  Stand
                </button>
              </>
            )}
          </div>
          <div className="hand dealer">
            {state.revealDealer ? (
              <>
                <h3>Dealer has: {dealerTotal}</h3>
                {renderHand(state.dealerHand)}
              </>
            ) : (
              <>
                <h3>Dealer shows: {dealerUp ? cardValue(dealerUp) : ''}</h3>
                {renderHand(state.dealerHand, true)}
              </>
            )}
          </div>
        </section>
      )}
      <div className="deal-container">
        {canDeal ? (
          <button
            className="positive"
            onClick={newDeal}
            disabled={state.handActive}
            type="button"
          >
            New Deal
          </button>
        ) : (
          'Shoe cut reached. Reload the page for a fresh deck.'
        )}
      </div>
    </>
  );
}

export default Table;
