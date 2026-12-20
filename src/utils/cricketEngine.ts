import {
  BallEvent,
  BatterMatchLine,
  BowlerMatchLine,
  DismissalType,
  ExtraType,
  FallOfWicket,
  Highlight,
  InningsSummary,
  Match,
  PlayerAggregateStat,
  PointsRow,
  Team,
} from '../types/cricket';

export function formatOvers(legalBalls: number): string {
  const safeBalls = Math.max(0, Math.floor(legalBalls));
  const overs = Math.floor(safeBalls / 6);
  const rem = safeBalls % 6;
  return `${overs}.${rem}`;
}

export function ballRunsTotal(ball: BallEvent): number {
  if (ball.extraType === 'bye' || ball.extraType === 'legbye') {
    return ball.extras;
  }
  return ball.batRuns + ball.extras;
}

export function getBattingTeamId(match: Match, innings: 1 | 2): string {
  const firstBat = match.battingFirstTeamId || match.teamAId;
  const secondBat = firstBat === match.teamAId ? match.teamBId : match.teamAId;
  return innings === 1 ? firstBat : secondBat;
}

export function getBowlingTeamId(match: Match, innings: 1 | 2): string {
  return getBattingTeamId(match, innings === 1 ? 2 : 1);
}

export function computeRunRate(runs: number, legalBalls: number): number {
  if (legalBalls <= 0) return 0;
  return Number(((runs * 6) / legalBalls).toFixed(2));
}

export function computeRequiredRunRate(
  target: number,
  currentRuns: number,
  legalBallsBowled: number,
  oversLimit: number
): number {
  const needed = target - currentRuns;
  if (needed <= 0) return 0;
  const ballsRemaining = oversLimit * 6 - legalBallsBowled;
  if (ballsRemaining <= 0) return 0;
  return Number(((needed * 6) / ballsRemaining).toFixed(2));
}

export function formatBallChip(ball: BallEvent): string {
  if (ball.isWicket) return 'W';
  if (ball.extraType === 'wide') {
    return ball.batRuns > 0 ? `${ball.batRuns}WD` : 'WD';
  }
  if (ball.extraType === 'noball') {
    return ball.batRuns > 0 ? `${ball.batRuns}NB` : 'NB';
  }
  if (ball.extraType === 'bye') return `${ball.extras}B`;
  if (ball.extraType === 'legbye') return `${ball.extras}LB`;
  return String(ball.batRuns);
}

export function formatDismissalText(
  dismissalType: DismissalType | undefined,
  bowlerName: string,
  fielderName?: string
): string {
  switch (dismissalType) {
    case 'bowled':
      return `b ${bowlerName}`;
    case 'caught':
      return fielderName ? `c ${fielderName} b ${bowlerName}` : `c & b ${bowlerName}`;
    case 'lbw':
      return `lbw b ${bowlerName}`;
    case 'run_out':
      return fielderName ? `run out (${fielderName})` : 'run out';
    case 'stumped':
      return fielderName ? `st ${fielderName} b ${bowlerName}` : `st b ${bowlerName}`;
    case 'hit_wicket':
      return `hit wkt b ${bowlerName}`;
    default:
      return `b ${bowlerName}`;
  }
}

