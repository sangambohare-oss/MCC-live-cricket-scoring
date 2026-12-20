import { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  Lock,
  Play,
  Radio,
  RotateCcw,
  Tv,
  X,
} from 'lucide-react';
import { DismissalType, ExtraType, Match, Team } from '../types/cricket';
import {
  computeRequiredRunRate,
  formatBallChip,
  getBattingTeamId,
  getBowlingTeamId,
  summarizeInnings,
} from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

interface LiveScorerViewProps {
  matches: Match[];
  activeMatchId: string;
  onSelectMatch: (matchId: string) => void;
  teamMap: Map<string, Team>;
  onRecordBall: (params: {
    matchId: string;
    batRuns: number;
    extraType: ExtraType;
    isWicket: boolean;
    dismissalType?: DismissalType;
    fielderName?: string;
    nextBatterId?: string;
  }) => void;
  onUndoBall: (matchId: string) => void;
  onSwapStrike: (matchId: string) => void;
  onChangeLineup: (
    matchId: string,
    updates: { strikerId?: string; nonStrikerId?: string; currentBowlerId?: string }
  ) => void;
  onStartMatch: (
    matchId: string,
    tossWinnerId: string,
    tossDecision: 'bat' | 'bowl'
  ) => void;
  onEndInnings: (matchId: string) => void;
  onCompleteMatch: (matchId: string) => void;
  onOpenBroadcast: () => void;
  onCreateMatch: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
}

