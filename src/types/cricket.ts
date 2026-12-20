export type PlayerRole = 'Batter' | 'Bowler' | 'All-Rounder' | 'Wicket-Keeper';

export type CrestIcon = 'crown' | 'flame' | 'shield' | 'zap' | 'trophy' | 'star' | 'swords';
export type CrestShape = 'shield' | 'hex' | 'circle' | 'diamond';

export interface Player {
  id: string;
  name: string;
  role: PlayerRole;
  jerseyNumber: number;
  battingStyle?: 'Right-Hand' | 'Left-Hand';
  bowlingStyle?: string;
}

export type PaymentMethod = 'upi' | 'bank_transfer' | 'cash';
export type PaymentStatus = 'verified' | 'pending' | 'unpaid';

export interface EntryFeeConfig {
  amount: number;
  currencySymbol: string;
  upiId: string;
  accountName: string;
  cashCounterNote: string;
  deadlineText: string;
  refundPolicy: string;
}

export interface Team {
  id: string;
  name: string;
  shortName: string; // 2-4 uppercase chars
  village: string;
  captainName: string;
  primaryColor: string; // #RRGGBB
  secondaryColor: string; // #RRGGBB
  logoType: 'image' | 'crest';
  logoUrl?: string;
  crestIcon?: CrestIcon;
  crestShape?: CrestShape;
  players: Player[];
  entryStatus: 'confirmed' | 'pending';
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentMethod;
  paymentAmount?: number;
  paymentRef?: string;
  payerName?: string;
  paidAtMs?: number;
  ownerId?: string;
  createdAtMs: number;
}

export type ExtraType = 'none' | 'wide' | 'noball' | 'bye' | 'legbye';

export type DismissalType =
  | 'bowled'
  | 'caught'
  | 'lbw'
  | 'run_out'
  | 'stumped'
  | 'hit_wicket';

export interface BallEvent {
  id: string;
  innings: 1 | 2;
  seq: number;
  overNumber: number; // 0-indexed completed overs before this ball
  ballInOver: number; // 1-6 for legal balls, 0 for wides/no-balls
  batRuns: number; // runs off bat (or bye/legbye runs when extraType is bye/legbye)
  extras: number; // penalty runs (1 for wide/noball, or bye/legbye total)
  extraType: ExtraType;
  isLegal: boolean;
  isWicket: boolean;
  dismissalType?: DismissalType;
  dismissedPlayerId?: string;
  dismissedPlayerName?: string;
  fielderName?: string;
  strikerId: string;
  strikerName: string;
  nonStrikerId: string;
  nonStrikerName: string;
  bowlerId: string;
  bowlerName: string;
  commentary: string;
  timestampMs: number;
}

export interface Match {
  id: string;
  matchNumber: number;
  stage: string;
  teamAId: string;
  teamBId: string;
  oversLimit: number;
  venue: string;
  scheduledAt: string;
  status: 'upcoming' | 'live' | 'completed';
  tossWinnerId?: string;
  tossDecision?: 'bat' | 'bowl';
  battingFirstTeamId?: string;
  currentInnings: 1 | 2;
  strikerId?: string;
  nonStrikerId?: string;
  currentBowlerId?: string;
  balls: BallEvent[];
  resultText?: string;
  winnerTeamId?: string;
  ownerId?: string;
  updatedAtMs: number;
}

export type HighlightCategory = 'six' | 'four' | 'wicket' | 'milestone' | 'result' | 'custom';

export interface Highlight {
  id: string;
  matchId: string;
  category: HighlightCategory;
  title: string;
  description: string;
  overLabel: string;
  playerName: string;
  teamShortName: string;
  timestampMs: number;
}

export interface InningsSummary {
  battingTeamId: string;
  bowlingTeamId: string;
  runs: number;
  wickets: number;
  legalBalls: number;
  oversText: string;
  runRate: number;
  extras: number;
  fours: number;
  sixes: number;
  wides: number;
  noBalls: number;
  byes: number;
  legByes: number;
  isComplete: boolean;
  battingLines: BatterMatchLine[];
  bowlingLines: BowlerMatchLine[];
  recentBalls: BallEvent[];
  fallOfWickets: FallOfWicket[];
}

export interface BatterMatchLine {
  playerId: string;
  playerName: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
  isOut: boolean;
  dismissalText: string;
  order: number;
}

export interface BowlerMatchLine {
  playerId: string;
  playerName: string;
  legalBalls: number;
  oversText: string;
  runsConceded: number;
  wickets: number;
  wides: number;
  noBalls: number;
  economy: number;
  order: number;
}

export interface FallOfWicket {
  wicketNumber: number;
  score: number;
  overText: string;
  batterName: string;
}

export interface PointsRow {
  team: Team;
  played: number;
  won: number;
  lost: number;
  tied: number;
  points: number;
  runsFor: number;
  oversFacedBalls: number;
  runsAgainst: number;
  oversBowledBalls: number;
  nrr: number;
  form: ('W' | 'L' | 'T')[];
}

export interface PlayerAggregateStat {
  playerId: string;
  playerName: string;
  teamId: string;
  teamName: string;
  teamShortName: string;
  teamColor: string;
  role: PlayerRole;
  matches: number;
  inningsBatted: number;
  runs: number;
  ballsFaced: number;
  fours: number;
  sixes: number;
  highestScore: number;
  notOuts: number;
  fifties: number;
  thirties: number;
  battingAverage: number;
  strikeRate: number;
  wickets: number;
  ballsBowled: number;
  runsConceded: number;
  bowlingEconomy: number;
  bowlingAverage: number;
  bestBowlingWickets: number;
  bestBowlingRuns: number;
  bestBowlingText: string;
}
