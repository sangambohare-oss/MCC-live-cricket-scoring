import { BallEvent, EntryFeeConfig, Highlight, Match, Team } from '../types/cricket';
import { buildBallCommentary, createHighlightFromBall, deriveMatchResult } from '../utils/cricketEngine';

export const HERO_GROUND_IMAGE = '/src/assets/images/hero_cricket_ground_1797763288218.jpg';

export const DEFAULT_ENTRY_FEE_CONFIG: EntryFeeConfig = {
  amount: 1500,
  currencySymbol: '₹',
  upiId: 'mcckarutola@upi',
  accountName: 'MCC Karutola Tournament Committee',
  cashCounterNote: 'Submit entry fee to the organizing desk at Karutola Ground (9 AM – 5 PM).',
  deadlineText: 'Registration closes 24 hours before fixtures lock',
  refundPolicy: 'Entry fee is confirmed upon organizer verification and non-refundable once the fixture draw is published.',
};

export const SEED_TEAMS: Team[] = [
  {
    id: 'team-karutola-kings',
    name: 'Karutola Kings',
    shortName: 'KTK',
    village: 'Main Karutola Ward',
    captainName: 'Rohit Verma',
    primaryColor: '#0D6E4C',
    secondaryColor: '#E5A93C',
    logoType: 'image',
    logoUrl: '/src/assets/images/logo_karutola_kings_1797763288881.jpg',
    crestIcon: 'crown',
    crestShape: 'shield',
    entryStatus: 'confirmed',
    paymentStatus: 'verified',
    paymentMethod: 'upi',
    paymentAmount: 1500,
    paymentRef: 'UTR435109221104',
    payerName: 'Rohit Verma',
    paidAtMs: 1765000001000,
    createdAtMs: 1765000001000,
    players: [
      { id: 'ktk-1', name: 'Rohit Verma', role: 'All-Rounder', jerseyNumber: 7 },
      { id: 'ktk-2', name: 'Arjun Patel', role: 'Batter', jerseyNumber: 18 },
      { id: 'ktk-3', name: 'Deepak Yadav', role: 'Wicket-Keeper', jerseyNumber: 12 },
      { id: 'ktk-4', name: 'Suresh Thakur', role: 'Batter', jerseyNumber: 45 },
      { id: 'ktk-5', name: 'Vikram Singh', role: 'All-Rounder', jerseyNumber: 9 },
      { id: 'ktk-6', name: 'Manoj Nishad', role: 'Bowler', jerseyNumber: 24 },
      { id: 'ktk-7', name: 'Prakash Sahu', role: 'Bowler', jerseyNumber: 11 },
      { id: 'ktk-8', name: 'Karan Bohare', role: 'Bowler', jerseyNumber: 33 },
    ],
  },
  {
    id: 'team-bhadra-strikers',
    name: 'Bhadra Strikers',
    shortName: 'BDS',
    village: 'Bhadra Tola',
    captainName: 'Ankit Sharma',
    primaryColor: '#B92B27',
    secondaryColor: '#CBD5E1',
    logoType: 'image',
    logoUrl: '/src/assets/images/logo_bhadra_strikers_1797763290086.jpg',
    crestIcon: 'flame',
    crestShape: 'shield',
    entryStatus: 'confirmed',
    paymentStatus: 'verified',
    paymentMethod: 'upi',
    paymentAmount: 1500,
    paymentRef: 'UTR435109221882',
    payerName: 'Ankit Sharma',
    paidAtMs: 1765000002000,
    createdAtMs: 1765000002000,
    players: [
      { id: 'bds-1', name: 'Ankit Sharma', role: 'Batter', jerseyNumber: 10 },
      { id: 'bds-2', name: 'Nikhil Tiwari', role: 'All-Rounder', jerseyNumber: 14 },
      { id: 'bds-3', name: 'Ramesh Dewangan', role: 'Wicket-Keeper', jerseyNumber: 5 },
      { id: 'bds-4', name: 'Gaurav Mishra', role: 'Batter', jerseyNumber: 21 },
      { id: 'bds-5', name: 'Harish Netam', role: 'All-Rounder', jerseyNumber: 8 },
      { id: 'bds-6', name: 'Pankaj Lodhi', role: 'Bowler', jerseyNumber: 17 },
      { id: 'bds-7', name: 'Sunil Korku', role: 'Bowler', jerseyNumber: 29 },
      { id: 'bds-8', name: 'Dinesh Markam', role: 'Bowler', jerseyNumber: 4 },
    ],
  },
  {
    id: 'team-nadi-warriors',
    name: 'Nadi Warriors',
    shortName: 'NDW',
    village: 'Nadi Paar',
    captainName: 'Santosh Gond',
    primaryColor: '#0E7490',
    secondaryColor: '#F59E0B',
    logoType: 'image',
    logoUrl: '/src/assets/images/logo_nadi_warriors_1797763288555.jpg',
    crestIcon: 'zap',
    crestShape: 'hex',
    entryStatus: 'confirmed',
    paymentStatus: 'verified',
    paymentMethod: 'bank_transfer',
    paymentAmount: 1500,
    paymentRef: 'IMPS504281993012',
    payerName: 'Santosh Gond',
    paidAtMs: 1765000003000,
    createdAtMs: 1765000003000,
    players: [
      { id: 'ndw-1', name: 'Santosh Gond', role: 'All-Rounder', jerseyNumber: 1 },
      { id: 'ndw-2', name: 'Vivek Mandavi', role: 'Batter', jerseyNumber: 16 },
      { id: 'ndw-3', name: 'Ajay Baghel', role: 'Wicket-Keeper', jerseyNumber: 22 },
      { id: 'ndw-4', name: 'Kamlesh Sori', role: 'Batter', jerseyNumber: 3 },
      { id: 'ndw-5', name: 'Mohan Dhruv', role: 'All-Rounder', jerseyNumber: 19 },
      { id: 'ndw-6', name: 'Ravindra Sinha', role: 'Bowler', jerseyNumber: 28 },
      { id: 'ndw-7', name: 'Yogesh Verma', role: 'Bowler', jerseyNumber: 31 },
      { id: 'ndw-8', name: 'Lalit Kumar', role: 'Bowler', jerseyNumber: 15 },
    ],
  },
  {
    id: 'team-pipal-titans',
    name: 'Pipal Titans',
    shortName: 'PPT',
    village: 'Pipal Chowk',
    captainName: 'Mahesh Joshi',
    primaryColor: '#166534',
    secondaryColor: '#D4A037',
    logoType: 'image',
    logoUrl: '/src/assets/images/logo_pipal_titans_1797763288953.jpg',
    crestIcon: 'shield',
    crestShape: 'shield',
    entryStatus: 'confirmed',
    paymentStatus: 'verified',
    paymentMethod: 'upi',
    paymentAmount: 1500,
    paymentRef: 'UTR435109445210',
    payerName: 'Mahesh Joshi',
    paidAtMs: 1765000004000,
    createdAtMs: 1765000004000,
    players: [
      { id: 'ppt-1', name: 'Mahesh Joshi', role: 'Batter', jerseyNumber: 6 },
      { id: 'ppt-2', name: 'Rahul Chouhan', role: 'All-Rounder', jerseyNumber: 13 },
      { id: 'ppt-3', name: 'Tarun Pandey', role: 'Wicket-Keeper', jerseyNumber: 23 },
      { id: 'ppt-4', name: 'Ashok Thakur', role: 'Batter', jerseyNumber: 27 },
      { id: 'ppt-5', name: 'Hemant Sahu', role: 'All-Rounder', jerseyNumber: 2 },
      { id: 'ppt-6', name: 'Chandan Rajput', role: 'Bowler', jerseyNumber: 40 },
      { id: 'ppt-7', name: 'Brijesh Verma', role: 'Bowler', jerseyNumber: 55 },
      { id: 'ppt-8', name: 'Sanjay Patel', role: 'Bowler', jerseyNumber: 36 },
    ],
  },
  {
    id: 'team-khet-blasters',
    name: 'Khet Blasters',
    shortName: 'KHB',
    village: 'Khet Marg',
    captainName: 'Devendra Kushwaha',
    primaryColor: '#C2410C',
    secondaryColor: '#FBBF24',
    logoType: 'image',
    logoUrl: '/src/assets/images/logo_khet_blasters_1797763290260.jpg',
    crestIcon: 'flame',
    crestShape: 'circle',
    entryStatus: 'confirmed',
    paymentStatus: 'verified',
    paymentMethod: 'cash',
    paymentAmount: 1500,
    paymentRef: 'RCPT-104 · Ground Desk',
    payerName: 'Devendra Kushwaha',
    paidAtMs: 1765000005000,
    createdAtMs: 1765000005000,
    players: [
      { id: 'khb-1', name: 'Devendra Kushwaha', role: 'All-Rounder', jerseyNumber: 11 },
      { id: 'khb-2', name: 'Pramod Banjare', role: 'Batter', jerseyNumber: 25 },
      { id: 'khb-3', name: 'Jitendra Kashyap', role: 'Wicket-Keeper', jerseyNumber: 32 },
      { id: 'khb-4', name: 'Naresh Tandon', role: 'Batter', jerseyNumber: 19 },
      { id: 'khb-5', name: 'Mukesh Rawat', role: 'All-Rounder', jerseyNumber: 44 },
      { id: 'khb-6', name: 'Ganesh Bhaskar', role: 'Bowler', jerseyNumber: 51 },
      { id: 'khb-7', name: 'Raju Markam', role: 'Bowler', jerseyNumber: 88 },
      { id: 'khb-8', name: 'Vinod Ahirwar', role: 'Bowler', jerseyNumber: 62 },
    ],
  },
  {
    id: 'team-surya-xi',
    name: 'Surya XI',
    shortName: 'SRX',
    village: 'Purva Basti',
    captainName: 'Abhishek Dubey',
    primaryColor: '#A16207',
    secondaryColor: '#FEF08A',
    logoType: 'crest',
    crestIcon: 'star',
    crestShape: 'diamond',
    entryStatus: 'confirmed',
    paymentStatus: 'verified',
    paymentMethod: 'bank_transfer',
    paymentAmount: 1500,
    paymentRef: 'NEFT504282771409',
    payerName: 'Abhishek Dubey',
    paidAtMs: 1765000006000,
    createdAtMs: 1765000006000,
    players: [
      { id: 'srx-1', name: 'Abhishek Dubey', role: 'Batter', jerseyNumber: 1 },
      { id: 'srx-2', name: 'Shyam Sunder', role: 'All-Rounder', jerseyNumber: 7 },
      { id: 'srx-3', name: 'Rakesh Tiwari', role: 'Wicket-Keeper', jerseyNumber: 18 },
      { id: 'srx-4', name: 'Sumit Verma', role: 'Batter', jerseyNumber: 10 },
      { id: 'srx-5', name: 'Vikas Sahu', role: 'All-Rounder', jerseyNumber: 20 },
      { id: 'srx-6', name: 'Amit Gautam', role: 'Bowler', jerseyNumber: 30 },
      { id: 'srx-7', name: 'Neeraj Singh', role: 'Bowler', jerseyNumber: 42 },
      { id: 'srx-8', name: 'Omprakash Sen', role: 'Bowler', jerseyNumber: 49 },
    ],
  },
];

