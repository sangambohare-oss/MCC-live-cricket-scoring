import { ArrowRight, Calendar, Flame, Radio, Trophy, Tv } from 'lucide-react';
import { HERO_GROUND_IMAGE } from '../data/seedData';
import { Highlight, Match, PointsRow, Team } from '../types/cricket';
import {
  computeRequiredRunRate,
  formatBallChip,
  getBattingTeamId,
  getBowlingTeamId,
  summarizeInnings,
} from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

interface OverviewViewProps {
  teams: Team[];
  matches: Match[];
  pointsTable: PointsRow[];
  highlights: Highlight[];
  teamMap: Map<string, Team>;
  isAdmin: boolean;
  tournamentSettings: { name: string; season: string; venue: string };
  onNavigate: (tab: 'overview' | 'scorer' | 'points' | 'teams' | 'stats' | 'highlights' | 'admin') => void;
  onScoreMatch: (matchId: string) => void;
  onOpenBroadcast: (matchId: string) => void;
}

export function OverviewView({
  teams,
  matches,
  pointsTable,
  highlights,
  teamMap,
  isAdmin,
  tournamentSettings,
  onNavigate,
  onScoreMatch,
  onOpenBroadcast,
}: OverviewViewProps) {
  const featuredMatch =
    matches.find((m) => m.status === 'live') ||
    matches.find((m) => m.status === 'upcoming') ||
    matches[matches.length - 1];

  const inn1 = featuredMatch ? summarizeInnings(featuredMatch, 1, teamMap) : null;
  const inn2 = featuredMatch ? summarizeInnings(featuredMatch, 2, teamMap) : null;
  const activeInn =
    featuredMatch && inn1 && inn2
      ? featuredMatch.currentInnings === 2
        ? inn2
        : inn1
      : null;

  const battingTeam = featuredMatch
    ? teamMap.get(getBattingTeamId(featuredMatch, featuredMatch.currentInnings))
    : undefined;
  const bowlingTeam = featuredMatch
    ? teamMap.get(getBowlingTeamId(featuredMatch, featuredMatch.currentInnings))
    : undefined;

  const totalRuns = matches.reduce(
    (sum, m) =>
      sum + m.balls.reduce((s, b) => s + (b.extraType === 'bye' || b.extraType === 'legbye' ? b.extras : b.batRuns + b.extras), 0),
    0
  );
  const totalWickets = matches.reduce(
    (sum, m) => sum + m.balls.filter((b) => b.isWicket).length,
    0
  );
  const totalSixes = matches.reduce(
    (sum, m) => sum + m.balls.filter((b) => b.extraType === 'none' && b.batRuns === 6).length,
    0
  );

  const upcomingMatches = matches.filter((m) => m.status === 'upcoming').slice(0, 3);
  const completedRecent = matches
    .filter((m) => m.status === 'completed')
    .sort((a, b) => b.matchNumber - a.matchNumber)
    .slice(0, 3);

  const target = featuredMatch?.currentInnings === 2 && inn1 ? inn1.runs + 1 : null;
  const runsNeeded = target !== null && activeInn ? Math.max(0, target - activeInn.runs) : null;
  const ballsLeft =
    featuredMatch && activeInn ? Math.max(0, featuredMatch.oversLimit * 6 - activeInn.legalBalls) : 0;
  const rrr =
    featuredMatch && target !== null && activeInn
      ? computeRequiredRunRate(target, activeInn.runs, activeInn.legalBalls, featuredMatch.oversLimit)
      : null;

  return (
    <div className="space-y-8">
      {/* Hero Banner with Live Match Center */}
      <section className="relative rounded-3xl overflow-hidden border border-neutral-200 dark:border-neutral-800 min-h-[380px] flex flex-col justify-between bg-[#0B1411]">
        <img
          src={HERO_GROUND_IMAGE}
          alt="MCC Karutola Village Cricket Ground at golden hour dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#070E0B] via-[#070E0B]/70 to-[#070E0B]/40"
        />

        <div className="relative z-10 p-6 sm:p-10 flex flex-col lg:flex-row lg:items-end justify-between gap-8 mt-auto">
          <div className="max-w-xl">
            <p className="text-xs sm:text-sm font-medium text-emerald-300 tracking-wide">
              {tournamentSettings.name} · Season {tournamentSettings.season} · {tournamentSettings.venue}
            </p>
            <h1 className="mt-2 font-display text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[0.98] text-balance">
              MCC Karutola Cricket Live
            </h1>
            <p className="mt-3 text-sm sm:text-base text-neutral-200/90 max-w-lg leading-relaxed">
              Real-time ball-by-ball scoring, broadcast overlays, team entries, player leaderboards, and live points standings for every match at our village ground.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              {featuredMatch && (
                <button
                  type="button"
                  onClick={() => onScoreMatch(featuredMatch.id)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D6E4C] hover:bg-[#108059] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                >
                  {isAdmin ? 'Open Live Scorer' : 'Watch Scorecard'}
                  <ArrowRight size={16} />
                </button>
              )}
              {featuredMatch && (
                <button
                  type="button"
                  onClick={() => onOpenBroadcast(featuredMatch.id)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 backdrop-blur-sm text-sm font-medium transition-colors whitespace-nowrap"
                >
                  <Tv size={16} />
                  Stream Overlay
                </button>
              )}
            </div>
          </div>

          {/* Featured Live Scorebug Card */}
          {featuredMatch && activeInn && (
            <div className="w-full lg:w-[410px] shrink-0 rounded-2xl border border-white/15 bg-[#0A1310]/90 backdrop-blur-md p-5 text-white">
              <div className="flex items-center justify-between text-xs text-neutral-300 mb-4">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  {featuredMatch.status === 'live' ? (
                    <>
                      <Radio size={13} className="text-red-400" />
                      <span className="text-red-400">Live Now</span>
                    </>
                  ) : (
                    <span>Next Match</span>
                  )}
                </span>
                <span>{featuredMatch.stage}</span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {battingTeam && <TeamLogo team={battingTeam} size="md" />}
                  <div className="min-w-0">
                    <div className="text-xs text-neutral-400 truncate">{battingTeam?.name}</div>
                    <div className="font-display text-4xl font-extrabold leading-none font-mono-num">
                      {activeInn.runs}/{activeInn.wickets}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-mono-num text-base font-bold">
                    {activeInn.oversText}
                    <span className="text-xs font-normal text-neutral-400">
                      /{featuredMatch.oversLimit} ov
                    </span>
                  </div>
                  <div className="text-xs text-neutral-400 font-mono-num">
                    CRR {activeInn.runRate.toFixed(2)}
                  </div>
                </div>
              </div>

              {featuredMatch.currentInnings === 2 && inn1 && bowlingTeam && (
                <div className="mt-3 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs">
                  <span className="text-neutral-300 whitespace-nowrap">
                    {bowlingTeam.shortName}: {inn1.runs}/{inn1.wickets} ({inn1.oversText})
                  </span>
                  {runsNeeded !== null && (
                    <span className="text-emerald-300 font-mono-num font-medium whitespace-nowrap">
                      Need {runsNeeded} ({ballsLeft}b) · RRR {rrr?.toFixed(2)}
                    </span>
                  )}
                </div>
              )}

              {/* Last 6 Balls */}
              {activeInn.recentBalls.length > 0 && (
                <div className="mt-3 flex items-center gap-1.5">
                  {activeInn.recentBalls.slice(-6).map((b) => {
                    const chip = formatBallChip(b);
                    const cls = b.isWicket
                      ? 'bg-red-600 text-white'
                      : b.batRuns === 6
                        ? 'bg-amber-500 text-neutral-950'
                        : b.batRuns === 4
                          ? 'bg-emerald-500 text-neutral-950'
                          : 'bg-white/10 text-neutral-200';
                    return (
                      <span
                        key={b.id}
                        className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-mono-num font-bold ${cls}`}
                      >
                        {chip}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Full-Width Tournament KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Teams Entered', value: teams.length, sub: 'Confirmed squads' },
          { label: 'Total Runs', value: totalRuns, sub: `${matches.filter((m) => m.status !== 'upcoming').length} matches played` },
          { label: 'Wickets Fallen', value: totalWickets, sub: 'Bowled, caught & more' },
          { label: 'Sixes Cleared', value: totalSixes, sub: 'Over the rope' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] px-5 py-4"
          >
            <div className="text-xs text-neutral-500 dark:text-neutral-400">{stat.label}</div>
            <div className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-neutral-900 dark:text-white font-mono-num">
              {stat.value}
            </div>
            <div className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{stat.sub}</div>
          </div>
        ))}
      </section>

      {/* Two-Column Content: Standings Preview & Highlights Feed */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Points Standings Snapshot */}
        <div className="lg:col-span-7 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] flex flex-col">
          <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <Trophy size={16} className="text-amber-500" />
              Tournament Standings
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('points')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              Full Table
            </button>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-100 dark:border-neutral-800/80">
                  <th className="text-left font-medium py-3 pl-6 pr-2 w-10">#</th>
                  <th className="text-left font-medium py-3 px-2">Team</th>
                  <th className="text-right font-medium py-3 px-2 w-10">P</th>
                  <th className="text-right font-medium py-3 px-2 w-10">W</th>
                  <th className="text-right font-medium py-3 px-2 w-10">L</th>
                  <th className="text-right font-medium py-3 px-2 w-16">NRR</th>
                  <th className="text-right font-medium py-3 pl-2 pr-6 w-12">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                {pointsTable.slice(0, 6).map((row, idx) => (
                  <tr
                    key={row.team.id}
                    className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors"
                  >
                    <td className="py-3 pl-6 pr-2 font-mono-num text-xs text-neutral-500 dark:text-neutral-400">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <TeamLogo team={row.team} size="xs" />
                        <span className="font-medium text-neutral-900 dark:text-neutral-100 truncate">
                          {row.team.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num text-neutral-600 dark:text-neutral-400">
                      {row.played}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num text-neutral-600 dark:text-neutral-400">
                      {row.won}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num text-neutral-600 dark:text-neutral-400">
                      {row.lost}
                    </td>
                    <td className="py-3 px-2 text-right font-mono-num text-xs text-neutral-700 dark:text-neutral-300">
                      {row.nrr >= 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                    </td>
                    <td className="py-3 pl-2 pr-6 text-right font-mono-num font-bold text-neutral-900 dark:text-white">
                      {row.points}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Highlights Snapshot */}
        <div className="lg:col-span-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] flex flex-col">
          <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <Flame size={16} className="text-amber-500" />
              Latest Highlights
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('highlights')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-neutral-100 dark:divide-neutral-800/70 flex-1">
            {highlights.slice(0, 5).map((hl) => (
              <div key={hl.id} className="px-6 py-3.5 hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                  <span
                    className={
                      hl.category === 'wicket'
                        ? 'text-red-600 dark:text-red-400 font-semibold'
                        : hl.category === 'six'
                          ? 'text-amber-600 dark:text-amber-400 font-semibold'
                          : hl.category === 'four'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'font-semibold text-neutral-700 dark:text-neutral-300'
                    }
                  >
                    {hl.category === 'six'
                      ? 'Six'
                      : hl.category === 'four'
                        ? 'Four'
                        : hl.category === 'wicket'
                          ? 'Wicket'
                          : hl.category === 'milestone'
                            ? 'Milestone'
                            : hl.category === 'result'
                              ? 'Result'
                              : 'Moment'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{hl.teamShortName}</span>
                  {hl.overLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{hl.overLabel}</span>
                    </>
                  )}
                </div>
                <div className="mt-1 text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {hl.title}
                </div>
                <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400 line-clamp-2">
                  {hl.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Upcoming Fixtures & Recent Results */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-white flex items-center gap-2">
              <Calendar size={16} className="text-emerald-600 dark:text-emerald-400" />
              Upcoming Fixtures
            </h2>
          </div>
          <div className="space-y-3">
            {upcomingMatches.length === 0 ? (
              <p className="text-sm text-neutral-500">All scheduled fixtures are complete.</p>
            ) : (
              upcomingMatches.map((m) => {
                const a = teamMap.get(m.teamAId);
                const b = teamMap.get(m.teamBId);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onScoreMatch(m.id)}
                    className="w-full text-left p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        Match {m.matchNumber} · {m.scheduledAt} · {m.oversLimit} ov
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="flex items-center gap-2">
                          {a && <TeamLogo team={a} size="xs" />}
                          <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                            {a?.shortName}
                          </span>
                        </div>
                        <span className="text-xs text-neutral-400">vs</span>
                        <div className="flex items-center gap-2">
                          {b && <TeamLogo team={b} size="xs" />}
                          <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                            {b?.shortName}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                      {isAdmin ? 'Start' : 'View'}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-white mb-4">
            Recent Results
          </h2>
          <div className="space-y-3">
            {completedRecent.map((m) => {
              const a = teamMap.get(m.teamAId);
              const b = teamMap.get(m.teamBId);
              const s1 = summarizeInnings(m, 1, teamMap);
              const s2 = summarizeInnings(m, 2, teamMap);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onScoreMatch(m.id)}
                  className="w-full text-left p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                    <span>Match {m.matchNumber} · {m.stage}</span>
                    <span>Final</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      {a && <TeamLogo team={a} size="xs" />}
                      <span className="font-semibold text-neutral-900 dark:text-white">{a?.shortName}</span>
                    </div>
                    <span className="font-mono-num text-neutral-700 dark:text-neutral-300">
                      {s1.runs}/{s1.wickets} ({s1.oversText})
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2">
                      {b && <TeamLogo team={b} size="xs" />}
                      <span className="font-semibold text-neutral-900 dark:text-white">{b?.shortName}</span>
                    </div>
                    <span className="font-mono-num text-neutral-700 dark:text-neutral-300">
                      {s2.runs}/{s2.wickets} ({s2.oversText})
                    </span>
                  </div>
                  {m.resultText && (
                    <div className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {m.resultText}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
