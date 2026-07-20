import type { ReactNode } from 'react';
import { HARD_CHART, PAIR_CHART, SOFT_CHART, DEALER_UP_KEYS, getBookAction } from '../../domain';
import type { Card } from '../../helpers/deck';
import { useGame } from '../../state';
import type { AppView } from '../../state';

const LEFT_NAV: { view: AppView; label: string }[] = [
  { view: 'play', label: 'Game' },
  { view: 'sessions', label: 'Sessions' },
  { view: 'strategy', label: 'Strategy' },
  { view: 'drills', label: 'Drills' },
  { view: 'insights', label: 'Insights' },
  { view: 'leaderboard', label: 'Leaderboard' },
];

const TOP_TABS: { view: AppView; label: string }[] = [
  { view: 'play', label: 'Play' },
  { view: 'practice', label: 'Practice' },
  { view: 'stats', label: 'Stats' },
];

function ChartTable({
  title,
  rows,
}: {
  title: string;
  rows: Array<{ label: string; codes: string[] }>;
}) {
  return (
    <section className="chart-block">
      <h3>{title}</h3>
      <div className="chart-scroll">
        <table className="strategy-table">
          <thead>
            <tr>
              <th> </th>
              {DEALER_UP_KEYS.map((up) => (
                <th key={up}>{up === 11 ? 'A' : up}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th>{row.label}</th>
                {row.codes.map((code, index) => (
                  <td key={`${row.label}-${index}`}>{code}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function StrategyPage() {
  const hardRows = Object.keys(HARD_CHART)
    .map(Number)
    .sort((a, b) => a - b)
    .map((total) => ({
      label: String(total),
      codes: DEALER_UP_KEYS.map((up) => HARD_CHART[total][up]),
    }));

  const softRows = Object.keys(SOFT_CHART)
    .map(Number)
    .sort((a, b) => a - b)
    .map((total) => ({
      label: `A${total - 11}`,
      codes: DEALER_UP_KEYS.map((up) => SOFT_CHART[total][up]),
    }));

  const pairRows = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2].map((rank) => ({
    label: rank === 11 ? 'A,A' : `${rank},${rank}`,
    codes: DEALER_UP_KEYS.map((up) => PAIR_CHART[rank][up]),
  }));

  return (
    <div className="page">
      <h2>Strategy chart</h2>
      <p>Multi-deck H17 · DAS · surrender codes fall back to Hit/Stand in play.</p>
      <ChartTable title="Hard totals" rows={hardRows} />
      <ChartTable title="Soft totals" rows={softRows} />
      <ChartTable title="Pairs" rows={pairRows} />
    </div>
  );
}

export function PracticePage() {
  const drills: Array<{ player: Card[]; dealer: Card; prompt: string }> = [
    {
      player: [
        { face: '10', suit: 'spade' },
        { face: '6', suit: 'heart' },
      ],
      dealer: { face: '6', suit: 'club' },
      prompt: 'Hard 16 vs 6',
    },
    {
      player: [
        { face: '8', suit: 'spade' },
        { face: '8', suit: 'heart' },
      ],
      dealer: { face: '10', suit: 'diamond' },
      prompt: 'Pair of 8s vs 10',
    },
    {
      player: [
        { face: 'A', suit: 'spade' },
        { face: '7', suit: 'club' },
      ],
      dealer: { face: '9', suit: 'heart' },
      prompt: 'Soft 18 vs 9',
    },
    {
      player: [
        { face: '5', suit: 'spade' },
        { face: '6', suit: 'diamond' },
      ],
      dealer: { face: '6', suit: 'heart' },
      prompt: 'Hard 11 vs 6',
    },
  ];

  return (
    <div className="page">
      <h2>Practice drills</h2>
      <p>Flash situations — what does The Book say?</p>
      <div className="drill-grid">
        {drills.map((drill) => {
          const advice = getBookAction(drill.player, drill.dealer, {
            canDouble: true,
            canSplit: true,
          });
          return (
            <article key={drill.prompt} className="drill-card">
              <h3>{drill.prompt}</h3>
              <p>
                {drill.player.map((c) => c.face).join(' + ')} vs dealer {drill.dealer.face}
              </p>
              <p className="drill-answer">
                Book: <strong>{advice.action.toUpperCase()}</strong>
              </p>
              <p className="drill-reason">{advice.reason}</p>
            </article>
          );
        })}
      </div>
    </div>
  );
}

export function StatsPage() {
  const { state, dispatch } = useGame();
  const { session } = state;
  const total = session.followedBook + session.wentWild;
  const accuracy = total === 0 ? 100 : Math.round((session.followedBook / total) * 1000) / 10;

  const mistakes = session.decisions
    .filter((d) => !d.followedBook)
    .reduce<Record<string, number>>((acc, d) => {
      const key = `${d.playerLabel} vs ${d.dealerUp === 11 ? 'A' : d.dealerUp}`;
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});

  const topMistakes = Object.entries(mistakes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);

  return (
    <div className="page">
      <h2>Stats & Insights</h2>
      <p>
        Book accuracy {accuracy}% across {total} decisions. W-L-T: {state.won}-{state.lost}-
        {state.tie}.
      </p>
      <h3>Common deviations</h3>
      {topMistakes.length === 0 ? (
        <p>No wild plays yet — keep going.</p>
      ) : (
        <ul>
          {topMistakes.map(([label, count]) => (
            <li key={label}>
              {label}: {count}
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={() => dispatch({ type: 'RESET_SESSION_STATS' })}>
        Reset session stats
      </button>
    </div>
  );
}

export function SessionsPage() {
  const { state } = useGame();
  const recent = [...state.session.decisions].slice(-20).reverse();

  return (
    <div className="page">
      <h2>Sessions</h2>
      <p>Recent decisions (persisted locally).</p>
      {recent.length === 0 ? (
        <p>No hands logged yet.</p>
      ) : (
        <ul className="session-log">
          {recent.map((d) => (
            <li key={d.id}>
              {d.followedBook ? '✓' : '✗'} {d.playerLabel} vs {d.dealerUp === 11 ? 'A' : d.dealerUp}:
              played {d.playerAction}, book {d.bookAction}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function StubPage({ title, body }: { title: string; body: string }) {
  return (
    <div className="page">
      <h2>{title}</h2>
      <p>{body}</p>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { state, dispatch } = useGame();

  return (
    <div className="shell">
      <header className="shell-top">
        <div className="brand">
          <span className="app-mark" aria-hidden>
            ♠
          </span>
          <span className="brand-name">Blackjack Coach</span>
        </div>
        <nav className="top-tabs" aria-label="Primary">
          {TOP_TABS.map((tab) => (
            <button
              key={tab.view}
              type="button"
              className={state.view === tab.view || (tab.view === 'play' && state.view === 'play') ? 'tab active' : 'tab'}
              onClick={() => dispatch({ type: 'SET_VIEW', view: tab.view })}
            >
              {tab.label}
            </button>
          ))}
        </nav>
        <div className="top-actions">
          <button type="button" onClick={() => dispatch({ type: 'TOGGLE_HIDE_BOOK' })}>
            {state.hideBook ? 'Show Book' : 'Hide Book'}
          </button>
          <span className="bankroll-chip">${state.bankroll.toFixed(0)}</span>
          <span className="avatar" title="Player">
            BC
          </span>
        </div>
      </header>

      <div className="shell-body">
        <nav className="left-nav" aria-label="Sections">
          {LEFT_NAV.map((item) => (
            <button
              key={item.view}
              type="button"
              className={state.view === item.view ? 'nav-item active' : 'nav-item'}
              onClick={() => dispatch({ type: 'SET_VIEW', view: item.view })}
            >
              {item.label}
            </button>
          ))}
          <p className="nav-tip">
            You don&apos;t need The Book to play. Test your instincts, have fun, and learn as you
            go.
          </p>
        </nav>
        <main className="shell-main">{children}</main>
      </div>
    </div>
  );
}
