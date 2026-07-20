import { getBookAction, type BookAction } from '../domain/strategy';
import { canDouble, canSplit } from '../domain';
import type { DecisionRecord, GameAction, GameState } from './types';
import {
  addChip,
  clearBet,
  createInitialState,
  doubleDown,
  hit,
  newHand,
  split,
  stand,
  takeInsurance,
} from './transitions';

const STORAGE_KEY = 'thebjbook-session-v1';
const LEGACY_STORAGE_KEY = 'blackjack-coach-session-v1';

export const loadPersistedSession = (): GameState['session'] | null => {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as GameState['session'];
  } catch {
    return null;
  }
};

export const persistSession = (session: GameState['session']): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore quota / private mode
  }
};

const withDecision = (state: GameState, playerAction: BookAction): GameState => {
  const hand = state.playerHands[state.activeHandIndex];
  const dealerUp = state.dealerHand?.[0];
  if (!hand || !dealerUp || state.phase !== 'playing') return state;

  const advice = getBookAction(hand.cards, dealerUp, {
    canDouble: canDouble(hand, state.bankroll),
    canSplit: canSplit(hand, state.playerHands.length, state.bankroll),
  });

  const followedBook = advice.action === playerAction;
  const decision: DecisionRecord = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    at: Date.now(),
    handType: advice.handType,
    playerLabel: advice.playerLabel,
    dealerUp: advice.dealerUp,
    bookAction: advice.action,
    playerAction,
    followedBook,
  };

  const session = { ...state.session, decisions: [...state.session.decisions, decision] };
  if (session.accuracyBaseline === null) {
    session.accuracyBaseline = 100;
  }

  if (followedBook) {
    session.followedBook += 1;
    session.currentStreak += 1;
    session.bestStreak = Math.max(session.bestStreak, session.currentStreak);
  } else {
    session.wentWild += 1;
    session.currentStreak = 0;
  }

  return {
    ...state,
    session,
    roundFollowedBook: state.roundFollowedBook && followedBook,
  };
};

export const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'ADD_CHIP':
      return addChip(state, action.amount);
    case 'CLEAR_BET':
      return clearBet(state);
    case 'NEW_HAND':
      return newHand(state);
    case 'TAKE_INSURANCE':
      return takeInsurance(state, action.take);
    case 'HIT': {
      const tracked = withDecision(state, 'hit');
      return hit(tracked);
    }
    case 'STAND': {
      const tracked = withDecision(state, 'stand');
      return stand(tracked);
    }
    case 'DOUBLE': {
      const tracked = withDecision(state, 'double');
      return doubleDown(tracked);
    }
    case 'SPLIT': {
      const tracked = withDecision(state, 'split');
      return split(tracked);
    }
    case 'SET_AUTO_DEAL':
      return { ...state, autoDeal: action.value };
    case 'TOGGLE_HIDE_BOOK':
      return { ...state, hideBook: !state.hideBook };
    case 'SET_VIEW':
      return { ...state, view: action.view };
    case 'RECORD_DECISION':
      return withDecision(state, action.decision.playerAction);
    case 'RESET_SESSION_STATS':
      return {
        ...state,
        session: {
          ...createInitialState().session,
          accuracyBaseline: null,
        },
      };
    case 'APPLY_ROUND_UNITS':
      return state;
    default:
      return state;
  }
};

export { createInitialState } from './transitions';
