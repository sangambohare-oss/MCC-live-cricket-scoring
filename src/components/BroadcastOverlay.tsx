import { Radio, X } from 'lucide-react';
import { Match, Team } from '../types/cricket';
import {
  computeRequiredRunRate,
  formatBallChip,
  getBattingTeamId,
  getBowlingTeamId,
  summarizeInnings,
} from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

interface BroadcastOverlayProps {
  match: Match;
  teamMap: Map<string, Team>;
  onClose: () => void;
}

export function BroadcastOverlay({ match, teamMap, onClose }: BroadcastOverlayProps) {
  const inn1 = summarizeInnings(match, 1, teamMap);
  const inn2 = summarizeInnings(match, 2, teamMap);
  const activeInn = match.currentInnings === 2 ? inn2 : inn1;
  const battingTeam = teamMap.get(getBattingTeamId(match, match.currentInnings));
  const bowlingTeam = teamMap.get(getBowlingTeamId(match, match.currentInnings));

  const target = match.currentInnings === 2 ? inn1.runs + 1 : null;
  const runsNeeded = target !== null ? Math.max(0, target - activeInn.runs) : null;
  const ballsLeft = Math.max(0, match.oversLimit * 6 - activeInn.legalBalls);
  const rrr =
    target !== null
      ? computeRequiredRunRate(target, activeInn.runs, activeInn.legalBalls, match.oversLimit)
      : null;

  const striker = activeInn.battingLines.find((b) => b.playerId === match.strikerId);
  const nonStriker = activeInn.battingLines.find((b) => b.playerId === match.nonStrikerId);
  const bowler = activeInn.bowlingLines.find((b) => b.playerId === match.currentBowlerId);
  const lastSix = activeInn.recentBalls.slice(-6);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-end bg-[#050A08]/90 backdrop-blur-sm p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Live broadcast score overlay"
    >
      {/* Top Broadcast Controls */}
      <div className="flex items-center justify-between mb-auto pt-2">
        <div className="flex items-center gap-3 text-sm text-neutral-300">
          {match.status === 'live' && (
            <span className="inline-flex items-center gap-1.5 text-red-400 font-semibold tracking-wide">
              <Radio size={15} />
              Live Broadcast View
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span>MCC Karutola Stream Scorebug</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close broadcast overlay"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-sm font-medium transition-colors"
        >
          <X size={16} />
          Exit Broadcast
        </button>
      </div>

      {/* Preview Stage Message */}
      <div className="my-auto text-center px-4">
        <p className="text-xs font-medium tracking-wide text-emerald-400/90">
          Clean Broadcast Lower-Third Overlay
        </p>
        <h2 className="mt-2 font-display text-4xl sm:text-5xl font-bold text-white tracking-tight text-balance">
          {battingTeam?.name || 'Batting'} vs {bowlingTeam?.name || 'Bowling'}
        </h2>
        <p className="mt-2 text-sm text-neutral-400 max-w-lg mx-auto">
          Share this screen or capture the lower-third score strip directly during YouTube or Facebook Live coverage from Karutola Ground.
        </p>
      </div>

      {/* TV Lower-Third Scorebug */}
      <div className="w-full max-w-6xl mx-auto rounded-2xl overflow-hidden border border-white/15 bg-[#0C1512] shadow-2xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Team & Score Block */}
          <div
            className="lg:col-span-5 px-5 py-4 flex items-center justify-between gap-4 text-white"
            style={{
              background: `linear-gradient(135deg, ${battingTeam?.primaryColor || '#0D6E4C'} 0%, #0D1915 100%)`,
            }}
          >
            <div className="flex items-center gap-3 min-w-0">
              {battingTeam && <TeamLogo team={battingTeam} size="md" />}
              <div className="min-w-0">
                <div className="text-xs font-medium text-white/80 truncate">
                  {battingTeam?.shortName} · Inn {match.currentInnings}
                </div>
                <div className="font-display text-4xl sm:text-5xl font-extrabold leading-none tracking-tight font-mono-num">
                  {activeInn.runs}/{activeInn.wickets}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono-num text-xl font-bold text-white">
                {activeInn.oversText}
                <span className="text-sm font-normal text-white/70">/{match.oversLimit}</span>
              </div>
              <div className="text-xs text-white/80 font-mono-num">
                CRR {activeInn.runRate.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Active Crease Block */}
          <div className="lg:col-span-4 px-5 py-3.5 border-y lg:border-y-0 lg:border-x border-white/10 flex flex-col justify-center gap-1.5 text-sm">
            <div className="flex items-center justify-between text-white">
              <span className="font-semibold truncate">
                {striker?.playerName || 'Striker'}*
              </span>
              <span className="font-mono-num font-bold">
                {striker?.runs ?? 0}
                <span className="text-neutral-400 font-normal text-xs">
                  ({striker?.balls ?? 0})
                </span>
              </span>
            </div>
            <div className="flex items-center justify-between text-neutral-300">
              <span className="truncate">{nonStriker?.playerName || 'Non-striker'}</span>
              <span className="font-mono-num">
                {nonStriker?.runs ?? 0}
                <span className="text-neutral-500 text-xs">({nonStriker?.balls ?? 0})</span>
              </span>
            </div>
            <div className="pt-1 border-t border-white/10 flex items-center justify-between text-xs text-neutral-400">
              <span className="truncate">Bowling: {bowler?.playerName || 'Bowler'}</span>
              <span className="font-mono-num text-neutral-200">
                {bowler ? `${bowler.wickets}-${bowler.runsConceded} (${bowler.oversText})` : '0-0'}
              </span>
            </div>
          </div>

          {/* Recent Balls & Target Block */}
          <div className="lg:col-span-3 px-5 py-3.5 flex flex-col justify-center gap-2 bg-[#09100E]">
            <div className="flex items-center justify-between text-xs">
              <span className="text-neutral-400">This Spell</span>
              {bowlingTeam && (
                <span className="text-neutral-300 font-medium">vs {bowlingTeam.shortName}</span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {lastSix.length === 0 ? (
                <span className="text-xs text-neutral-500">Waiting for first ball</span>
              ) : (
                lastSix.map((b) => {
                  const chip = formatBallChip(b);
                  const style = b.isWicket
                    ? 'bg-red-600 text-white'
                    : b.batRuns === 6
                      ? 'bg-amber-500 text-neutral-950'
                      : b.batRuns === 4
                        ? 'bg-emerald-500 text-neutral-950'
                        : 'bg-white/10 text-neutral-100';
                  return (
                    <span
                      key={b.id}
                      className={`w-7 h-7 rounded-md flex items-center justify-center text-[11px] font-mono-num font-bold ${style}`}
                    >
                      {chip}
                    </span>
                  );
                })
              )}
            </div>
            {match.currentInnings === 2 && runsNeeded !== null ? (
              <div className="text-xs font-medium text-emerald-400 font-mono-num">
                Need {runsNeeded} off {ballsLeft} · RRR {rrr?.toFixed(2)}
              </div>
            ) : (
              <div className="text-xs text-neutral-400 truncate">
                {match.stage} · {match.venue}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