interface BallScript {
  batRuns?: number;
  extraType?: BallEvent['extraType'];
  extras?: number;
  isWicket?: boolean;
  dismissalType?: BallEvent['dismissalType'];
  fielderName?: string;
}

function buildInningsFromScript(
  matchId: string,
  innings: 1 | 2,
  battingTeam: Team,
  bowlingTeam: Team,
  startSeq: number,
  baseTimestamp: number,
  script: BallScript[]
): {
  balls: BallEvent[];
  strikerId: string;
  nonStrikerId: string;
  bowlerId: string;
} {
  const balls: BallEvent[] = [];
  let strikerIdx = 0;
  let nonStrikerIdx = 1;
  let nextBatterIdx = 2;
  const bowlerIndices = [5, 6, 7, 4];
  let bowlerPtr = 0;
  let legalBalls = 0;
  let seq = startSeq;

  script.forEach((step, idx) => {
    const striker = battingTeam.players[strikerIdx] || battingTeam.players[0];
    const nonStriker = battingTeam.players[nonStrikerIdx] || battingTeam.players[1];
    const bowler = bowlingTeam.players[bowlerIndices[bowlerPtr % bowlerIndices.length]] || bowlingTeam.players[0];

    const extraType = step.extraType || 'none';
    const isLegal = extraType !== 'wide' && extraType !== 'noball';
    const batRuns = step.batRuns ?? 0;
    const extras =
      step.extras ??
      (extraType === 'wide' || extraType === 'noball'
        ? 1
        : extraType === 'bye' || extraType === 'legbye'
          ? Math.max(1, batRuns)
          : 0);

    const overNumber = Math.floor(legalBalls / 6);
    const ballInOver = isLegal ? (legalBalls % 6) + 1 : 0;

    const commentary = buildBallCommentary({
      strikerName: striker.name,
      bowlerName: bowler.name,
      batRuns: extraType === 'bye' || extraType === 'legbye' ? extras : batRuns,
      extraType,
      isWicket: Boolean(step.isWicket),
      dismissalType: step.dismissalType,
      fielderName: step.fielderName,
    });

    balls.push({
      id: `${matchId}-b${seq}`,
      innings,
      seq,
      overNumber,
      ballInOver,
      batRuns: extraType === 'bye' || extraType === 'legbye' ? 0 : batRuns,
      extras,
      extraType,
      isLegal,
      isWicket: Boolean(step.isWicket),
      dismissalType: step.isWicket ? step.dismissalType || 'bowled' : undefined,
      dismissedPlayerId: step.isWicket ? striker.id : undefined,
      dismissedPlayerName: step.isWicket ? striker.name : undefined,
      fielderName: step.fielderName,
      strikerId: striker.id,
      strikerName: striker.name,
      nonStrikerId: nonStriker.id,
      nonStrikerName: nonStriker.name,
      bowlerId: bowler.id,
      bowlerName: bowler.name,
      commentary,
      timestampMs: baseTimestamp + idx * 35000,
    });

    seq += 1;
    if (isLegal) legalBalls += 1;

    if (step.isWicket && nextBatterIdx < battingTeam.players.length) {
      strikerIdx = nextBatterIdx++;
    }

    const runsForSwap = extraType === 'bye' || extraType === 'legbye' ? extras : batRuns;
    if (runsForSwap % 2 === 1) {
      const tmp = strikerIdx;
      strikerIdx = nonStrikerIdx;
      nonStrikerIdx = tmp;
    }

    if (isLegal && legalBalls % 6 === 0) {
      const tmp = strikerIdx;
      strikerIdx = nonStrikerIdx;
      nonStrikerIdx = tmp;
      bowlerPtr += 1;
    }
  });

  return {
    balls,
    strikerId: (battingTeam.players[strikerIdx] || battingTeam.players[0]).id,
    nonStrikerId: (battingTeam.players[nonStrikerIdx] || battingTeam.players[1]).id,
    bowlerId: (bowlingTeam.players[bowlerIndices[bowlerPtr % bowlerIndices.length]] || bowlingTeam.players[0]).id,
  };
}

