import Table from '../table/Table';
import './styles.css';

function App() {
  return (
    <div className="App">
      <header className="app-header">
        <span className="app-mark" aria-hidden>
          ♠
        </span>
        <h1 className="app-title">Blackjack Coach</h1>
      </header>
      <Table />
    </div>
  );
}

export default App;
