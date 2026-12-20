import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computePlayerStats,
  computePointsTable,
  computeRequiredRunRate,
  computeRunRate,
  deriveMatchResult,
  formatBallChip,
  formatOvers,
  shouldSwapStrike,
  summarizeInnings,
  validatePaymentCriteria,
  validateTeamEntryInput,
} from './cricketEngine';
import { BallEvent, Match, Team } from '../types/cricket';

const makeTeam = (id: string, name: string, shortName: string, playerCount = 6): Team => ({
  id,
  name,
  shortName,
  village: 'Karutola',
  captainName: 'Captain',
  primaryColor: '#0D6E4C',
  secondaryColor: '#E5A93C',
  logoType: 'crest',
  players: Array.from({ length: playerCount }, (_, idx) => ({
    id: `${id}-p${idx + 1}`,
    name: `${shortName} Player ${idx + 1}`,
    role: idx < 2 ? 'Batter' : idx < 4 ? 'All-Rounder' : 'Bowler',
    jerseyNumber: idx + 1,
  })),
  entryStatus: 'confirmed',
  createdAtMs: 1000,
});

const makeBall = (overrides: Partial<BallEvent>): BallEvent => ({
  id: `b-${overrides.seq ?? 1}`,
  innings: 1,
  seq: 1,
  overNumber: 0,
  ballInOver: 1,
  batRuns: 0,
  extras: 0,
  extraType: 'none',
  isLegal: true,
  isWicket: false,
  strikerId: 't1-p1',
  strikerName: 'T1 Player 1',
  nonStrikerId: 't1-p2',
  nonStrikerName: 'T1 Player 2',
  bowlerId: 't2-p5',
  bowlerName: 'T2 Player 5',
  commentary: 'Dot ball',
  timestampMs: 1000,
  ...overrides,
});

test('formatOvers converts legal balls accurately', () => {
  assert.equal(formatOvers(0), '0.0');
  assert.equal(formatOvers(5), '0.5');
  assert.equal(formatOvers(6), '1.0');
  assert.equal(formatOvers(14), '2.2');
});

test('run rate and required run rate compute cleanly', () => {
  assert.equal(computeRunRate(45, 30), 9);
  assert.equal(computeRunRate(0, 0), 0);
  assert.equal(computeRequiredRunRate(100, 76, 36, 8), 12);
});

test('shouldSwapStrike handles odd runs and end of over', () => {
  assert.equal(shouldSwapStrike(makeBall({ batRuns: 1, isLegal: true }), 1), true);
  assert.equal(shouldSwapStrike(makeBall({ batRuns: 2, isLegal: true }), 2), false);
  // End of over flips odd back to false, even to true
  assert.equal(shouldSwapStrike(makeBall({ batRuns: 1, isLegal: true }), 6), false);
  assert.equal(shouldSwapStrike(makeBall({ batRuns: 0, isLegal: true }), 6), true);
  // Wide doesn't trigger end of over swap
  assert.equal(
    shouldSwapStrike(makeBall({ extraType: 'wide', extras: 1, batRuns: 0, isLegal: false }), 6),
    false
  );
});

test('summarizeInnings accounts for extras, boundaries, and wickets', () => {
  const t1 = makeTeam('t1', 'Karutola Kings', 'KTK');
  const t2 = makeTeam('t2', 'Bhadra Strikers', 'BDS');
  const match: Match = {
    id: 'm1',
    matchNumber: 1,
    stage: 'League',
    teamAId: 't1',
    teamBId: 't2',
    oversLimit: 6,
    venue: 'Main Ground',
    scheduledAt: 'Today',
    status: 'live',
    battingFirstTeamId: 't1',
    currentInnings: 1,
    balls: [
      makeBall({ seq: 1, batRuns: 4 }),
      makeBall({ seq: 2, ballInOver: 2, batRuns: 6 }),
      makeBall({ seq: 3, ballInOver: 0, extraType: 'wide', extras: 1, isLegal: false }),
      makeBall({
        seq: 4,
        ballInOver: 3,
        isWicket: true,
        dismissalType: 'bowled',
        dismissedPlayerId: 't1-p1',
        dismissedPlayerName: 'T1 Player 1',
      }),
    ],
    updatedAtMs: 1000,
  };

  const summary = summarizeInnings(match, 1, new Map([[t1.id, t1], [t2.id, t2]]));
  assert.equal(summary.runs, 11);
  assert.equal(summary.wickets, 1);
  assert.equal(summary.legalBalls, 3);
  assert.equal(summary.oversText, '0.3');
  assert.equal(summary.fours, 1);
  assert.equal(summary.sixes, 1);
  assert.equal(summary.wides, 1);
  assert.equal(summary.battingLines[0].isOut, true);
  assert.equal(summary.bowlingLines[0].wickets, 1);
  assert.equal(formatBallChip(match.balls[2]), 'WD');
  assert.equal(formatBallChip(match.balls[3]), 'W');
});