const byId = (id: string) => SEED_TEAMS.find((t) => t.id === id)!;

function createSeededMatch(params: {
  id: string;
  matchNumber: number;
  stage: string;
  teamAId: string;
  teamBId: string;
  oversLimit: number;
  scheduledAt: string;
  status: Match['status'];
  tossDecision?: 'bat' | 'bowl';
  inn1Script?: BallScript[];
  inn2Script?: BallScript[];
  baseTimestamp: number;
  resultText?: string;
  winnerTeamId?: string;
}): Match {
  const teamA = byId(params.teamAId);
  const teamB = byId(params.teamBId);
  const inn1 = params.inn1Script
    ? buildInningsFromScript(params.id, 1, teamA, teamB, 1, params.baseTimestamp, params.inn1Script)
    : { balls: [], strikerId: teamA.players[0].id, nonStrikerId: teamA.players[1].id, bowlerId: teamB.players[5].id };
  const inn2 = params.inn2Script
    ? buildInningsFromScript(
        params.id,
        2,
        teamB,
        teamA,
        inn1.balls.length + 1,
        params.baseTimestamp + 1500000,
        params.inn2Script
      )
    : null;

  const currentInnings: 1 | 2 = inn2 ? 2 : 1;
  const draftMatch: Match = {
    id: params.id,
    matchNumber: params.matchNumber,
    stage: params.stage,
    teamAId: params.teamAId,
    teamBId: params.teamBId,
    oversLimit: params.oversLimit,
    venue: 'MCC Karutola Village Ground',
    scheduledAt: params.scheduledAt,
    status: params.status,
    tossWinnerId: params.teamAId,
    tossDecision: params.tossDecision || 'bat',
    battingFirstTeamId: params.teamAId,
    currentInnings,
    strikerId: inn2 ? inn2.strikerId : inn1.strikerId,
    nonStrikerId: inn2 ? inn2.nonStrikerId : inn1.nonStrikerId,
    currentBowlerId: inn2 ? inn2.bowlerId : inn1.bowlerId,
    balls: [...inn1.balls, ...(inn2 ? inn2.balls : [])],
    resultText: params.resultText,
    winnerTeamId: params.winnerTeamId,
    updatedAtMs: params.baseTimestamp + 3000000,
  };

  if (params.status === 'completed') {
    const derived = deriveMatchResult(
      draftMatch,
      new Map([[teamA.id, teamA], [teamB.id, teamB]])
    );
    draftMatch.winnerTeamId = derived.winnerTeamId;
    draftMatch.resultText = derived.resultText;
  }

  return draftMatch;
}