export function summarizeInnings(
  match: Match,
  innings: 1 | 2,
  teamMap: Map<string, Team>
): InningsSummary {
  const battingTeamId = getBattingTeamId(match, innings);
  const bowlingTeamId = getBowlingTeamId(match, innings);
  const battingTeam = teamMap.get(battingTeamId);
  const maxWickets = battingTeam ? Math.max(1, battingTeam.players.length - 1) : 10;

  const balls = match.balls
    .filter((b) => b.innings === innings)
    .sort((a, b) => a.seq - b.seq);

  let runs = 0;
  let wickets = 0;
  let legalBalls = 0;
  let extras = 0;
  let fours = 0;
  let sixes = 0;
  let wides = 0;
  let noBalls = 0;
  let byes = 0;
  let legByes = 0;

  const batterMap = new Map<string, BatterMatchLine>();
  const bowlerMap = new Map<string, BowlerMatchLine>();
  const fallOfWickets: FallOfWicket[] = [];
  let batterOrder = 0;
  let bowlerOrder = 0;

  const ensureBatter = (id: string, name: string) => {
    let line = batterMap.get(id);
    if (!line) {
      line = {
        playerId: id,
        playerName: name,
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        strikeRate: 0,
        isOut: false,
        dismissalText: 'not out',
        order: batterOrder++,
      };
      batterMap.set(id, line);
    }
    return line;
  };

  const ensureBowler = (id: string, name: string) => {
    let line = bowlerMap.get(id);
    if (!line) {
      line = {
        playerId: id,
        playerName: name,
        legalBalls: 0,
        oversText: '0.0',
        runsConceded: 0,
        wickets: 0,
        wides: 0,
        noBalls: 0,
        economy: 0,
        order: bowlerOrder++,
      };
      bowlerMap.set(id, line);
    }
    return line;
  };

  for (const ball of balls) {
    const total = ballRunsTotal(ball);
    runs += total;
    extras += ball.extras;
    if (ball.isLegal) legalBalls += 1;

    if (ball.extraType === 'wide') wides += ball.extras;
    if (ball.extraType === 'noball') noBalls += ball.extras;
    if (ball.extraType === 'bye') byes += ball.extras;
    if (ball.extraType === 'legbye') legByes += ball.extras;

    const batter = ensureBatter(ball.strikerId, ball.strikerName);
    ensureBatter(ball.nonStrikerId, ball.nonStrikerName);
    const bowler = ensureBowler(ball.bowlerId, ball.bowlerName);

    if (ball.extraType !== 'wide') {
      batter.balls += 1;
    }
    if (ball.extraType === 'none' || ball.extraType === 'noball') {
      batter.runs += ball.batRuns;
      if (ball.batRuns === 4) {
        batter.fours += 1;
        fours += 1;
      }
      if (ball.batRuns === 6) {
        batter.sixes += 1;
        sixes += 1;
      }
    }

    // Bowler accounting
    if (ball.isLegal) bowler.legalBalls += 1;
    if (ball.extraType === 'wide') {
      bowler.wides += 1;
      bowler.runsConceded += ball.extras + ball.batRuns;
    } else if (ball.extraType === 'noball') {
      bowler.noBalls += 1;
      bowler.runsConceded += ball.extras + ball.batRuns;
    } else if (ball.extraType === 'none') {
      bowler.runsConceded += ball.batRuns;
    }

    if (ball.isWicket) {
      wickets += 1;
      const outId = ball.dismissedPlayerId || ball.strikerId;
      const outName = ball.dismissedPlayerName || ball.strikerName;
      const outLine = ensureBatter(outId, outName);
      outLine.isOut = true;
      outLine.dismissalText = formatDismissalText(
        ball.dismissalType,
        ball.bowlerName,
        ball.fielderName
      );
      if (ball.dismissalType !== 'run_out') {
        bowler.wickets += 1;
      }
      fallOfWickets.push({
        wicketNumber: wickets,
        score: runs,
        overText: formatOvers(legalBalls),
        batterName: outName,
      });
    }
  }

  const battingLines = Array.from(batterMap.values())
    .sort((a, b) => a.order - b.order)
    .map((b) => ({
      ...b,
      strikeRate: b.balls > 0 ? Number(((b.runs * 100) / b.balls).toFixed(1)) : 0,
    }));

  const bowlingLines = Array.from(bowlerMap.values())
    .sort((a, b) => a.order - b.order)
    .map((bw) => ({
      ...bw,
      oversText: formatOvers(bw.legalBalls),
      economy:
        bw.legalBalls > 0
          ? Number(((bw.runsConceded * 6) / bw.legalBalls).toFixed(2))
          : 0,
    }));

  const isComplete =
    wickets >= maxWickets ||
    legalBalls >= match.oversLimit * 6 ||
    (match.status === 'completed' && balls.length > 0) ||
    (innings === 1 && match.currentInnings === 2);

  return {
    battingTeamId,
    bowlingTeamId,
    runs,
    wickets,
    legalBalls,
    oversText: formatOvers(legalBalls),
    runRate: computeRunRate(runs, legalBalls),
    extras,
    fours,
    sixes,
    wides,
    noBalls,
    byes,
    legByes,
    isComplete,
    battingLines,
    bowlingLines,
    recentBalls: balls.slice(-12),
    fallOfWickets,
  };
}

