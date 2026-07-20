import { GameProvider, useGame } from '../../state';
import { AppShell, PracticePage, SessionsPage, StatsPage, StrategyPage, StubPage } from '../shell/AppShell';
import { BookPanel, KpiStrip } from '../book/BookPanel';
import Table from '../table/Table';
import './styles.css';

function PlayView() {
  return (
    <div className="play-layout">
      <div className="play-main">
        <KpiStrip />
        <Table />
      </div>
      <BookPanel />
    </div>
  );
}

function RoutedView() {
  const { state } = useGame();

  switch (state.view) {
    case 'practice':
    case 'drills':
      return <PracticePage />;
    case 'stats':
    case 'insights':
      return <StatsPage />;
    case 'strategy':
      return <StrategyPage />;
    case 'sessions':
      return <SessionsPage />;
    case 'leaderboard':
      return (
        <StubPage
          title="Leaderboard"
          body="Multiplayer leaderboards come later. See docs/MULTIPLAYER.md for the plan."
        />
      );
    case 'play':
    default:
      return <PlayView />;
  }
}

function App() {
  return (
    <GameProvider>
      <div className="App">
        <AppShell>
          <RoutedView />
        </AppShell>
      </div>
    </GameProvider>
  );
}

export default App;