export const SEED_MATCHES: Match[] = [
  createSeededMatch({
    id: 'match-01',
    matchNumber: 1,
    stage: 'League · Group A',
    teamAId: 'team-karutola-kings',
    teamBId: 'team-pipal-titans',
    oversLimit: 6,
    scheduledAt: 'Dec 17 · 10:00 AM',
    status: 'completed',
    baseTimestamp: 1765960000000,
    winnerTeamId: 'team-karutola-kings',
    resultText: 'Karutola Kings won by 16 runs',
    inn1Script: [
      { batRuns: 4 }, { batRuns: 1 }, { batRuns: 6 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 4 },
      { batRuns: 1 }, { batRuns: 6 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Rahul Chouhan' }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 },
      { batRuns: 0 }, { batRuns: 6 }, { batRuns: 4 }, { batRuns: 1 }, { extraType: 'wide' }, { batRuns: 2 }, { batRuns: 4 },
      { batRuns: 1 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 6 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 4 }, { batRuns: 6 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 2 },
      { batRuns: 1 }, { batRuns: 4 }, { isWicket: true, dismissalType: 'lbw' }, { batRuns: 6 }, { batRuns: 2 }, { batRuns: 1 },
    ],
    inn2Script: [
      { batRuns: 4 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 4 },
      { batRuns: 6 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 4 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Deepak Yadav' },
      { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 6 }, { batRuns: 0 }, { batRuns: 1 },
      { batRuns: 2 }, { batRuns: 4 }, { isWicket: true, dismissalType: 'stumped', fielderName: 'Deepak Yadav' }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 },
      { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 1 },
      { isWicket: true, dismissalType: 'run_out', fielderName: 'Rohit Verma' }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 1 },
    ],
  }),
  createSeededMatch({
    id: 'match-02',
    matchNumber: 2,
    stage: 'League · Group A',
    teamAId: 'team-bhadra-strikers',
    teamBId: 'team-khet-blasters',
    oversLimit: 6,
    scheduledAt: 'Dec 17 · 02:30 PM',
    status: 'completed',
    baseTimestamp: 1765976000000,
    winnerTeamId: 'team-bhadra-strikers',
    resultText: 'Bhadra Strikers won by 10 runs',
    inn1Script: [
      { batRuns: 6 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 4 }, { batRuns: 2 }, { batRuns: 6 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Mukesh Rawat' }, { batRuns: 1 }, { batRuns: 0 },
      { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 6 },
      { isWicket: true, dismissalType: 'bowled' }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 },
      { batRuns: 6 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 4 }, { batRuns: 2 },
      { batRuns: 1 }, { isWicket: true, dismissalType: 'lbw' }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 },
    ],
    inn2Script: [
      { batRuns: 4 }, { batRuns: 2 }, { batRuns: 0 }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 },
      { batRuns: 4 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 0 },
      { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Ankit Sharma' }, { batRuns: 4 }, { batRuns: 1 },
      { batRuns: 0 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 6 },
      { isWicket: true, dismissalType: 'bowled' }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 1 },
      { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 1 },
    ],
  }),
  createSeededMatch({
    id: 'match-03',
    matchNumber: 3,
    stage: 'League · Group A',
    teamAId: 'team-nadi-warriors',
    teamBId: 'team-surya-xi',
    oversLimit: 6,
    scheduledAt: 'Dec 18 · 10:00 AM',
    status: 'completed',
    baseTimestamp: 1766046000000,
    winnerTeamId: 'team-nadi-warriors',
    resultText: 'Nadi Warriors won by 13 runs',
    inn1Script: [
      { batRuns: 4 }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 0 }, { batRuns: 4 },
      { batRuns: 1 }, { batRuns: 2 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Sumit Verma' }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 6 },
      { batRuns: 0 }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 1 },
      { batRuns: 2 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 },
      { batRuns: 4 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 6 }, { batRuns: 1 },
      { isWicket: true, dismissalType: 'run_out', fielderName: 'Rakesh Tiwari' }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 4 },
    ],
    inn2Script: [
      { batRuns: 1 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 6 }, { batRuns: 1 },
      { isWicket: true, dismissalType: 'lbw' }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 },
      { batRuns: 4 }, { batRuns: 6 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 0 },
      { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 0 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Ajay Baghel' }, { batRuns: 4 },
      { batRuns: 2 }, { batRuns: 1 }, { batRuns: 6 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 4 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 2 },
    ],
  }),
  createSeededMatch({
    id: 'match-04',
    matchNumber: 4,
    stage: 'League · Group A',
    teamAId: 'team-khet-blasters',
    teamBId: 'team-karutola-kings',
    oversLimit: 6,
    scheduledAt: 'Dec 18 · 02:30 PM',
    status: 'completed',
    baseTimestamp: 1766062000000,
    winnerTeamId: 'team-karutola-kings',
    resultText: 'Karutola Kings won by 5 wickets',
    inn1Script: [
      { batRuns: 4 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 6 }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 4 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 },
      { batRuns: 2 }, { batRuns: 1 }, { batRuns: 0 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Arjun Patel' }, { batRuns: 4 }, { batRuns: 2 },
      { batRuns: 1 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 2 }, { batRuns: 6 }, { batRuns: 1 },
      { isWicket: true, dismissalType: 'lbw' }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 2 },
      { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 1 }, { batRuns: 2 },
    ],
    inn2Script: [
      { batRuns: 6 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 },
      { batRuns: 6 }, { batRuns: 2 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Devendra Kushwaha' }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 },
      { batRuns: 6 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 },
      { isWicket: true, dismissalType: 'bowled' }, { batRuns: 6 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 4 },
      { batRuns: 2 }, { batRuns: 4 }, { batRuns: 4 },
    ],
  }),
  createSeededMatch({
    id: 'match-05',
    matchNumber: 5,
    stage: 'League · Group A',
    teamAId: 'team-pipal-titans',
    teamBId: 'team-surya-xi',
    oversLimit: 6,
    scheduledAt: 'Dec 19 · 10:00 AM',
    status: 'completed',
    baseTimestamp: 1766130000000,
    winnerTeamId: 'team-pipal-titans',
    resultText: 'Pipal Titans won by 15 runs',
    inn1Script: [
      { batRuns: 4 }, { batRuns: 2 }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 0 },
      { batRuns: 2 }, { batRuns: 1 }, { batRuns: 6 }, { batRuns: 4 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Shyam Sunder' }, { batRuns: 1 },
      { batRuns: 2 }, { batRuns: 4 }, { batRuns: 0 }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 },
      { isWicket: true, dismissalType: 'bowled' }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 0 }, { batRuns: 4 },
      { batRuns: 6 }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 4 }, { batRuns: 1 }, { isWicket: true, dismissalType: 'run_out', fielderName: 'Abhishek Dubey' }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 },
    ],
    inn2Script: [
      { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 0 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 4 },
      { batRuns: 1 }, { batRuns: 2 }, { batRuns: 6 }, { batRuns: 0 }, { batRuns: 1 }, { batRuns: 4 },
      { isWicket: true, dismissalType: 'caught', fielderName: 'Tarun Pandey' }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 }, { batRuns: 2 }, { batRuns: 0 },
      { batRuns: 1 }, { batRuns: 6 }, { isWicket: true, dismissalType: 'lbw' }, { batRuns: 2 }, { batRuns: 1 }, { batRuns: 4 },
      { batRuns: 0 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 1 }, { batRuns: 2 },
    ],
  }),
  createSeededMatch({
    id: 'match-06',
    matchNumber: 6,
    stage: 'League · Live Broadcast',
    teamAId: 'team-karutola-kings',
    teamBId: 'team-bhadra-strikers',
    oversLimit: 6,
    scheduledAt: 'Today · Live Now',
    status: 'live',
    baseTimestamp: 1766210000000,
    inn1Script: [
      { batRuns: 4 }, { batRuns: 1 }, { batRuns: 6 }, { batRuns: 2 }, { batRuns: 0 }, { batRuns: 4 },
      { batRuns: 1 }, { batRuns: 6 }, { batRuns: 4 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Harish Netam' }, { batRuns: 2 }, { batRuns: 1 },
      { batRuns: 6 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { extraType: 'wide' }, { batRuns: 4 }, { batRuns: 1 },
      { batRuns: 0 }, { batRuns: 6 }, { batRuns: 2 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 4 }, { batRuns: 1 },
      { batRuns: 2 }, { batRuns: 4 }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 },
      { isWicket: true, dismissalType: 'caught', fielderName: 'Gaurav Mishra' }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 },
    ],
    inn2Script: [
      { batRuns: 4 }, { batRuns: 6 }, { batRuns: 1 }, { batRuns: 0 }, { batRuns: 4 }, { batRuns: 2 },
      { batRuns: 6 }, { isWicket: true, dismissalType: 'bowled' }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 2 }, { batRuns: 4 },
      { batRuns: 1 }, { batRuns: 6 }, { extraType: 'wide' }, { batRuns: 2 }, { batRuns: 4 }, { batRuns: 1 }, { batRuns: 0 },
      { batRuns: 4 }, { batRuns: 6 }, { isWicket: true, dismissalType: 'caught', fielderName: 'Arjun Patel' }, { batRuns: 2 },
    ],
  }),
  createSeededMatch({
    id: 'match-07',
    matchNumber: 7,
    stage: 'League · Evening Match',
    teamAId: 'team-nadi-warriors',
    teamBId: 'team-pipal-titans',
    oversLimit: 6,
    scheduledAt: 'Today · 05:15 PM',
    status: 'upcoming',
    baseTimestamp: 1766230000000,
  }),
  createSeededMatch({
    id: 'match-08',
    matchNumber: 8,
    stage: 'Semi-Final Qualifier',
    teamAId: 'team-bhadra-strikers',
    teamBId: 'team-nadi-warriors',
    oversLimit: 8,
    scheduledAt: 'Tomorrow · 02:00 PM',
    status: 'upcoming',
    baseTimestamp: 1766300000000,
  }),
];