export function buildBallCommentary(params: {
  strikerName: string;
  bowlerName: string;
  batRuns: number;
  extraType: ExtraType;
  isWicket: boolean;
  dismissalType?: DismissalType;
  fielderName?: string;
}): string {
  const { strikerName, bowlerName, batRuns, extraType, isWicket, dismissalType, fielderName } =
    params;

  if (isWicket) {
    const how = formatDismissalText(dismissalType, bowlerName, fielderName);
    return `WICKET! ${strikerName} departs (${how}). Huge breakthrough for ${bowlerName}!`;
  }
  if (extraType === 'wide') {
    return batRuns > 0
      ? `Wide ball plus ${batRuns} run${batRuns === 1 ? '' : 's'} off ${bowlerName}.`
      : `Wide ball from ${bowlerName}, extra run added.`;
  }
  if (extraType === 'noball') {
    return batRuns > 0
      ? `No-ball! ${strikerName} takes ${batRuns} off the free delivery.`
      : `No-ball overstepped by ${bowlerName}.`;
  }
  if (extraType === 'bye') {
    return `${batRuns} bye${batRuns === 1 ? '' : 's'} stolen past the keeper.`;
  }
  if (extraType === 'legbye') {
    return `${batRuns} leg-bye${batRuns === 1 ? '' : 's'} off the pads.`;
  }
  if (batRuns === 6) {
    return `MAXIMUM! ${strikerName} launches ${bowlerName} high over the boundary rope for SIX!`;
  }
  if (batRuns === 4) {
    return `FOUR! Cracking shot by ${strikerName} racing cleanly to the fence off ${bowlerName}.`;
  }
  if (batRuns === 0) {
    return `Dot ball. Tight line from ${bowlerName} to ${strikerName}.`;
  }
  return `${strikerName} picks up ${batRuns} run${batRuns === 1 ? '' : 's'} off ${bowlerName}.`;
}

export function shouldSwapStrike(ball: BallEvent, legalBallsAfter: number): boolean {
  const runComponent =
    ball.extraType === 'bye' || ball.extraType === 'legbye' ? ball.extras : ball.batRuns;
  let swap = runComponent % 2 === 1;
  // End of over swap
  if (ball.isLegal && legalBallsAfter > 0 && legalBallsAfter % 6 === 0) {
    swap = !swap;
  }
  return swap;
}

export function deriveMatchResult(
  match: Match,
  teamMap: Map<string, Team>
): { winnerTeamId?: string; resultText: string } {
  const inn1 = summarizeInnings(match, 1, teamMap);
  const inn2 = summarizeInnings(match, 2, teamMap);
  const team1 = teamMap.get(inn1.battingTeamId);
  const team2 = teamMap.get(inn2.battingTeamId);
  const maxWickets2 = team2 ? Math.max(1, team2.players.length - 1) : 10;

  if (inn2.runs > inn1.runs) {
    const wktsLeft = Math.max(1, maxWickets2 - inn2.wickets);
    return {
      winnerTeamId: inn2.battingTeamId,
      resultText: `${team2?.name || 'Team B'} won by ${wktsLeft} wicket${wktsLeft === 1 ? '' : 's'}`,
    };
  }
  if (inn1.runs > inn2.runs) {
    const margin = inn1.runs - inn2.runs;
    return {
      winnerTeamId: inn1.battingTeamId,
      resultText: `${team1?.name || 'Team A'} won by ${margin} run${margin === 1 ? '' : 's'}`,
    };
  }
  return {
    winnerTeamId: undefined,
    resultText: 'Match tied — both teams share 1 point',
  };
}

