import { useEffect } from 'react';
import Card from '../card/Card';
import type { Card as DeckCard } from '../../helpers/deck';
import { cardValue } from '../../helpers/deck';
import {
  canDouble,
  canSplit,
  CHIP_DENOMINATIONS,
  estimatedHandsPerShoe,
  evaluateHand,
  insuranceBetAmount,
  MIN_BET,
} from '../../domain';
import { useGame } from '../../state';

function renderCards(cards: DeckCard[], hideHole = false) {
  const shown = hideHole ? cards.slice(0, 1) : cards;
  return (
    <div className="cards_container">
      {shown.map((card, index) => (
        <Card key={`${card.face}-${card.suit}-${index}`} face={card.face} suit={card.suit} />
      ))}
      {hideHole && cards.length > 1 ? <div className="card card-back">?</div> : null}
    </div>
  );
}

function Table() {
  const { state, dispatch } = useGame();
  const activeHand = state.playerHands[state.activeHandIndex];
  const dealerUp = state.dealerHand?.[0];
  const dealerTotal = state.dealerHand ? evaluateHand(state.dealerHand).total : 0;
  const handsEstimate = estimatedHandsPerShoe(state.shoe);
  const showActions = state.phase === 'playing' && activeHand && !activeHand.done;

  useEffect(() => {
    if (!state.autoDeal || state.phase !== 'settled') return undefined;
    if (state.bankroll < state.bet) return undefined;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'NEW_HAND' });
    }, 900);
    return () => window.clearTimeout(timer);
  }, [state.autoDeal, state.phase, state.bankroll, state.bet, dispatch]);

  return (
    <div className="table-play">
      {state.reshuffledNotice ? <p className="result">Shoe reshuffled.</p> : null}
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
              onClick={() => dispatch({ type: 'ADD_CHIP', amount: chip })}
              disabled={state.phase === 'playing' || state.bankroll < state.bet + chip}
            >
              ${chip}
            </button>
          ))}
          <button type="button" className="chip chip-clear" onClick={() => dispatch({ type: 'CLEAR_BET' })}>
            Reset ${MIN_BET}
          </button>
        </div>
      ) : null}

      {state.phase === 'insurance' ? (
        <div className="action-row">
          <p>Dealer shows Ace. Insurance?</p>
          <button
            type="button"
            className="action-double"
            onClick={() => dispatch({ type: 'TAKE_INSURANCE', take: true })}
          >
            Take insurance (${insuranceBetAmount(state.bet)})
          </button>
          <button
            type="button"
            className="negative"
            onClick={() => dispatch({ type: 'TAKE_INSURANCE', take: false })}
          >
            No insurance
          </button>
        </div>
      ) : null}

      {showActions ? (
        <div className="action-row">
          <button type="button" className="positive" onClick={() => dispatch({ type: 'HIT' })}>
            Hit
          </button>
          <button type="button" className="negative" onClick={() => dispatch({ type: 'STAND' })}>
            Stand
          </button>
          <button
            type="button"
            className="action-double"
            onClick={() => dispatch({ type: 'DOUBLE' })}
            disabled={!canDouble(activeHand, state.bankroll)}
          >
            Double
          </button>
          <button
            type="button"
            className="action-split"
            onClick={() => dispatch({ type: 'SPLIT' })}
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
            onChange={(event) =>
              dispatch({ type: 'SET_AUTO_DEAL', value: event.target.checked })
            }
          />
          Auto-deal
        </label>
        <button
          type="button"
          className="positive"
          onClick={() => dispatch({ type: 'NEW_HAND' })}
          disabled={state.phase === 'playing' || state.phase === 'insurance'}
        >
          New Hand
        </button>
      </div>
    </div>
  );
}

export default Table;
