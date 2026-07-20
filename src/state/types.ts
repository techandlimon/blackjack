import type { Card } from '../helpers/deck';
import type { PlayerHand, Shoe } from '../domain';
import type { BookAction } from '../domain/strategy';

export type Phase = 'betting' | 'insurance' | 'playing' | 'settled';

export type AppView =
  | 'play'
  | 'practice'
  | 'stats'
  | 'strategy'
  | 'sessions'
  | 'drills'
  | 'insights'
  | 'leaderboard';

export type DecisionRecord = {
  id: string;
  at: number;
  handType: string;
  playerLabel: string;
  dealerUp: number;
  bookAction: BookAction;
  playerAction: BookAction;
  followedBook: boolean;
};

export type SessionStats = {
  decisions: DecisionRecord[];
  followedBook: number;
  wentWild: number;
  bookUnits: number;
  wildUnits: number;
  currentStreak: number;
  bestStreak: number;
  /** Accuracy at start of this browser session (for delta display). */
  accuracyBaseline: number | null;
};

export type GameState = {
  shoe: Shoe;
  bankroll: number;
  bet: number;
  playerHands: PlayerHand[];
  activeHandIndex: number;
  dealerHand?: Card[];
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
  /** UI / coaching */
  hideBook: boolean;
  view: AppView;
  session: SessionStats;
  /** Hands in current round that followed the book (for unit attribution). */
  roundFollowedBook: boolean;
};

export type GameAction =
  | { type: 'ADD_CHIP'; amount: number }
  | { type: 'CLEAR_BET' }
  | { type: 'NEW_HAND' }
  | { type: 'TAKE_INSURANCE'; take: boolean }
  | { type: 'HIT' }
  | { type: 'STAND' }
  | { type: 'DOUBLE' }
  | { type: 'SPLIT' }
  | { type: 'SET_AUTO_DEAL'; value: boolean }
  | { type: 'TOGGLE_HIDE_BOOK' }
  | { type: 'SET_VIEW'; view: AppView }
  | { type: 'RECORD_DECISION'; decision: DecisionRecord }
  | { type: 'APPLY_ROUND_UNITS'; netUnits: number }
  | { type: 'RESET_SESSION_STATS' };