export function createHighlightFromBall(
  match: Match,
  ball: BallEvent,
  teamShortName: string,
  batterRunsAfter: number,
  batterRunsBefore: number
): Highlight | null {
  const overLabel = `${ball.overNumber}.${ball.ballInOver}`;
  if (ball.isWicket) {
    return {
      id: `hl-${match.id}-${ball.seq}`,
      matchId: match.id,
      category: 'wicket',
      title: `${ball.dismissedPlayerName || ball.strikerName} Out`,
      description: ball.commentary,
      overLabel: `Ov ${overLabel}`,
      playerName: ball.bowlerName,
      teamShortName,
      timestampMs: ball.timestampMs,
    };
  }
  if (ball.extraType !== 'bye' && ball.extraType !== 'legbye') {
    if (batterRunsBefore < 50 && batterRunsAfter >= 50) {
      return {
        id: `hl-${match.id}-${ball.seq}-50`,
        matchId: match.id,
        category: 'milestone',
        title: `Half-Century for ${ball.strikerName}`,
        description: `${ball.strikerName} reaches ${batterRunsAfter} runs with a pivotal knock at Karutola Ground.`,
        overLabel: `Ov ${overLabel}`,
        playerName: ball.strikerName,
        teamShortName,
        timestampMs: ball.timestampMs,
      };
    }
    if (ball.batRuns === 6) {
      return {
        id: `hl-${match.id}-${ball.seq}`,
        matchId: match.id,
        category: 'six',
        title: `Huge Six by ${ball.strikerName}`,
        description: ball.commentary,
        overLabel: `Ov ${overLabel}`,
        playerName: ball.strikerName,
        teamShortName,
        timestampMs: ball.timestampMs,
      };
    }
    if (ball.batRuns === 4) {
      return {
        id: `hl-${match.id}-${ball.seq}`,
        matchId: match.id,
        category: 'four',
        title: `Boundary Four — ${ball.strikerName}`,
        description: ball.commentary,
        overLabel: `Ov ${overLabel}`,
        playerName: ball.strikerName,
        teamShortName,
        timestampMs: ball.timestampMs,
      };
    }
  }
  return null;
}

