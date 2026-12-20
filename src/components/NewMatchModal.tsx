import { useState } from 'react';
import { X } from 'lucide-react';
import { Team } from '../types/cricket';

interface NewMatchModalProps {
  teams: Team[];
  nextMatchNumber: number;
  onClose: () => void;
  onCreate: (params: {
    teamAId: string;
    teamBId: string;
    oversLimit: number;
    stage: string;
    scheduledAt: string;
    venue: string;
  }) => void;
}

export function NewMatchModal({
  teams,
  nextMatchNumber,
  onClose,
  onCreate,
}: NewMatchModalProps) {
  const [teamAId, setTeamAId] = useState(teams[0]?.id || '');
  const [teamBId, setTeamBId] = useState(teams[1]?.id || '');
  const [oversLimit, setOversLimit] = useState(6);
  const [stage, setStage] = useState('League Match');
  const [scheduledAt, setScheduledAt] = useState('Today · Next Up');
  const [venue, setVenue] = useState('MCC Karutola Village Ground');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamAId || !teamBId) {
      setErrorMsg('Please select both teams.');
      return;
    }
    if (teamAId === teamBId) {
      setErrorMsg('Please select two different teams.');
      return;
    }
    if (oversLimit < 1 || oversLimit > 20) {
      setErrorMsg('Overs per innings must be between 1 and 20.');
      return;
    }
    onCreate({
      teamAId,
      teamBId,
      oversLimit,
      stage: stage.trim() || 'League Match',
      scheduledAt: scheduledAt.trim() || 'Today',
      venue: venue.trim() || 'MCC Karutola Village Ground',
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Schedule new match"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
            Schedule Match #{nextMatchNumber}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new match modal"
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="new-match-a" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
              Team A
            </label>
            <select
              id="new-match-a"
              value={teamAId}
              onChange={(e) => setTeamAId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-match-b" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
              Team B
            </label>
            <select
              id="new-match-b"
              value={teamBId}
              onChange={(e) => setTeamBId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
            >
              {teams.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="new-match-overs" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
              Overs / Innings
            </label>
            <select
              id="new-match-overs"
              value={oversLimit}
              onChange={(e) => setOversLimit(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
            >
              {[4, 5, 6, 8, 10, 12, 15, 20].map((ov) => (
                <option key={ov} value={ov}>{ov} Overs</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="new-match-stage" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
              Stage
            </label>
            <input
              id="new-match-stage"
              type="text"
              value={stage}
              onChange={(e) => setStage(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="new-match-time" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
            Schedule Label
          </label>
          <input
            id="new-match-time"
            type="text"
            value={scheduledAt}
            onChange={(e) => setScheduledAt(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
          />
        </div>

        <div>
          <label htmlFor="new-match-venue" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
            Ground
          </label>
          <input
            id="new-match-venue"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold"
          >
            Create Match
          </button>
        </div>
      </form>
    </div>
  );
}