export function generateSeedHighlights(teams: Team[], matches: Match[]): Highlight[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const list: Highlight[] = [];

  for (const match of matches) {
    if (match.status === 'upcoming') continue;
    const runsTracker = new Map<string, number>();
    for (const ball of match.balls) {
      const prevRuns = runsTracker.get(ball.strikerId) || 0;
      const added = ball.extraType === 'none' || ball.extraType === 'noball' ? ball.batRuns : 0;
      const afterRuns = prevRuns + added;
      runsTracker.set(ball.strikerId, afterRuns);

      const battingTeamId =
        ball.innings === 1 ? match.battingFirstTeamId || match.teamAId : match.teamBId === (match.battingFirstTeamId || match.teamAId) ? match.teamAId : match.teamBId;
      const shortName = teamMap.get(battingTeamId)?.shortName || 'MCC';
      const hl = createHighlightFromBall(match, ball, shortName, afterRuns, prevRuns);
      if (hl) list.push(hl);
    }

    if (match.status === 'completed' && match.resultText) {
      list.push({
        id: `hl-${match.id}-result`,
        matchId: match.id,
        category: 'result',
        title: `Match ${match.matchNumber} Result`,
        description: match.resultText,
        overLabel: 'Final',
        playerName: '',
        teamShortName: match.winnerTeamId ? teamMap.get(match.winnerTeamId)?.shortName || 'MCC' : 'MCC',
        timestampMs: match.updatedAtMs,
      });
    }
  }

  return list.sort((a, b) => b.timestampMs - a.timestampMs).slice(0, 60);
}

export const SEED_HIGHLIGHTS: Highlight[] = generateSeedHighlights(SEED_TEAMS, SEED_MATCHES);
