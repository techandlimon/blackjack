import { useState } from 'react';
import Card from '../card/Card';
import Score from '../score/Score';
import { buildDeck, shuffleDeck, cardValue, type Card as DeckCard } from '../../helpers/deck';

const CARD_LIMIT = 39;

type TableState = {
  cardIndex: number;
  deck: DeckCard[];
  won: number;
  lost: number;
  tie: number;
  currentResult: string;
  handActive: boolean;
  gameActive: boolean;
  playerHand?: DeckCard[];
  dealerHand?: DeckCard[];
  playerDone?: boolean;
  dealerDone?: boolean;
};

function Table() {
  const [state, setState] = useState<TableState>({
    cardIndex: 0,
    deck: shuffleDeck(buildDeck()),
    won: 0,
    lost: 0,
    tie: 0,
    currentResult: '',
    handActive: false,
    gameActive: false,
  });

  const newDeal = () => {
    const { cardIndex, deck } = state;
    const playerHand = [deck[cardIndex + 1], deck[cardIndex + 3]];
    const dealerHand = [deck[cardIndex + 2], deck[cardIndex + 4]];
    setState({
      ...state,
      playerHand,
      dealerHand,
      cardIndex: cardIndex + 4,
      playerDone: false,
      dealerDone: false,
      handActive: true,
      gameActive: true,
      currentResult: '',
    });
  };

  const handValue = (who: 'player' | 'dealer') => {
    const hand = state[`${who}Hand`];
    if (!hand) return 0;
    return hand.reduce((total, card) => total + cardValue(card), 0);
  };

  const calculateResult = (nextState: TableState = state) => {
    const playerHandValue = (nextState.playerHand ?? []).reduce(
      (total, card) => total + cardValue(card),
      0,
    );
    const dealerHandValue = (nextState.dealerHand ?? []).reduce(
      (total, card) => total + cardValue(card),
      0,
    );

    if (dealerHandValue < 17) return;

    let result: Partial<TableState> = {};
    if (playerHandValue > 21) {
      result = { lost: nextState.lost + 1, currentResult: 'You busted.' };
    } else if (playerHandValue < dealerHandValue && dealerHandValue < 22) {
      result = { lost: nextState.lost + 1, currentResult: 'You lost.' };
    } else if (dealerHandValue > 21) {
      result = { won: nextState.won + 1, currentResult: 'Dealer busted — you won.' };
    } else if (playerHandValue > dealerHandValue) {
      result = { won: nextState.won + 1, currentResult: 'You won.' };
    } else if (playerHandValue === dealerHandValue) {
      result = { tie: nextState.tie + 1, currentResult: 'Push.' };
    }

    setState({
      ...nextState,
      playerDone: true,
      dealerDone: true,
      handActive: false,
      ...result,
    });
  };

  const stand = (who: 'player' | 'dealer') => {
    const nextState = { ...state, [`${who}Done`]: true };
    setState(nextState);
    calculateResult(nextState);
  };

  const deal = (who: 'player' | 'dealer') => {
    const { cardIndex, deck } = state;
    const nextIndex = cardIndex + 1;
    const currentPlayer = `${who}Hand` as const;
    const currentHand = [...(state[currentPlayer] ?? []), deck[nextIndex]];
    const currentHandValue = currentHand.reduce((total, card) => total + cardValue(card), 0);
    const whoDone =
      (who === 'dealer' && currentHandValue >= 17) || currentHandValue > 21;

    const nextState: TableState = {
      ...state,
      [currentPlayer]: currentHand,
      [`${who}Done`]: whoDone,
      cardIndex: nextIndex,
    };

    setState(nextState);

    if (whoDone) {
      calculateResult(nextState);
    }
  };

  const dealerFirstCard = () => {
    if (!state.dealerHand) return null;
    const card = state.dealerHand[0];
    return (
      <div className="cards_container">
        <Card face={card.face} suit={card.suit} />
      </div>
    );
  };

  const returnHand = (who: 'player' | 'dealer') => {
    const currPlayer = state[`${who}Hand`];
    if (!currPlayer) return null;
    return (
      <div className="cards_container">
        {currPlayer.map((card) => (
          <Card key={`${card.face}-${card.suit}`} face={card.face} suit={card.suit} />
        ))}
      </div>
    );
  };

  if (!state.deck) return null;

  const playerHandValue = handValue('player');
  const { playerDone, dealerDone, gameActive, handActive } = state;

  return (
    <>
      <Score won={state.won} lost={state.lost} tie={state.tie} />
      {state.currentResult ? <p className="result">{state.currentResult}</p> : null}
      {gameActive && (
        <section className="table">
          <div className="hand player">
            <h3>
              You have:
              {playerHandValue}
            </h3>
            {returnHand('player')}
            {!playerDone && (
              <>
                <button
                  className="positive"
                  onClick={() => deal('player')}
                  disabled={!handActive || playerDone}
                  type="button"
                >
                  Hit
                </button>
                <button
                  className="negative"
                  onClick={() => stand('player')}
                  disabled={!handActive || playerDone}
                  type="button"
                >
                  Stand
                </button>
              </>
            )}
          </div>
          <div className="hand dealer">
            {!playerDone && state.dealerHand ? (
              <>
                <h3>
                  Dealer Shows:
                  {cardValue(state.dealerHand[0])}
                </h3>
                {dealerFirstCard()}
              </>
            ) : (
              <>
                <h3>
                  Dealer has:
                  {handValue('dealer')}
                </h3>
                {returnHand('dealer')}
                {handActive && (
                  <>
                    <button
                      className="positive"
                      onClick={() => deal('dealer')}
                      disabled={!handActive || dealerDone}
                      type="button"
                    >
                      Hit
                    </button>
                    <button
                      className="negative"
                      onClick={() => stand('dealer')}
                      disabled={!handActive || dealerDone}
                      type="button"
                    >
                      Stand
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </section>
      )}
      <div className="deal-container">
        {state.cardIndex <= CARD_LIMIT ? (
          <button
            className="positive"
            onClick={newDeal}
            disabled={state.cardIndex > CARD_LIMIT}
            type="button"
          >
            New Deal
          </button>
        ) : (
          'Game over! Reload page for a fresh deck.'
        )}
      </div>
    </>
  );
}

export default Table;