export function computePointsTable(teams: Team[], matches: Match[]): PointsRow[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const rows = new Map<string, PointsRow>();

  for (const team of teams) {
    rows.set(team.id, {
      team,
      played: 0,
      won: 0,
      lost: 0,
      tied: 0,
      points: 0,
      runsFor: 0,
      oversFacedBalls: 0,
      runsAgainst: 0,
      oversBowledBalls: 0,
      nrr: 0,
      form: [],
    });
  }

  const completedMatches = [...matches]
    .filter((m) => m.status === 'completed')
    .sort((a, b) => a.matchNumber - b.matchNumber);

  for (const match of completedMatches) {
    const inn1 = summarizeInnings(match, 1, teamMap);
    const inn2 = summarizeInnings(match, 2, teamMap);
    const row1 = rows.get(inn1.battingTeamId);
    const row2 = rows.get(inn2.battingTeamId);
    if (!row1 || !row2) continue;

    const maxWickets1 = Math.max(1, row1.team.players.length - 1);
    const maxWickets2 = Math.max(1, row2.team.players.length - 1);

    // ICC NRR rule: all-out team uses full overs quota
    const inn1EffectiveBalls =
      inn1.wickets >= maxWickets1 ? match.oversLimit * 6 : Math.max(1, inn1.legalBalls);
    const inn2EffectiveBalls =
      inn2.wickets >= maxWickets2 ? match.oversLimit * 6 : Math.max(1, inn2.legalBalls);

    row1.played += 1;
    row2.played += 1;

    row1.runsFor += inn1.runs;
    row1.oversFacedBalls += inn1EffectiveBalls;
    row1.runsAgainst += inn2.runs;
    row1.oversBowledBalls += inn2EffectiveBalls;

    row2.runsFor += inn2.runs;
    row2.oversFacedBalls += inn2EffectiveBalls;
    row2.runsAgainst += inn1.runs;
    row2.oversBowledBalls += inn1EffectiveBalls;

    if (match.winnerTeamId === row1.team.id || (!match.winnerTeamId && inn1.runs > inn2.runs)) {
      row1.won += 1;
      row1.points += 2;
      row1.form.push('W');
      row2.lost += 1;
      row2.form.push('L');
    } else if (
      match.winnerTeamId === row2.team.id ||
      (!match.winnerTeamId && inn2.runs > inn1.runs)
    ) {
      row2.won += 1;
      row2.points += 2;
      row2.form.push('W');
      row1.lost += 1;
      row1.form.push('L');
    } else {
      row1.tied += 1;
      row2.tied += 1;
      row1.points += 1;
      row2.points += 1;
      row1.form.push('T');
      row2.form.push('T');
    }
  }

  const finalRows = Array.from(rows.values()).map((r) => {
    const forRate = r.oversFacedBalls > 0 ? (r.runsFor * 6) / r.oversFacedBalls : 0;
    const againstRate = r.oversBowledBalls > 0 ? (r.runsAgainst * 6) / r.oversBowledBalls : 0;
    return {
      ...r,
      nrr: r.played > 0 ? Number((forRate - againstRate).toFixed(3)) : 0,
      form: r.form.slice(-5),
    };
  });

  finalRows.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.nrr !== a.nrr) return b.nrr - a.nrr;
    if (b.won !== a.won) return b.won - a.won;
    return a.team.name.localeCompare(b.team.name);
  });

  return finalRows;
}

export function computePlayerStats(teams: Team[], matches: Match[]): PlayerAggregateStat[] {
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const stats = new Map<string, PlayerAggregateStat>();
  const matchAppearances = new Map<string, Set<string>>();

  for (const team of teams) {
    for (const player of team.players) {
      stats.set(player.id, {
        playerId: player.id,
        playerName: player.name,
        teamId: team.id,
        teamName: team.name,
        teamShortName: team.shortName,
        teamColor: team.primaryColor,
        role: player.role,
        matches: 0,
        inningsBatted: 0,
        runs: 0,
        ballsFaced: 0,
        fours: 0,
        sixes: 0,
        highestScore: 0,
        notOuts: 0,
        fifties: 0,
        thirties: 0,
        battingAverage: 0,
        strikeRate: 0,
        wickets: 0,
        ballsBowled: 0,
        runsConceded: 0,
        bowlingEconomy: 0,
        bowlingAverage: 0,
        bestBowlingWickets: 0,
        bestBowlingRuns: 0,
        bestBowlingText: '-',
      });
      matchAppearances.set(player.id, new Set());
    }
  }

  for (const match of matches) {
    if (match.status === 'upcoming') continue;
    for (const inn of [1, 2] as const) {
      const summary = summarizeInnings(match, inn, teamMap);
      for (const b of summary.battingLines) {
        const st = stats.get(b.playerId);
        if (!st) continue;
        matchAppearances.get(b.playerId)?.add(match.id);
        st.inningsBatted += 1;
        st.runs += b.runs;
        st.ballsFaced += b.balls;
        st.fours += b.fours;
        st.sixes += b.sixes;
        if (b.runs > st.highestScore) st.highestScore = b.runs;
        if (!b.isOut) st.notOuts += 1;
        if (b.runs >= 50) st.fifties += 1;
        else if (b.runs >= 30) st.thirties += 1;
      }

      for (const bw of summary.bowlingLines) {
        const st = stats.get(bw.playerId);
        if (!st) continue;
        matchAppearances.get(bw.playerId)?.add(match.id);
        st.wickets += bw.wickets;
        st.ballsBowled += bw.legalBalls;
        st.runsConceded += bw.runsConceded;
        if (
          bw.wickets > st.bestBowlingWickets ||
          (bw.wickets === st.bestBowlingWickets &&
            bw.wickets > 0 &&
            bw.runsConceded < st.bestBowlingRuns)
        ) {
          st.bestBowlingWickets = bw.wickets;
          st.bestBowlingRuns = bw.runsConceded;
          st.bestBowlingText = `${bw.wickets}/${bw.runsConceded}`;
        }
      }
    }
  }

  return Array.from(stats.values()).map((st) => {
    const dismissals = st.inningsBatted - st.notOuts;
    const battingAverage =
      dismissals > 0 ? Number((st.runs / dismissals).toFixed(1)) : st.runs > 0 ? st.runs : 0;
    const strikeRate =
      st.ballsFaced > 0 ? Number(((st.runs * 100) / st.ballsFaced).toFixed(1)) : 0;
    const bowlingEconomy =
      st.ballsBowled > 0 ? Number(((st.runsConceded * 6) / st.ballsBowled).toFixed(2)) : 0;
    const bowlingAverage =
      st.wickets > 0 ? Number((st.runsConceded / st.wickets).toFixed(1)) : 0;
    return {
      ...st,
      matches: matchAppearances.get(st.playerId)?.size || 0,
      battingAverage,
      strikeRate,
      bowlingEconomy,
      bowlingAverage,
    };
  });
}

