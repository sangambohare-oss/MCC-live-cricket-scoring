import { useMemo, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Highlight, HighlightCategory, Match, Team } from '../types/cricket';

interface HighlightsViewProps {
  highlights: Highlight[];
  matches: Match[];
  teams: Team[];
  teamMap: Map<string, Team>;
  isAdmin: boolean;
  onAddHighlight: (highlight: Highlight) => void;
}

const CATEGORIES: Array<{ id: 'all' | HighlightCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'six', label: 'Sixes' },
  { id: 'four', label: 'Fours' },
  { id: 'wicket', label: 'Wickets' },
  { id: 'milestone', label: 'Milestones' },
  { id: 'result', label: 'Results' },
];

export function HighlightsView({
  highlights,
  matches,
  teams,
  teamMap,
  isAdmin,
  onAddHighlight,
}: HighlightsViewProps) {
  const [filter, setFilter] = useState<'all' | HighlightCategory>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [matchId, setMatchId] = useState(matches[0]?.id || '');
  const [category, setCategory] = useState<HighlightCategory>('custom');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [overLabel, setOverLabel] = useState('');
  const [teamShortName, setTeamShortName] = useState(teams[0]?.shortName || 'KTK');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filtered = useMemo(
    () =>
      filter === 'all'
        ? highlights
        : highlights.filter((h) => h.category === filter),
    [highlights, filter]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 3) {
      setErrorMsg('Please enter a short headline (at least 3 characters).');
      return;
    }
    if (description.trim().length < 3) {
      setErrorMsg('Please describe the highlight moment.');
      return;
    }

    onAddHighlight({
      id: `hl-custom-${Date.now().toString(36)}`,
      matchId: matchId || matches[0]?.id || 'match-06',
      category,
      title: title.trim(),
      description: description.trim(),
      overLabel: overLabel.trim() || 'Moment',
      playerName: playerName.trim(),
      teamShortName,
      timestampMs: Date.now(),
    });
    setTitle('');
    setDescription('');
    setPlayerName('');
    setOverLabel('');
    setErrorMsg(null);
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            Match Highlights
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Key sixes, boundaries, wickets, half-centuries, and match-defining moments from Karutola Ground.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <Plus size={16} />
            Add Highlight
          </button>
        )}
      </div>

      {/* Category Segmented Bar */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-neutral-200/70 dark:bg-[#141E1A] overflow-x-auto no-scrollbar self-start w-full sm:w-auto">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setFilter(cat.id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              filter === cat.id
                ? 'bg-white dark:bg-[#1F2F29] text-neutral-900 dark:text-white shadow-sm'
                : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Highlights Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.length === 0 ? (
          <div className="col-span-full rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-10 text-center text-sm text-neutral-500">
            No highlights logged in this category yet.
          </div>
        ) : (
          filtered.map((hl) => {
            const match = matches.find((m) => m.id === hl.matchId);
            const a = match ? teamMap.get(match.teamAId)?.shortName : '';
            const b = match ? teamMap.get(match.teamBId)?.shortName : '';
            const accent =
              hl.category === 'wicket'
                ? 'text-red-600 dark:text-red-400'
                : hl.category === 'six'
                  ? 'text-amber-600 dark:text-amber-400'
                  : hl.category === 'four'
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-neutral-600 dark:text-neutral-400';

            return (
              <article
                key={hl.id}
                className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className={`font-semibold capitalize ${accent}`}>
                      {hl.category}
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
                  <h2 className="mt-2 font-display text-2xl font-bold text-neutral-900 dark:text-white leading-tight">
                    {hl.title}
                  </h2>
                  <p className="mt-1.5 text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
                    {hl.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between text-xs text-neutral-500 dark:text-neutral-400">
                  <span>{match ? `M${match.matchNumber}: ${a} vs ${b}` : 'MCC Karutola'}</span>
                  {hl.playerName && <span className="truncate max-w-[140px]">{hl.playerName}</span>}
                </div>
              </article>
            );
          })
        )}
      </div>

      {/* Add Highlight Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add match highlight"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                Post Match Highlight
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close highlight form"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={18} />
              </button>
            </div>

            {errorMsg && (
              <div role="alert" className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="hl-match" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Match
                </label>
                <select
                  id="hl-match"
                  value={matchId}
                  onChange={(e) => setMatchId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-xs text-neutral-900 dark:text-white"
                >
                  {matches.map((m) => (
                    <option key={m.id} value={m.id}>
                      M{m.matchNumber}: {teamMap.get(m.teamAId)?.shortName} vs {teamMap.get(m.teamBId)?.shortName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="hl-cat" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Moment Type
                </label>
                <select
                  id="hl-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as HighlightCategory)}
                  className="w-full px-2.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-xs text-neutral-900 dark:text-white"
                >
                  <option value="six">Six</option>
                  <option value="four">Four</option>
                  <option value="wicket">Wicket</option>
                  <option value="milestone">Milestone</option>
                  <option value="custom">Special Moment</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="hl-title" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Headline *
              </label>
              <input
                id="hl-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. One-Handed Diving Catch at Deep Mid-Wicket"
                maxLength={90}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
              />
            </div>

            <div>
              <label htmlFor="hl-desc" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Description *
              </label>
              <textarea
                id="hl-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe what happened..."
                maxLength={240}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white resize-none"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="hl-player" className="block text-xs text-neutral-500 mb-1">Player</label>
                <input
                  id="hl-player"
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Name"
                  className="w-full px-2.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-xs text-neutral-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="hl-over" className="block text-xs text-neutral-500 mb-1">Over</label>
                <input
                  id="hl-over"
                  type="text"
                  value={overLabel}
                  onChange={(e) => setOverLabel(e.target.value)}
                  placeholder="Ov 4.2"
                  className="w-full px-2.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-xs text-neutral-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="hl-team" className="block text-xs text-neutral-500 mb-1">Team</label>
                <select
                  id="hl-team"
                  value={teamShortName}
                  onChange={(e) => setTeamShortName(e.target.value)}
                  className="w-full px-2 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-xs text-neutral-900 dark:text-white"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.shortName}>{t.shortName}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold"
              >
                Save Highlight
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