test('computePointsTable sorts by points then NRR accurately', () => {
  const t1 = makeTeam('t1', 'Karutola Kings', 'KTK');
  const t2 = makeTeam('t2', 'Bhadra Strikers', 'BDS');
  const t3 = makeTeam('t3', 'Nadi Warriors', 'NDW');

  const m1: Match = {
    id: 'm1',
    matchNumber: 1,
    stage: 'League',
    teamAId: 't1',
    teamBId: 't2',
    oversLimit: 2,
    venue: 'Main',
    scheduledAt: 'Day 1',
    status: 'completed',
    battingFirstTeamId: 't1',
    currentInnings: 2,
    winnerTeamId: 't1',
    balls: [
      ...Array.from({ length: 12 }, (_, i) =>
        makeBall({ seq: i + 1, innings: 1, overNumber: Math.floor(i / 6), ballInOver: (i % 6) + 1, batRuns: 2 })
      ),
      ...Array.from({ length: 12 }, (_, i) =>
        makeBall({
          seq: 20 + i,
          innings: 2,
          strikerId: 't2-p1',
          strikerName: 'T2 Player 1',
          nonStrikerId: 't2-p2',
          nonStrikerName: 'T2 Player 2',
          bowlerId: 't1-p5',
          bowlerName: 'T1 Player 5',
          overNumber: Math.floor(i / 6),
          ballInOver: (i % 6) + 1,
          batRuns: 1,
        })
      ),
    ],
    updatedAtMs: 1000,
  };

  const result = deriveMatchResult(m1, new Map([[t1.id, t1], [t2.id, t2], [t3.id, t3]]));
  assert.equal(result.winnerTeamId, 't1');
  assert.match(result.resultText, /12 runs/);

  const table = computePointsTable([t1, t2, t3], [m1]);
  assert.equal(table[0].team.id, 't1');
  assert.equal(table[0].points, 2);
  assert.equal(table[0].nrr, 6);
  assert.equal(table[2].team.id, 't2');
  assert.equal(table[2].nrr, -6);

  const stats = computePlayerStats([t1, t2, t3], [m1]);
  const topBatter = stats.find((p) => p.playerId === 't1-p1');
  assert.equal(topBatter?.runs, 24);
  assert.equal(topBatter?.strikeRate, 200);
});

test('validateTeamEntryInput catches invalid inputs', () => {
  assert.ok(
    validateTeamEntryInput({
      name: '',
      shortName: 'KTK',
      village: 'Karutola',
      captainName: 'Ravi',
      playerNames: ['Ravi', 'Amit'],
    })
  );
  assert.ok(
    validateTeamEntryInput({
      name: 'New XI',
      shortName: 'a!',
      village: 'Karutola',
      captainName: 'Ravi',
      playerNames: ['Ravi', 'Amit'],
    })
  );
  assert.equal(
    validateTeamEntryInput({
      name: 'New XI',
      shortName: 'NX',
      village: 'Karutola East',
      captainName: 'Ravi',
      playerNames: ['Ravi', 'Amit', 'Suresh'],
    }),
    null
  );
});

test('validatePaymentCriteria enforces fee, payer, reference, and terms across methods', () => {
  // Underpayment rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'upi',
      amountPaid: 1000,
      payerName: 'Sandeep Patel',
      paymentRef: 'UTR1234567890',
      agreedToTerms: true,
    })
  );

  // Missing payer name rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'upi',
      amountPaid: 1500,
      payerName: 'A',
      paymentRef: 'UTR1234567890',
      agreedToTerms: true,
    })
  );

  // Invalid / short UPI ref rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'upi',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: '123',
      agreedToTerms: true,
    })
  );

  // Invalid characters in UPI ref rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'upi',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: 'UTR 12345!',
      agreedToTerms: true,
    })
  );

  // Bank transfer too short rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'bank_transfer',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: 'AB12',
      agreedToTerms: true,
    })
  );

  // Cash missing receipt / collector rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'cash',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: ' ',
      agreedToTerms: true,
    })
  );

  // Unchecked terms rejected
  assert.ok(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'upi',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: 'UTR998877665544',
      agreedToTerms: false,
    })
  );

  // Valid submissions across all 3 methods
  assert.equal(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'upi',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: 'UTR998877665544',
      agreedToTerms: true,
    }),
    null
  );
  assert.equal(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'bank_transfer',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: 'IMPS 504291008812',
      agreedToTerms: true,
    }),
    null
  );
  assert.equal(
    validatePaymentCriteria({
      requiredAmount: 1500,
      paymentMethod: 'cash',
      amountPaid: 1500,
      payerName: 'Sandeep Patel',
      paymentRef: 'RCPT-209 · Ground Desk',
      agreedToTerms: true,
    }),
    null
  );
});

