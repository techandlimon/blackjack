import {
  actionLabel,
  canDouble,
  canSplit,
  evaluateHand,
  formatBookHeadline,
  getBookAction,
} from '../../domain';
import { useGame } from '../../state';
import { Button } from '../ui/Button';

function bookAccuracy(followed: number, wild: number): number {
  const total = followed + wild;
  if (total === 0) return 100;
  return Math.round((followed / total) * 1000) / 10;
}

export function BookPanel() {
  const { state, dispatch } = useGame();
  const hand = state.playerHands[state.activeHandIndex];
  const dealerUp = state.dealerHand?.[0];
  const playing = state.phase === 'playing' && hand && !hand.done;

  const advice =
    playing && dealerUp
      ? getBookAction(hand.cards, dealerUp, {
          canDouble: canDouble(hand, state.bankroll),
          canSplit: canSplit(hand, state.playerHands.length, state.bankroll),
        })
      : null;

  const { session } = state;
  const accuracy = bookAccuracy(session.followedBook, session.wentWild);
  const handsPlayed = session.followedBook + session.wentWild;
  const followedPct = handsPlayed === 0 ? 0 : Math.round((session.followedBook / handsPlayed) * 100);

  if (state.hideBook) {
    return (
      <aside className="book-panel book-panel-hidden">
        <Button variant="primary" onClick={() => dispatch({ type: 'TOGGLE_HIDE_BOOK' })}>
          Show The Book
        </Button>
        <p className="book-tip">You don&apos;t need The Book to play. Test your instincts.</p>
      </aside>
    );
  }

  return (
    <aside className="book-panel">
      <header className="book-header">
        <h2>The Book</h2>
        <Button variant="ghost" onClick={() => dispatch({ type: 'TOGGLE_HIDE_BOOK' })}>
          Hide
        </Button>
      </header>

      <div className="book-advice-slot">
        {advice ? (
          <div className="book-advice">
            <p className="book-context">
              Dealer shows {advice.dealerUp === 11 ? 'A' : advice.dealerUp} · Your hand{' '}
              {evaluateHand(hand.cards).total} ({hand.cards.map((c) => c.face).join(', ')})
            </p>
            <div className="book-banner">
              <strong>{formatBookHeadline(advice)}</strong>
              <span className={`confidence confidence-${advice.confidence}`}>
                Confidence: {advice.confidence}
              </span>
            </div>
            <p className="book-reason">{advice.reason}</p>
            {advice.recommendedWinRate != null && advice.alternate ? (
              <div className="book-compare">
                <div className="compare-card compare-good">
                  <span>{actionLabel(advice.action)}</span>
                  <strong>{advice.recommendedWinRate.toFixed(1)}%</strong>
                </div>
                <div className="compare-card compare-bad">
                  <span>{advice.alternate.label}</span>
                  <strong>{advice.alternate.winRate?.toFixed(1)}%</strong>
                </div>
              </div>
            ) : null}
            <Button
              variant="link"
              onClick={() => dispatch({ type: 'SET_VIEW', view: 'strategy' })}
            >
              View full strategy chart
            </Button>
          </div>
        ) : (
          <p className="book-idle">
            {state.phase === 'betting'
              ? 'Place a bet and deal a hand to see The Book.'
              : 'The Book updates on your decision.'}
          </p>
        )}
      </div>

      <section className="session-panel">
        <h3>This Session</h3>
        <ul>
          <li>Hands decisions: {handsPlayed}</li>
          <li>
            Followed The Book: {session.followedBook} ({followedPct}%)
          </li>
          <li>
            Went Wild: {session.wentWild} ({handsPlayed ? 100 - followedPct : 0}%)
          </li>
          <li>Book Accuracy: {accuracy}%</li>
          <li>
            Net units (book): {session.bookUnits >= 0 ? '+' : ''}
            {session.bookUnits.toFixed(1)}
          </li>
          <li>
            Net units (wild): {session.wildUnits >= 0 ? '+' : ''}
            {session.wildUnits.toFixed(1)}
          </li>
        </ul>
        <div
          className="donut"
          style={{
            background: `conic-gradient(var(--color-success) 0 ${followedPct}%, var(--color-danger) ${followedPct}% 100%)`,
          }}
          aria-label={`${followedPct}% book followed`}
        >
          <span>{followedPct}%</span>
        </div>
        <p className="book-tip">
          The Book is here to help, not to judge. Learn it, use it, then make it yours.
        </p>
      </section>
    </aside>
  );
}

export function KpiStrip() {
  const { state } = useGame();
  const { session } = state;
  const accuracy = bookAccuracy(session.followedBook, session.wentWild);
  const baseline = session.accuracyBaseline ?? accuracy;
  const delta = Math.round((accuracy - baseline) * 10) / 10;

  return (
    <div className="kpi-strip">
      <div className="kpi">
        <span className="kpi-label">Book Accuracy</span>
        <strong>{accuracy}%</strong>
        <span className={delta >= 0 ? 'kpi-up' : 'kpi-down'}>
          {delta >= 0 ? '+' : ''}
          {delta}% this session
        </span>
      </div>
      <div className="kpi">
        <span className="kpi-label">By-The-Book Result</span>
        <strong>
          {session.bookUnits >= 0 ? '+' : ''}
          {session.bookUnits.toFixed(1)} Units
        </strong>
      </div>
      <div className="kpi">
        <span className="kpi-label">Wild Result</span>
        <strong>
          {session.wildUnits >= 0 ? '+' : ''}
          {session.wildUnits.toFixed(1)} Units
        </strong>
      </div>
      <div className="kpi">
        <span className="kpi-label">Current Streak</span>
        <strong>{session.currentStreak}</strong>
        <span className="kpi-muted">Best: {session.bestStreak}</span>
      </div>
    </div>
  );
}
