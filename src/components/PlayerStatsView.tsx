import { useMemo, useState } from 'react';
import { Award, Search, Target, X } from 'lucide-react';
import { PlayerAggregateStat, Team } from '../types/cricket';
import { formatOvers } from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

interface PlayerStatsViewProps {
  stats: PlayerAggregateStat[];
  teams: Team[];
  teamMap: Map<string, Team>;
}

export function PlayerStatsView({ stats, teams, teamMap }: PlayerStatsViewProps) {
  const [mode, setMode] = useState<'batting' | 'bowling'>('batting');
  const [teamFilter, setTeamFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPlayer, setSelectedPlayer] = useState<PlayerAggregateStat | null>(null);

  const activeStats = useMemo(() => stats.filter((s) => s.matches > 0), [stats]);

  const orangeCap = useMemo(
    () => [...activeStats].sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate)[0],
    [activeStats]
  );

  const purpleCap = useMemo(
    () =>
      [...activeStats].sort(
        (a, b) => b.wickets - a.wickets || a.bowlingEconomy - b.bowlingEconomy
      )[0],
    [activeStats]
  );

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = stats.filter((s) => {
      if (teamFilter !== 'all' && s.teamId !== teamFilter) return false;
      if (q && !s.playerName.toLowerCase().includes(q) && !s.teamName.toLowerCase().includes(q)) {
        return false;
      }
      return s.matches > 0 || q.length > 0;
    });

    if (mode === 'batting') {
      return list.sort((a, b) => b.runs - a.runs || b.strikeRate - a.strikeRate);
    }
    return list.sort((a, b) => b.wickets - a.wickets || a.bowlingEconomy - b.bowlingEconomy);
  }, [stats, teamFilter, searchQuery, mode]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
          Player Statistics
        </h1>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Cumulative batting and bowling records updated live with every recorded delivery.
        </p>
      </div>

      {/* Cap Leaders */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orangeCap && (
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
                <Award size={14} />
                Leading Run Scorer
              </div>
              <div className="mt-1.5 font-display text-3xl font-bold text-neutral-900 dark:text-white truncate">
                {orangeCap.playerName}
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {orangeCap.teamName} · HS {orangeCap.highestScore} · SR {orangeCap.strikeRate.toFixed(1)}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display text-5xl font-extrabold text-amber-500 font-mono-num leading-none">
                {orangeCap.runs}
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Runs</div>
            </div>
          </div>
        )}

        {purpleCap && (
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Target size={14} />
                Leading Wicket Taker
              </div>
              <div className="mt-1.5 font-display text-3xl font-bold text-neutral-900 dark:text-white truncate">
                {purpleCap.playerName}
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                {purpleCap.teamName} · Best {purpleCap.bestBowlingText} · Econ {purpleCap.bowlingEconomy.toFixed(2)}
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-display text-5xl font-extrabold text-emerald-600 dark:text-emerald-400 font-mono-num leading-none">
                {purpleCap.wickets}
              </div>
              <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Wickets</div>
            </div>
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-200/70 dark:bg-[#141E1A] self-start">
          <button
            type="button"
            onClick={() => setMode('batting')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'batting'
                ? 'bg-white dark:bg-[#1F2F29] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Batting
          </button>
          <button
            type="button"
            onClick={() => setMode('bowling')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'bowling'
                ? 'bg-white dark:bg-[#1F2F29] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400'
            }`}
          >
            Bowling
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-56">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              aria-label="Search player"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search player..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] text-sm text-neutral-900 dark:text-white"
            />
          </div>

          <select
            aria-label="Filter by team"
            value={teamFilter}
            onChange={(e) => setTeamFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] text-sm text-neutral-900 dark:text-white"
          >
            <option value="all">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Leaderboard Table */}
      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] overflow-hidden">
        <div className="overflow-x-auto">
          {mode === 'batting' ? (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#0D1512]">
                  <th className="text-left font-medium py-3.5 pl-6 pr-2 w-10">#</th>
                  <th className="text-left font-medium py-3.5 px-3">Player</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12">Mat</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14">Runs</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14">HS</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14 hidden sm:table-cell">Avg</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14">SR</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12 hidden md:table-cell">4s</th>
                  <th className="text-right font-medium py-3.5 pl-3 pr-6 w-12">6s</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                {filtered.slice(0, 25).map((p, idx) => {
                  const tm = teamMap.get(p.teamId);
                  return (
                    <tr
                      key={p.playerId}
                      onClick={() => setSelectedPlayer(p)}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-2 font-mono-num text-xs text-neutral-500">{idx + 1}</td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {tm && <TeamLogo team={tm} size="xs" />}
                          <div className="min-w-0">
                            <div className="font-semibold text-neutral-900 dark:text-white truncate">{p.playerName}</div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400">{p.teamShortName} · {p.role}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{p.matches}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num font-bold text-neutral-900 dark:text-white">{p.runs}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-700 dark:text-neutral-300">{p.highestScore}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400 hidden sm:table-cell">{p.battingAverage.toFixed(1)}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-700 dark:text-neutral-300">{p.strikeRate.toFixed(1)}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400 hidden md:table-cell">{p.fours}</td>
                      <td className="py-3.5 pl-3 pr-6 text-right font-mono-num text-amber-600 dark:text-amber-400 font-semibold">{p.sixes}</td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-10 text-center text-sm text-neutral-500">
                      No matching players found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/70 dark:bg-[#0D1512]">
                  <th className="text-left font-medium py-3.5 pl-6 pr-2 w-10">#</th>
                  <th className="text-left font-medium py-3.5 px-3">Player</th>
                  <th className="text-right font-medium py-3.5 px-3 w-12">Mat</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14">Ov</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14">Runs</th>
                  <th className="text-right font-medium py-3.5 px-3 w-14">Wkts</th>
                  <th className="text-right font-medium py-3.5 px-3 w-16 hidden sm:table-cell">Best</th>
                  <th className="text-right font-medium py-3.5 pl-3 pr-6 w-16">Econ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800/70">
                {filtered.slice(0, 25).map((p, idx) => {
                  const tm = teamMap.get(p.teamId);
                  return (
                    <tr
                      key={p.playerId}
                      onClick={() => setSelectedPlayer(p)}
                      className="hover:bg-neutral-50 dark:hover:bg-white/[0.02] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 pl-6 pr-2 font-mono-num text-xs text-neutral-500">{idx + 1}</td>
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {tm && <TeamLogo team={tm} size="xs" />}
                          <div className="min-w-0">
                            <div className="font-semibold text-neutral-900 dark:text-white truncate">{p.playerName}</div>
                            <div className="text-xs text-neutral-500 dark:text-neutral-400">{p.teamShortName} · {p.role}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{p.matches}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-700 dark:text-neutral-300">{formatOvers(p.ballsBowled)}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-600 dark:text-neutral-400">{p.runsConceded}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num font-bold text-emerald-700 dark:text-emerald-400">{p.wickets}</td>
                      <td className="py-3.5 px-3 text-right font-mono-num text-neutral-700 dark:text-neutral-300 hidden sm:table-cell">{p.bestBowlingText}</td>
                      <td className="py-3.5 pl-3 pr-6 text-right font-mono-num text-neutral-700 dark:text-neutral-300">{p.bowlingEconomy.toFixed(2)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Player Profile Modal */}
      {selectedPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedPlayer.playerName} statistics`}
        >
          <div className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {teamMap.get(selectedPlayer.teamId) && (
                  <TeamLogo team={teamMap.get(selectedPlayer.teamId)!} size="md" />
                )}
                <div className="min-w-0">
                  <h3 className="font-display text-2xl font-bold text-neutral-900 dark:text-white truncate">
                    {selectedPlayer.playerName}
                  </h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {selectedPlayer.teamName} · {selectedPlayer.role}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPlayer(null)}
                aria-label="Close player profile"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { label: 'Runs', value: selectedPlayer.runs },
                { label: 'Strike Rate', value: selectedPlayer.strikeRate.toFixed(1) },
                { label: 'High Score', value: selectedPlayer.highestScore },
                { label: 'Wickets', value: selectedPlayer.wickets },
                { label: 'Economy', value: selectedPlayer.bowlingEconomy.toFixed(2) },
                { label: 'Best Bowl', value: selectedPlayer.bestBowlingText },
              ].map((cell) => (
                <div key={cell.label} className="rounded-xl bg-neutral-50 dark:bg-[#0D1512] p-3 border border-neutral-100 dark:border-neutral-800">
                  <div className="font-display text-2xl font-bold text-neutral-900 dark:text-white font-mono-num">
                    {cell.value}
                  </div>
                  <div className="text-[11px] text-neutral-500 dark:text-neutral-400 mt-0.5">
                    {cell.label}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
