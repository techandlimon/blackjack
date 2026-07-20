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
import { Button } from '../ui/Button';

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
  const showBetting = state.phase === 'betting' || state.phase === 'settled';
  const showHands =
    state.phase === 'playing' || state.phase === 'insurance' || state.phase === 'settled';
  const banner =
    state.reshuffledNotice && state.currentResult
      ? `Shoe reshuffled. ${state.currentResult}`
      : state.reshuffledNotice
        ? 'Shoe reshuffled.'
        : state.currentResult ?? '';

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
      <p className="table-banner" aria-live="polite">
        {banner}
      </p>

      <section className="table">
        <p className="felt-rules">
          BLACKJACK PAYS 3 TO 2 · DEALER MUST HIT SOFT 17 · INSURANCE PAYS 2 TO 1
        </p>

        <div className="table-hands">
          {showHands ? (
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
          ) : (
            <p className="table-hands-empty">Place your bet, then deal.</p>
          )}
        </div>

        <div className="bet-circle" aria-label={`Current bet ${state.bet}`}>
          ${state.bet}
        </div>
      </section>

      <div className="controls-slot" aria-live="polite">
        {showBetting ? (
          <>
            {CHIP_DENOMINATIONS.map((chip) => (
              <Button
                key={chip}
                variant="chip"
                onClick={() => dispatch({ type: 'ADD_CHIP', amount: chip })}
                disabled={state.phase === 'playing' || state.bankroll < state.bet + chip}
              >
                ${chip}
              </Button>
            ))}
            <Button variant="secondary" className="chip-clear" onClick={() => dispatch({ type: 'CLEAR_BET' })}>
              Reset ${MIN_BET}
            </Button>
          </>
        ) : null}

        {state.phase === 'insurance' ? (
          <>
            <p>Dealer shows Ace. Insurance?</p>
            <Button
              variant="double"
              onClick={() => dispatch({ type: 'TAKE_INSURANCE', take: true })}
            >
              Take insurance (${insuranceBetAmount(state.bet)})
            </Button>
            <Button variant="stand" onClick={() => dispatch({ type: 'TAKE_INSURANCE', take: false })}>
              No insurance
            </Button>
          </>
        ) : null}

        {showActions ? (
          <>
            <Button variant="hit" onClick={() => dispatch({ type: 'HIT' })}>
              Hit
            </Button>
            <Button variant="stand" onClick={() => dispatch({ type: 'STAND' })}>
              Stand
            </Button>
            <Button
              variant="double"
              onClick={() => dispatch({ type: 'DOUBLE' })}
              disabled={!canDouble(activeHand, state.bankroll)}
            >
              Double
            </Button>
            <Button
              variant="split"
              onClick={() => dispatch({ type: 'SPLIT' })}
              disabled={!canSplit(activeHand, state.playerHands.length, state.bankroll)}
            >
              Split
            </Button>
          </>
        ) : null}
      </div>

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
        <Button
          variant="primary"
          onClick={() => dispatch({ type: 'NEW_HAND' })}
          disabled={state.phase === 'playing' || state.phase === 'insurance'}
        >
          New Hand
        </Button>
      </div>
    </div>
  );
}

export default Table;