export function validateTeamEntryInput(input: {
  name: string;
  shortName: string;
  village: string;
  captainName: string;
  playerNames: string[];
}): string | null {
  if (input.name.trim().length < 2 || input.name.trim().length > 48) {
    return 'Team name must be between 2 and 48 characters.';
  }
  const code = input.shortName.trim().toUpperCase();
  if (!/^[A-Z0-9]{2,4}$/.test(code)) {
    return 'Short code must be 2 to 4 letters or numbers (e.g. KTK).';
  }
  if (input.village.trim().length < 2 || input.village.trim().length > 60) {
    return 'Village or ward name must be between 2 and 60 characters.';
  }
  if (input.captainName.trim().length < 2 || input.captainName.trim().length > 50) {
    return 'Captain name must be between 2 and 50 characters.';
  }
  const validPlayers = input.playerNames.map((n) => n.trim()).filter(Boolean);
  if (validPlayers.length < 2) {
    return 'Please add at least 2 squad players to register the team.';
  }
  if (validPlayers.length > 15) {
    return 'Maximum 15 players are allowed per team squad.';
  }
  return null;
}

export function validatePaymentCriteria(input: {
  requiredAmount: number;
  paymentMethod: 'upi' | 'bank_transfer' | 'cash';
  amountPaid: number;
  payerName: string;
  paymentRef: string;
  agreedToTerms: boolean;
}): string | null {
  if (!Number.isFinite(input.amountPaid) || input.amountPaid < input.requiredAmount) {
    return `Entry fee paid must be at least ${input.requiredAmount}.`;
  }
  if (input.payerName.trim().length < 2 || input.payerName.trim().length > 60) {
    return 'Please enter the payer or team representative name.';
  }
  const ref = input.paymentRef.trim();
  if (input.paymentMethod === 'upi') {
    if (ref.length < 6 || ref.length > 40 || !/^[a-zA-Z0-9\-_]+$/.test(ref)) {
      return 'Enter a valid UPI Transaction / UTR reference ID (6–40 letters or digits).';
    }
  } else if (input.paymentMethod === 'bank_transfer') {
    if (ref.length < 6 || ref.length > 40) {
      return 'Enter the bank transfer UTR or reference number (6–40 characters).';
    }
  } else {
    if (ref.length < 2 || ref.length > 60) {
      return 'Enter the cash receipt number or collector name at the ground.';
    }
  }
  if (!input.agreedToTerms) {
    return 'Please confirm that you agree to the tournament entry & payment criteria.';
  }
  return null;
}