export function LiveScorerView({
  matches,
  activeMatchId,
  onSelectMatch,
  teamMap,
  onRecordBall,
  onUndoBall,
  onSwapStrike,
  onChangeLineup,
  onStartMatch,
  onEndInnings,
  onCompleteMatch,
  onOpenBroadcast,
  onCreateMatch,
  isAdmin,
  onOpenAdmin,
}: LiveScorerViewProps) {
  const match = matches.find((m) => m.id === activeMatchId) || matches[0];
  const [wicketModalOpen, setWicketModalOpen] = useState(false);
  const [extraMenu, setExtraMenu] = useState<ExtraType | null>(null);
  const [dismissalType, setDismissalType] = useState<DismissalType>('caught');
  const [fielderName, setFielderName] = useState('');
  const [nextBatterId, setNextBatterId] = useState('');
  const [tossTeamId, setTossTeamId] = useState<string>('');
  const [tossDecision, setTossDecision] = useState<'bat' | 'bowl'>('bat');
  const [scorecardTab, setScorecardTab] = useState<1 | 2>(match?.currentInnings || 1);

  const inn1 = useMemo(
    () => (match ? summarizeInnings(match, 1, teamMap) : null),
    [match, teamMap]
  );
  const inn2 = useMemo(
    () => (match ? summarizeInnings(match, 2, teamMap) : null),
    [match, teamMap]
  );

  if (!match || !inn1 || !inn2) {
    return (
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-12 text-center">
        <p className="text-neutral-600 dark:text-neutral-400">No matches scheduled yet.</p>
        {isAdmin && (
          <button
            type="button"
            onClick={onCreateMatch}
            className="mt-4 px-5 py-2.5 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-medium"
          >
            Schedule First Match
          </button>
        )}
      </div>
    );
  }

  const battingTeam = teamMap.get(getBattingTeamId(match, match.currentInnings));
  const bowlingTeam = teamMap.get(getBowlingTeamId(match, match.currentInnings));
  const teamA = teamMap.get(match.teamAId);
  const teamB = teamMap.get(match.teamBId);
  const activeInn = match.currentInnings === 2 ? inn2 : inn1;
  const viewInn = scorecardTab === 2 ? inn2 : inn1;

  const target = match.currentInnings === 2 ? inn1.runs + 1 : null;
  const needed = target !== null ? Math.max(0, target - activeInn.runs) : null;
  const ballsLeft = Math.max(0, match.oversLimit * 6 - activeInn.legalBalls);
  const rrr =
    target !== null
      ? computeRequiredRunRate(target, activeInn.runs, activeInn.legalBalls, match.oversLimit)
      : null;

  const outIds = new Set(
    activeInn.battingLines.filter((b) => b.isOut).map((b) => b.playerId)
  );
  const availableBatters = (battingTeam?.players || []).filter(
    (p) => !outIds.has(p.id) && p.id !== match.strikerId && p.id !== match.nonStrikerId
  );

  const strikerLine = activeInn.battingLines.find((b) => b.playerId === match.strikerId);
  const nonStrikerLine = activeInn.battingLines.find((b) => b.playerId === match.nonStrikerId);
  const bowlerLine = activeInn.bowlingLines.find((b) => b.playerId === match.currentBowlerId);

  const maxWickets = battingTeam ? Math.max(1, battingTeam.players.length - 1) : 10;
  const isInningsLimitReached =
    activeInn.wickets >= maxWickets || activeInn.legalBalls >= match.oversLimit * 6;
  const isChaseComplete = target !== null && activeInn.runs >= target;

  const handleConfirmWicket = () => {
    onRecordBall({
      matchId: match.id,
      batRuns: 0,
      extraType: 'none',
      isWicket: true,
      dismissalType,
      fielderName: fielderName.trim() || undefined,
      nextBatterId: nextBatterId || availableBatters[0]?.id,
    });
    setFielderName('');
    setNextBatterId('');
    setWicketModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Match Selector & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <label htmlFor="match-selector" className="text-sm font-medium text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
            Match
          </label>
          <select
            id="match-selector"
            value={match.id}
            onChange={(e) => {
              onSelectMatch(e.target.value);
              const next = matches.find((m) => m.id === e.target.value);
              if (next) setScorecardTab(next.currentInnings);
            }}
            className="min-w-0 flex-1 sm:w-80 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] text-sm font-medium text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          >
            {matches.map((m) => {
              const a = teamMap.get(m.teamAId)?.shortName || 'T1';
              const b = teamMap.get(m.teamBId)?.shortName || 'T2';
              return (
                <option key={m.id} value={m.id}>
                  M{m.matchNumber}: {a} vs {b} ({m.status.toUpperCase()})
                </option>
              );
            })}
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenBroadcast}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] hover:bg-neutral-50 dark:hover:bg-[#182420] text-sm font-medium text-neutral-800 dark:text-neutral-200 transition-colors whitespace-nowrap"
          >
            <Tv size={15} />
            Broadcast Overlay
          </button>
          {isAdmin ? (
            <button
              type="button"
              onClick={onCreateMatch}
              className="px-3.5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-medium transition-colors whitespace-nowrap"
            >
              New Match
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Lock size={13} />
              Admin Login
            </button>
          )}
        </div>
      </div>

      {/* Main Two-Column Scoring Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Live Scoreboard & Keypad */}
        <div className="xl:col-span-7 space-y-5">
          {/* Score Display Panel */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 dark:text-neutral-400">
              <div className="flex items-center gap-2">
                {match.status === 'live' && (
                  <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400 font-semibold">
                    <Radio size={13} />
                    Live
                  </span>
                )}
                {match.status === 'completed' && (
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                    Final
                  </span>
                )}
                {match.status === 'upcoming' && (
                  <span className="text-amber-700 dark:text-amber-400 font-semibold">
                    Scheduled
                  </span>
                )}
                <span aria-hidden="true">·</span>
                <span>{match.stage}</span>
                <span aria-hidden="true">·</span>
                <span>{match.oversLimit} Overs</span>
              </div>
              <span>{match.scheduledAt}</span>
            </div>

            <div className="p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="flex items-center gap-4 min-w-0">
                  {battingTeam && <TeamLogo team={battingTeam} size="lg" />}
                  <div className="min-w-0">
                    <div className="text-sm text-neutral-500 dark:text-neutral-400 truncate">
                      {battingTeam?.name || 'Team'} · Innings {match.currentInnings}
                    </div>
                    <div className="flex items-baseline gap-3 mt-0.5">
                      <span
                        data-testid="scorer-total-score"
                        className="font-display text-6xl font-extrabold leading-none tracking-tight text-neutral-900 dark:text-white font-mono-num"
                      >
                        {activeInn.runs}/{activeInn.wickets}
                      </span>
                      <span className="font-mono-num text-xl text-neutral-500 dark:text-neutral-400">
                        ({activeInn.oversText}/{match.oversLimit})
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1 text-sm">
                  <div className="font-mono-num text-neutral-700 dark:text-neutral-200 font-semibold">
                    CRR {activeInn.runRate.toFixed(2)}
                  </div>
                  {match.currentInnings === 2 && target !== null && (
                    <>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
                        Target {target} · RRR {rrr?.toFixed(2)}
                      </div>
                      <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400 font-mono-num">
                        {isChaseComplete
                          ? `${battingTeam?.shortName} reached target`
                          : `Need ${needed} off ${ballsLeft} balls`}
                      </div>
                    </>
                  )}
                  {match.resultText && (
                    <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      {match.resultText}
                    </div>
                  )}
                </div>
              </div>

              {/* Recent Deliveries Ribbon */}
              <div className="mt-6 pt-4 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center gap-3 overflow-x-auto no-scrollbar">
                <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
                  Last balls
                </span>
                <div className="flex items-center gap-1.5">
                  {activeInn.recentBalls.length === 0 ? (
                    <span className="text-xs text-neutral-400">No deliveries bowled yet</span>
                  ) : (
                    activeInn.recentBalls.map((ball) => {
                      const chip = formatBallChip(ball);
                      const cls = ball.isWicket
                        ? 'bg-red-600 text-white'
                        : ball.batRuns === 6
                          ? 'bg-amber-500 text-neutral-950'
                          : ball.batRuns === 4
                            ? 'bg-emerald-600 text-white'
                            : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200';
                      return (
                        <span
                          key={ball.id}
                          className={`min-w-8 h-8 px-1.5 rounded-lg flex items-center justify-center text-xs font-mono-num font-bold shrink-0 ${cls}`}
                          title={ball.commentary}
                        >
                          {chip}
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Upcoming Toss Setup OR Live Scoring Pad (Admin-only mutations) */}
          {!isAdmin && match.status !== 'completed' ? (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-semibold text-neutral-900 dark:text-white">
                  <Lock size={15} className="text-amber-600 dark:text-amber-400" />
                  Read-Only Spectator View
                </div>
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Live score changes, wickets, and toss controls are restricted to the tournament admin.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold whitespace-nowrap self-start sm:self-auto"
              >
                <Lock size={13} />
                Admin Sign-In
              </button>
            </div>
          ) : match.status === 'upcoming' ? (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                  Start Live Match & Toss
                </h2>
                <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                  Record the coin toss to open the ball-by-ball live scoring pad.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-2">
                    Toss Winner
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[teamA, teamB].map((t) =>
                      t ? (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setTossTeamId(t.id)}
                          className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-colors ${
                            (tossTeamId || match.teamAId) === t.id
                              ? 'border-emerald-600 bg-emerald-500/10 text-neutral-900 dark:text-white'
                              : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                          }`}
                        >
                          <TeamLogo team={t} size="xs" />
                          <span className="text-sm font-semibold truncate">{t.shortName}</span>
                        </button>
                      ) : null
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-2">
                    Decision
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['bat', 'bowl'] as const).map((dec) => (
                      <button
                        key={dec}
                        type="button"
                        onClick={() => setTossDecision(dec)}
                        className={`py-3 rounded-xl border text-sm font-semibold transition-colors ${
                          tossDecision === dec
                            ? 'border-emerald-600 bg-emerald-500/10 text-neutral-900 dark:text-white'
                            : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300'
                        }`}
                      >
                        {dec === 'bat' ? 'Bat First' : 'Bowl First'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartMatch(match.id, tossTeamId || match.teamAId, tossDecision)}
                className="w-full py-3 rounded-xl bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Play size={16} />
                Start Live Scoring
              </button>
            </div>
          ) : match.status === 'live' ? (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 space-y-5">
              {/* Active Batters & Bowler Controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="striker-sel" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Striker · {strikerLine?.runs ?? 0}({strikerLine?.balls ?? 0})
                  </label>
                  <select
                    id="striker-sel"
                    value={match.strikerId || ''}
                    onChange={(e) => onChangeLineup(match.id, { strikerId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-medium text-neutral-900 dark:text-neutral-100"
                  >
                    {(battingTeam?.players || []).map((p) => (
                      <option key={p.id} value={p.id} disabled={outIds.has(p.id) || p.id === match.nonStrikerId}>
                        {p.name} {outIds.has(p.id) ? '(Out)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="nonstriker-sel" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Non-Striker · {nonStrikerLine?.runs ?? 0}({nonStrikerLine?.balls ?? 0})
                  </label>
                  <select
                    id="nonstriker-sel"
                    value={match.nonStrikerId || ''}
                    onChange={(e) => onChangeLineup(match.id, { nonStrikerId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-medium text-neutral-900 dark:text-neutral-100"
                  >
                    {(battingTeam?.players || []).map((p) => (
                      <option key={p.id} value={p.id} disabled={outIds.has(p.id) || p.id === match.strikerId}>
                        {p.name} {outIds.has(p.id) ? '(Out)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="bowler-sel" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                    Bowler · {bowlerLine ? `${bowlerLine.wickets}-${bowlerLine.runsConceded} (${bowlerLine.oversText})` : '0-0'}
                  </label>
                  <select
                    id="bowler-sel"
                    value={match.currentBowlerId || ''}
                    onChange={(e) => onChangeLineup(match.id, { currentBowlerId: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-medium text-neutral-900 dark:text-neutral-100"
                  >
                    {(bowlingTeam?.players || []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.role === 'All-Rounder' ? 'AR' : p.role === 'Wicket-Keeper' ? 'WK' : p.role === 'Bowler' ? 'Bowl' : 'Bat'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Innings / Match Transition Banner when overs or chase reached */}
              {(isInningsLimitReached || isChaseComplete) && (
                <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                    {match.currentInnings === 1
                      ? 'First innings completed. Ready to start the chase.'
                      : 'Target reached or overs completed. Finalize match result to update points table.'}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      match.currentInnings === 1
                        ? onEndInnings(match.id)
                        : onCompleteMatch(match.id)
                    }
                    className="px-4 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    {match.currentInnings === 1 ? 'Start 2nd Innings' : 'Complete Match'}
                  </button>
                </div>
              )}

              {/* Extra sub-keypad */}
              {extraMenu && (
                <div className="p-3 rounded-xl bg-neutral-100 dark:bg-[#0D1512] border border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300 capitalize">
                    {extraMenu === 'noball' ? 'No-Ball' : extraMenu === 'legbye' ? 'Leg-Bye' : extraMenu} + runs:
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(extraMenu === 'bye' || extraMenu === 'legbye' ? [1, 2, 3, 4] : [0, 1, 2, 3, 4, 6]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => {
                          onRecordBall({
                            matchId: match.id,
                            batRuns: r,
                            extraType: extraMenu,
                            isWicket: false,
                          });
                          setExtraMenu(null);
                        }}
                        className="min-w-[44px] h-10 px-3 rounded-lg bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 text-sm font-mono-num font-bold text-neutral-900 dark:text-white hover:border-emerald-500 transition-colors"
                      >
                        +{r}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setExtraMenu(null)}
                      aria-label="Cancel extra"
                      className="h-10 px-2.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </div>
              )}

              {/* Primary Scoring Keypad (>=48px touch targets) */}
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                {[0, 1, 2, 3].map((run) => (
                  <button
                    key={run}
                    type="button"
                    aria-label={`Score ${run} run${run === 1 ? '' : 's'}`}
                    onClick={() =>
                      onRecordBall({
                        matchId: match.id,
                        batRuns: run,
                        extraType: 'none',
                        isWicket: false,
                      })
                    }
                    className="h-14 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#16221E] hover:bg-neutral-100 dark:hover:bg-[#1D2D28] font-display text-2xl font-bold text-neutral-900 dark:text-white font-mono-num transition-transform active:scale-95"
                  >
                    {run}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Score 4 runs boundary"
                  onClick={() =>
                    onRecordBall({
                      matchId: match.id,
                      batRuns: 4,
                      extraType: 'none',
                      isWicket: false,
                    })
                  }
                  className="h-14 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display text-2xl font-extrabold font-mono-num transition-transform active:scale-95"
                >
                  4
                </button>
                <button
                  type="button"
                  aria-label="Score 6 runs maximum"
                  onClick={() =>
                    onRecordBall({
                      matchId: match.id,
                      batRuns: 6,
                      extraType: 'none',
                      isWicket: false,
                    })
                  }
                  className="h-14 rounded-xl bg-amber-500 hover:bg-amber-600 text-neutral-950 font-display text-2xl font-extrabold font-mono-num transition-transform active:scale-95"
                >
                  6
                </button>
              </div>

              {/* Extras & Wicket Row */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <button
                  type="button"
                  onClick={() => setExtraMenu(extraMenu === 'wide' ? null : 'wide')}
                  className="h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1512] hover:bg-neutral-50 dark:hover:bg-[#182420] text-sm font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
                >
                  Wide
                </button>
                <button
                  type="button"
                  onClick={() => setExtraMenu(extraMenu === 'noball' ? null : 'noball')}
                  className="h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1512] hover:bg-neutral-50 dark:hover:bg-[#182420] text-sm font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
                >
                  No-Ball
                </button>
                <button
                  type="button"
                  onClick={() => setExtraMenu(extraMenu === 'bye' ? null : 'bye')}
                  className="h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1512] hover:bg-neutral-50 dark:hover:bg-[#182420] text-sm font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
                >
                  Bye
                </button>
                <button
                  type="button"
                  onClick={() => setExtraMenu(extraMenu === 'legbye' ? null : 'legbye')}
                  className="h-11 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#0D1512] hover:bg-neutral-50 dark:hover:bg-[#182420] text-sm font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
                >
                  Leg-Bye
                </button>
                <button
                  type="button"
                  onClick={() => setWicketModalOpen(true)}
                  className="col-span-2 sm:col-span-1 h-11 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold tracking-wide transition-transform active:scale-95"
                >
                  Wicket
                </button>
              </div>

              {/* Utility Actions */}
              <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onUndoBall(match.id)}
                    disabled={match.balls.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 disabled:opacity-40 transition-colors"
                  >
                    <RotateCcw size={14} />
                    Undo Ball
                  </button>
                  <button
                    type="button"
                    onClick={() => onSwapStrike(match.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                  >
                    <ArrowLeftRight size={14} />
                    Swap Strike
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {match.currentInnings === 1 ? (
                    <button
                      type="button"
                      onClick={() => {
                        onEndInnings(match.id);
                        setScorecardTab(2);
                      }}
                      className="px-3.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                    >
                      End 1st Innings
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCompleteMatch(match.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold transition-colors"
                    >
                      <CheckCircle2 size={14} />
                      Finish Match
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-semibold text-sm">
                <CheckCircle2 size={17} />
                Match Completed
              </div>
              <p className="mt-1 font-display text-2xl font-bold text-neutral-900 dark:text-white">
                {match.resultText || 'Result recorded'}
              </p>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
                Points and Net Run Rate have been updated in the standings table.
              </p>
            </div>
          )}

          {/* Ball-by-Ball Commentary Stream */}
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
                Ball-by-Ball Commentary
              </h3>
              <span className="text-xs text-neutral-500 dark:text-neutral-400 font-mono-num">
                {match.balls.length} deliveries
              </span>
            </div>
            <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80 max-h-72 overflow-y-auto">
              {match.balls.length === 0 ? (
                <div className="p-6 text-sm text-neutral-500 text-center">
                  Start recording deliveries to stream live commentary.
                </div>
              ) : (
                [...match.balls]
                  .reverse()
                  .slice(0, 18)
                  .map((b) => {
                    const chip = formatBallChip(b);
                    const chipCls = b.isWicket
                      ? 'bg-red-600 text-white'
                      : b.batRuns === 6
                        ? 'bg-amber-500 text-neutral-950'
                        : b.batRuns === 4
                          ? 'bg-emerald-600 text-white'
                          : 'bg-neutral-200 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200';
                    return (
                      <div key={b.id} className="px-6 py-3 flex items-start gap-3">
                        <span className="font-mono-num text-xs text-neutral-500 dark:text-neutral-400 w-9 pt-1 shrink-0">
                          {b.overNumber}.{b.ballInOver}
                        </span>
                        <span className={`min-w-7 h-7 px-1 rounded-md flex items-center justify-center text-xs font-mono-num font-bold shrink-0 ${chipCls}`}>
                          {chip}
                        </span>
                        <p className="text-sm text-neutral-700 dark:text-neutral-300 leading-snug">
                          {b.commentary}
                        </p>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        </div>

        {/* Right: Full Live Scorecard */}
        <div className="xl:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] overflow-hidden">
          <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-white">
              Scorecard
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-neutral-100 dark:bg-[#0B1210]">
              {([1, 2] as const).map((innNum) => {
                const t = teamMap.get(getBattingTeamId(match, innNum));
                return (
                  <button
                    key={innNum}
                    type="button"
                    onClick={() => setScorecardTab(innNum)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                      scorecardTab === innNum
                        ? 'bg-white dark:bg-[#192621] text-neutral-900 dark:text-white shadow-sm'
                        : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
                    }`}
                  >
                    {t?.shortName || `Inn ${innNum}`}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 space-y-6">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                {teamMap.get(viewInn.battingTeamId)?.name || 'Batting Team'}
              </span>
              <span className="font-mono-num text-lg font-bold text-neutral-900 dark:text-white">
                {viewInn.runs}/{viewInn.wickets}{' '}
                <span className="text-xs font-normal text-neutral-500">({viewInn.oversText} ov)</span>
              </span>
            </div>

            {/* Batting Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
                    <th className="text-left font-medium pb-2">Batter</th>
                    <th className="text-right font-medium pb-2 w-10">R</th>
                    <th className="text-right font-medium pb-2 w-10">B</th>
                    <th className="text-right font-medium pb-2 w-8">4s</th>
                    <th className="text-right font-medium pb-2 w-8">6s</th>
                    <th className="text-right font-medium pb-2 w-14">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                  {viewInn.battingLines.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 text-center text-xs text-neutral-500">
                        Innings not started yet
                      </td>
                    </tr>
                  ) : (
                    viewInn.battingLines.map((b) => (
                      <tr key={b.playerId} className="hover:bg-neutral-50 dark:hover:bg-white/[0.02]">
                        <td className="py-2.5 pr-2">
                          <div className="font-medium text-neutral-900 dark:text-neutral-100">
                            {b.playerName}
                            {!b.isOut && match.status === 'live' && scorecardTab === match.currentInnings && b.playerId === match.strikerId ? '*' : ''}
                          </div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400">
                            {b.isOut ? b.dismissalText : 'not out'}
                          </div>
                        </td>
                        <td className="py-2.5 text-right font-mono-num font-bold text-neutral-900 dark:text-white">{b.runs}</td>
                        <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{b.balls}</td>
                        <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{b.fours}</td>
                        <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{b.sixes}</td>
                        <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{b.strikeRate.toFixed(0)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between text-xs text-neutral-600 dark:text-neutral-400 pt-1">
              <span>Extras</span>
              <span className="font-mono-num">
                {viewInn.extras} (wd {viewInn.wides}, nb {viewInn.noBalls}, b {viewInn.byes}, lb {viewInn.legByes})
              </span>
            </div>

            {/* Bowling Table */}
            <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800">
                    <th className="text-left font-medium pb-2">Bowler</th>
                    <th className="text-right font-medium pb-2 w-12">O</th>
                    <th className="text-right font-medium pb-2 w-10">R</th>
                    <th className="text-right font-medium pb-2 w-10">W</th>
                    <th className="text-right font-medium pb-2 w-14">Econ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                  {viewInn.bowlingLines.map((bw) => (
                    <tr key={bw.playerId} className="hover:bg-neutral-50 dark:hover:bg-white/[0.02]">
                      <td className="py-2.5 pr-2 font-medium text-neutral-900 dark:text-neutral-100">
                        {bw.playerName}
                      </td>
                      <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{bw.oversText}</td>
                      <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{bw.runsConceded}</td>
                      <td className="py-2.5 text-right font-mono-num font-bold text-neutral-900 dark:text-white">{bw.wickets}</td>
                      <td className="py-2.5 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{bw.economy.toFixed(1)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {viewInn.fallOfWickets.length > 0 && (
              <div className="pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-2">
                  Fall of Wickets
                </div>
                <div className="text-xs text-neutral-700 dark:text-neutral-300 font-mono-num leading-relaxed">
                  {viewInn.fallOfWickets
                    .map((f) => `${f.wicketNumber}-${f.score} (${f.batterName}, ${f.overText})`)
                    .join(' · ')}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Wicket Modal */}
      {wicketModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Record wicket"
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                Record Wicket
              </h3>
              <button
                type="button"
                onClick={() => setWicketModalOpen(false)}
                aria-label="Close wicket dialog"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                  Dismissal Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['bowled', 'Bowled'],
                      ['caught', 'Caught'],
                      ['lbw', 'LBW'],
                      ['run_out', 'Run Out'],
                      ['stumped', 'Stumped'],
                      ['hit_wicket', 'Hit Wkt'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setDismissalType(val)}
                      className={`py-2 px-2 rounded-lg border text-xs font-semibold transition-colors ${
                        dismissalType === val
                          ? 'border-red-600 bg-red-600/10 text-red-700 dark:text-red-400'
                          : 'border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {(dismissalType === 'caught' || dismissalType === 'run_out' || dismissalType === 'stumped') && (
                <div>
                  <label htmlFor="fielder-input" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    Fielder / Keeper (optional)
                  </label>
                  <input
                    id="fielder-input"
                    type="text"
                    value={fielderName}
                    onChange={(e) => setFielderName(e.target.value)}
                    placeholder="e.g. Rohit Verma"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                  />
                </div>
              )}

              {availableBatters.length > 0 && (
                <div>
                  <label htmlFor="next-batter-select" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                    Next Batter
                  </label>
                  <select
                    id="next-batter-select"
                    value={nextBatterId || availableBatters[0]?.id || ''}
                    onChange={(e) => setNextBatterId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                  >
                    {availableBatters.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWicketModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmWicket}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-sm font-semibold"
              >
                Confirm Wicket
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
