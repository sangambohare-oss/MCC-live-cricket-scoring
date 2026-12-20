import { useState } from 'react';
import { Match, PointsRow, Team } from '../types/cricket';
import { formatOvers, summarizeInnings } from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

interface PointsTableViewProps {
  pointsTable: PointsRow[];
  matches: Match[];
  teamMap: Map<string, Team>;
  isAdmin: boolean;
  onScoreMatch: (matchId: string) => void;
}

export function PointsTableView({
  pointsTable,
  matches,
  teamMap,
  isAdmin,
  onScoreMatch,
}: PointsTableViewProps) {
  const [subTab, setSubTab] = useState<'table' | 'fixtures'>('table');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            Points Table
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Ranked by Points (2 for win, 1 for tie) and official ICC Net Run Rate. Top 4 teams qualify for Semi-Finals.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-200/70 dark:bg-[#141E1A] self-start">
          <button
            type="button"
            onClick={() => setSubTab('table')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'table'
                ? 'bg-white dark:bg-[#1F2F29] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Standings
          </button>
          <button
            type="button"
            onClick={() => setSubTab('fixtures')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'fixtures'
                ? 'bg-white dark:bg-[#1F2F29] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            Matches ({matches.length})
          </button>
        </div>
      </div>

      {subTab === 'table' ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#0D1512]">
                  <th className="text-left font-medium py-3.5 pl-6 pr-2 w-12">Pos</th>
                  <th className="text-left font-medium py-3.5 px-3">Team</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12">P</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12">W</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12">L</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12">T</th>
                  <th className="text-right font-medium py-3.5 px-3 w-20">NRR</th>
                  <th className="text-right font-medium py-3.5 px-3 w-24 hidden md:table-cell">For</th>
                  <th className="text-right font-medium py-3.5 px-3 w-24 hidden md:table-cell">Against</th>
                  <th className="text-center font-medium py-3.5 px-3 w-28 hidden sm:table-cell">Form</th>
                  <th className="text-right font-medium py-3.5 pl-3 pr-6 w-14">Pts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                {pointsTable.map((row, index) => {
                  const qualifies = index < 4;
                  return (
                    <tr
                      key={row.team.id}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-4 pl-6 pr-2 font-mono-num text-xs text-neutral-600 dark:text-neutral-400">
                        <span className="font-semibold text-neutral-900 dark:text-white">
                          {index + 1}
                        </span>
                        {qualifies && (
                          <span className="ml-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                            Q
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <TeamLogo team={row.team} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-neutral-900 dark:text-white truncate">
                              {row.team.name}
                            </div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                              {row.team.village} · Capt. {row.team.captainName}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-3 text-right font-mono-num text-neutral-700 dark:text-neutral-300">
                        {row.played}
                      </td>
                      <td className="py-4 px-3 text-right font-mono-num text-emerald-700 dark:text-emerald-400 font-medium">
                        {row.won}
                      </td>
                      <td className="py-4 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400">
                        {row.lost}
                      </td>
                      <td className="py-4 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400">
                        {row.tied}
                      </td>
                      <td
                        className={`py-4 px-3 text-right font-mono-num font-medium ${
                          row.nrr > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.nrr < 0
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-neutral-500'
                        }`}
                      >
                        {row.nrr > 0 ? `+${row.nrr.toFixed(3)}` : row.nrr.toFixed(3)}
                      </td>
                      <td className="py-4 px-3 text-right font-mono-num text-xs text-neutral-600 dark:text-neutral-400 hidden md:table-cell">
                        {row.runsFor}/{formatOvers(row.oversFacedBalls)}
                      </td>
                      <td className="py-4 px-3 text-right font-mono-num text-xs text-neutral-600 dark:text-neutral-400 hidden md:table-cell">
                        {row.runsAgainst}/{formatOvers(row.oversBowledBalls)}
                      </td>
                      <td className="py-4 px-3 hidden sm:table-cell">
                        <div className="flex items-center justify-center gap-1">
                          {row.form.length === 0 ? (
                            <span className="text-xs text-neutral-400">—</span>
                          ) : (
                            row.form.map((res, i) => (
                              <span
                                key={`${row.team.id}-f-${i}`}
                                className={`w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-mono-num font-bold ${
                                  res === 'W'
                                    ? 'bg-emerald-600/15 text-emerald-700 dark:text-emerald-400'
                                    : res === 'L'
                                      ? 'bg-red-600/15 text-red-700 dark:text-red-400'
                                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                }`}
                              >
                                {res}
                              </span>
                            ))
                          )}
                        </div>
                      </td>
                      <td className="py-4 pl-3 pr-6 text-right font-mono-num text-base font-extrabold text-neutral-900 dark:text-white">
                        {row.points}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-3.5 border-t border-neutral-100 dark:border-neutral-800/80 text-xs text-neutral-500 dark:text-neutral-400 flex flex-wrap items-center gap-x-4 gap-y-1">
            <span>Q = Semi-Final qualification zone (Top 4)</span>
            <span aria-hidden="true">·</span>
            <span>NRR = (Runs Scored / Overs Faced) − (Runs Conceded / Overs Bowled)</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {matches.map((m) => {
            const a = teamMap.get(m.teamAId);
            const b = teamMap.get(m.teamBId);
            const inn1 = summarizeInnings(m, 1, teamMap);
            const inn2 = summarizeInnings(m, 2, teamMap);
            return (
              <div
                key={m.id}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                    <span>Match {m.matchNumber} · {m.stage}</span>
                    <span
                      className={
                        m.status === 'live'
                          ? 'text-red-600 dark:text-red-400 font-semibold'
                          : m.status === 'completed'
                            ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                            : 'text-amber-700 dark:text-amber-400 font-semibold'
                      }
                    >
                      {m.status === 'live' ? 'Live' : m.status === 'completed' ? 'Final' : 'Upcoming'}
                    </span>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {a && <TeamLogo team={a} size="sm" />}
                        <span className="font-semibold text-neutral-900 dark:text-white">
                          {a?.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-neutral-900 dark:text-white">
                        {m.status === 'upcoming' ? '—' : `${inn1.runs}/${inn1.wickets} (${inn1.oversText})`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        {b && <TeamLogo team={b} size="sm" />}
                        <span className="font-semibold text-neutral-900 dark:text-white">
                          {b?.name}
                        </span>
                      </div>
                      <span className="font-mono-num text-sm font-bold text-neutral-900 dark:text-white">
                        {m.status === 'upcoming' || inn2.legalBalls === 0 && inn2.runs === 0
                          ? '—'
                          : `${inn2.runs}/${inn2.wickets} (${inn2.oversText})`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-2">
                  <span className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                    {m.resultText || `${m.scheduledAt} · ${m.oversLimit} Overs`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onScoreMatch(m.id)}
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
                  >
                    {isAdmin
                      ? m.status === 'live'
                        ? 'Score Live'
                        : m.status === 'upcoming'
                          ? 'Start Match'
                          : 'Scorecard'
                      : m.status === 'live'
                        ? 'View Live'
                        : 'Scorecard'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
