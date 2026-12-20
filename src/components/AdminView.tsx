import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Plus,
  Radio,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import {
  AdminSession,
  AdminStatus,
  changeAdminPassword,
  fetchAdminStatus,
  loginAdminAccount,
  setupAdminAccount,
} from '../services/adminAuth';
import { EntryFeeConfig, Highlight, Match, PaymentStatus, Team } from '../types/cricket';
import { summarizeInnings } from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

export interface TournamentSettings {
  name: string;
  season: string;
  venue: string;
}

interface AdminViewProps {
  isAdmin: boolean;
  adminSession: AdminSession | null;
  googleEmail: string | null;
  onAdminLogin: (session: AdminSession) => void;
  onAdminLogout: () => void;
  onGoogleSignIn: () => void;
  teams: Team[];
  matches: Match[];
  highlights: Highlight[];
  teamMap: Map<string, Team>;
  entryFeeConfig: EntryFeeConfig;
  tournamentSettings: TournamentSettings;
  onUpdateTournamentSettings: (settings: TournamentSettings) => void;
  onUpdateEntryFeeConfig: (config: EntryFeeConfig) => void;
  onUpdateTeamPaymentStatus: (teamId: string, status: PaymentStatus) => void;
  onDeleteTeam: (teamId: string) => void;
  onScoreMatch: (matchId: string) => void;
  onCreateMatch: () => void;
  onDeleteMatch: (matchId: string) => void;
  onDeleteHighlight: (highlightId: string) => void;
  onNavigateHighlights: () => void;
  onResetTournamentData: () => void;
}

type AdminSection = 'matches' | 'teams' | 'highlights' | 'settings';

function formatCurrency(symbol: string, amount: number): string {
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

export function AdminView({
  isAdmin,
  adminSession,
  googleEmail,
  onAdminLogin,
  onAdminLogout,
  onGoogleSignIn,
  teams,
  matches,
  highlights,
  teamMap,
  entryFeeConfig,
  tournamentSettings,
  onUpdateTournamentSettings,
  onUpdateEntryFeeConfig,
  onUpdateTeamPaymentStatus,
  onDeleteTeam,
  onScoreMatch,
  onCreateMatch,
  onDeleteMatch,
  onDeleteHighlight,
  onNavigateHighlights,
  onResetTournamentData,
}: AdminViewProps) {
  const [status, setStatus] = useState<AdminStatus | null>(null);
  const [section, setSection] = useState<AdminSection>('matches');

  // Auth form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  // Confirm delete states (inline, never window.confirm)
  const [confirmDeleteMatchId, setConfirmDeleteMatchId] = useState<string | null>(null);
  const [confirmDeleteTeamId, setConfirmDeleteTeamId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  // Fee config editor draft
  const [feeDraft, setFeeDraft] = useState<EntryFeeConfig>(entryFeeConfig);
  const [feeError, setFeeError] = useState<string | null>(null);

  // Tournament settings draft
  const [settingsDraft, setSettingsDraft] = useState<TournamentSettings>(tournamentSettings);

  // Password change state
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMessage, setPwMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFeeDraft(entryFeeConfig);
  }, [entryFeeConfig]);

  useEffect(() => {
    setSettingsDraft(tournamentSettings);
  }, [tournamentSettings]);

  useEffect(() => {
    if (isAdmin) return;
    let active = true;
    void fetchAdminStatus().then((res) => {
      if (active) setStatus(res);
    });
    return () => {
      active = false;
    };
  }, [isAdmin]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    const trimmedUser = username.trim();
    if (!trimmedUser || !password) {
      setAuthError('Enter both username and password.');
      return;
    }

    const isSetup = status && !status.configured;
    if (isSetup) {
      if (trimmedUser.length < 2) {
        setAuthError('Username must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setAuthError('Passwords do not match.');
        return;
      }
    }

    setAuthBusy(true);
    const result = isSetup
      ? await setupAdminAccount(trimmedUser, password)
      : await loginAdminAccount(trimmedUser, password);
    setAuthBusy(false);

    if (result.error || !result.session) {
      setAuthError(result.error || 'Authentication failed.');
      return;
    }

    setUsername('');
    setPassword('');
    setConfirmPassword('');
    onAdminLogin(result.session);
  };

  const handleSaveFee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(feeDraft.amount) || feeDraft.amount < 0 || feeDraft.amount > 500000) {
      setFeeError('Enter a valid fee between 0 and 500,000.');
      return;
    }
    if (!feeDraft.upiId.trim().includes('@')) {
      setFeeError('Enter a valid UPI ID (e.g. mcckarutola@upi).');
      return;
    }
    setFeeError(null);
    onUpdateEntryFeeConfig({
      ...feeDraft,
      amount: Math.round(feeDraft.amount),
      currencySymbol: feeDraft.currencySymbol.trim() || '₹',
      upiId: feeDraft.upiId.trim(),
      accountName: feeDraft.accountName.trim(),
      cashCounterNote: feeDraft.cashCounterNote.trim(),
      deadlineText: feeDraft.deadlineText.trim(),
      refundPolicy: feeDraft.refundPolicy.trim(),
    });
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMessage(null);
    if (newPw.length < 6) {
      setPwMessage({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    const res = await changeAdminPassword(currentPw, newPw);
    if (!res.ok) {
      setPwMessage({ type: 'err', text: res.error || 'Could not update password.' });
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setPwMessage({ type: 'ok', text: 'Admin password updated.' });
  };

  if (!isAdmin) {
    const isSetup = status !== null && !status.configured;
    return (
      <div className="max-w-md mx-auto py-8 sm:py-12">
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 sm:p-8 space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
              {isSetup ? <KeyRound size={22} /> : <Lock size={22} />}
            </div>
            <h1 className="font-display text-3xl font-extrabold text-neutral-900 dark:text-white">
              {isSetup ? 'Set Up Admin Access' : 'Admin Sign-In'}
            </h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed">
              {isSetup
                ? 'Create the tournament admin login to lock scoring, match controls, payment verification, and settings. This setup locks immediately after saving.'
                : 'Only the tournament admin can update live scores, manage matches, verify team entry fees, or edit site settings.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-700 dark:text-red-300"
            >
              {authError}
            </div>
          )}

          {status === null ? (
            <div className="py-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              Checking admin configuration...
            </div>
          ) : (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="admin-username-input"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                >
                  Admin Username
                </label>
                <input
                  id="admin-username-input"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter admin username"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password-input"
                  className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                >
                  Password
                </label>
                <input
                  id="admin-password-input"
                  type="password"
                  autoComplete={isSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetup ? 'Choose a password (min 6 chars)' : 'Enter password'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              {isSetup && (
                <div>
                  <label
                    htmlFor="admin-confirm-input"
                    className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1"
                  >
                    Confirm Password
                  </label>
                  <input
                    id="admin-confirm-input"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full py-2.5 rounded-xl bg-[#0D6E4C] hover:bg-[#0B5A3E] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <LogIn size={16} />
                {authBusy ? 'Verifying...' : isSetup ? 'Create Admin Account' : 'Sign In to Admin'}
              </button>
            </form>
          )}

          <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800 space-y-3 text-center">
            <button
              type="button"
              onClick={onGoogleSignIn}
              className="w-full py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-[#182420] text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
            >
              Sign in with Google (Organizer Account)
            </button>
            {isSetup && (
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                For production hosting, you can also configure <span className="font-mono-num">ADMIN_USERNAME</span> and <span className="font-mono-num">ADMIN_PASSWORD</span> in Settings → Secrets.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  const liveCount = matches.filter((m) => m.status === 'live').length;
  const pendingTeamsCount = teams.filter(
    (t) => (t.paymentStatus || (t.entryStatus === 'confirmed' ? 'verified' : 'pending')) !== 'verified'
  ).length;
  const collectedFees = teams.reduce((sum, t) => {
    const payStatus = t.paymentStatus || (t.entryStatus === 'confirmed' ? 'verified' : 'pending');
    return payStatus === 'verified' ? sum + (t.paymentAmount ?? entryFeeConfig.amount) : sum;
  }, 0);
  const liveMatch = matches.find((m) => m.status === 'live') || matches[0];
  const signedInIdentity = adminSession?.username || googleEmail || 'Admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
            <ShieldCheck size={14} />
            <span>Admin Unlocked · {signedInIdentity}</span>
          </div>
          <h1 className="mt-1 font-display text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            Admin Control Panel
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Manage live scores, matches, team entries, fee verification, highlights, and tournament settings.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {liveMatch && (
            <button
              type="button"
              onClick={() => onScoreMatch(liveMatch.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <Radio size={14} />
              Open Live Scorer
            </button>
          )}
          <button
            type="button"
            onClick={onAdminLogout}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] hover:bg-neutral-50 dark:hover:bg-[#182420] text-xs font-semibold text-neutral-700 dark:text-neutral-300 transition-colors whitespace-nowrap"
          >
            <LogOut size={14} />
            Sign Out
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Live Matches</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-red-600 dark:text-red-400">
            {liveCount}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Pending Payments</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-amber-600 dark:text-amber-400">
            {pendingTeamsCount}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Collected Fees</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {formatCurrency(entryFeeConfig.currencySymbol, collectedFees)}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Highlights Logged</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-neutral-900 dark:text-white">
            {highlights.length}
          </div>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex items-center gap-6 border-b border-neutral-200 dark:border-neutral-800 overflow-x-auto no-scrollbar text-sm">
        {(
          [
            { id: 'matches', label: `Matches & Scoring (${matches.length})`, icon: Trophy },
            { id: 'teams', label: `Teams & Payments (${teams.length})`, icon: Users },
            { id: 'highlights', label: `Highlights (${highlights.length})`, icon: Flame },
            { id: 'settings', label: 'Settings & Security', icon: KeyRound },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = section === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSection(tab.id)}
              className={`inline-flex items-center gap-1.5 pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[#0D6E4C] dark:border-emerald-400 text-neutral-900 dark:text-white font-semibold'
                  : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white'
              }`}
            >
              <Icon size={15} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Matches & Scoring Manager */}
      {section === 'matches' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Schedule new fixtures, launch the unlocked ball-by-ball scorer, or remove matches.
            </p>
            <button
              type="button"
              onClick={onCreateMatch}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              New Match
            </button>
          </div>

          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {matches.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">No matches scheduled.</div>
            ) : (
              matches.map((m) => {
                const a = teamMap.get(m.teamAId);
                const b = teamMap.get(m.teamBId);
                const inn1 = summarizeInnings(m, 1, teamMap);
                const inn2 = summarizeInnings(m, 2, teamMap);
                const confirming = confirmDeleteMatchId === m.id;
                return (
                  <div
                    key={m.id}
                    className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                        <span className="font-mono-num font-semibold text-neutral-800 dark:text-neutral-200">
                          Match {m.matchNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{m.stage}</span>
                        <span aria-hidden="true">·</span>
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
                      <div className="flex flex-wrap items-center gap-2.5 text-sm font-semibold text-neutral-900 dark:text-white">
                        {a && <TeamLogo team={a} size="xs" />}
                        <span>{a?.shortName || 'T1'}</span>
                        <span className="font-mono-num text-xs text-neutral-500">
                          {m.status === 'upcoming' ? 'vs' : `${inn1.runs}/${inn1.wickets} vs ${inn2.runs}/${inn2.wickets}`}
                        </span>
                        {b && <TeamLogo team={b} size="xs" />}
                        <span>{b?.shortName || 'T2'}</span>
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {m.resultText || `${m.scheduledAt} · ${m.oversLimit} overs`}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onScoreMatch(m.id)}
                        className="px-3.5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold whitespace-nowrap"
                      >
                        {m.status === 'live' ? 'Score Live' : m.status === 'upcoming' ? 'Start / Toss' : 'View / Edit'}
                      </button>

                      {confirming ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteMatch(m.id);
                              setConfirmDeleteMatchId(null);
                            }}
                            className="px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMatchId(null)}
                            className="px-2.5 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          aria-label={`Delete Match ${m.matchNumber}`}
                          onClick={() => setConfirmDeleteMatchId(m.id)}
                          className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-red-600 hover:border-red-400/50 transition-colors"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Teams & Payment Verification Manager */}
      {section === 'teams' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {teams.map((team) => {
              const payStatus: PaymentStatus =
                team.paymentStatus || (team.entryStatus === 'confirmed' ? 'verified' : 'pending');
              const confirming = confirmDeleteTeamId === team.id;
              return (
                <div
                  key={team.id}
                  className="p-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <TeamLogo team={team} size="md" />
                    <div className="min-w-0">
                      <div className="font-semibold text-neutral-900 dark:text-white truncate">
                        {team.name} ({team.shortName})
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {team.village} · Capt. {team.captainName} · {team.players.length} players
                      </div>
                      <div className="mt-1 text-xs font-mono-num text-neutral-600 dark:text-neutral-300">
                        <span
                          className={
                            payStatus === 'verified'
                              ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                              : payStatus === 'pending'
                                ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                : 'text-red-600 dark:text-red-400 font-semibold'
                          }
                        >
                          {payStatus === 'verified'
                            ? 'Verified'
                            : payStatus === 'pending'
                              ? 'Pending'
                              : 'Unpaid'}
                        </span>
                        {' · '}
                        {formatCurrency(
                          entryFeeConfig.currencySymbol,
                          team.paymentAmount ?? entryFeeConfig.amount
                        )}
                        {team.paymentRef ? ` · ${team.paymentRef}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {payStatus !== 'verified' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTeamPaymentStatus(team.id, 'verified')}
                        className="px-3 py-1.5 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold"
                      >
                        Approve
                      </button>
                    )}
                    {payStatus !== 'pending' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTeamPaymentStatus(team.id, 'pending')}
                        className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300"
                      >
                        Pending
                      </button>
                    )}
                    {payStatus !== 'unpaid' && (
                      <button
                        type="button"
                        onClick={() => onUpdateTeamPaymentStatus(team.id, 'unpaid')}
                        className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400"
                      >
                        Unpaid
                      </button>
                    )}
                    {confirming ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteTeam(team.id);
                            setConfirmDeleteTeamId(null);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                        >
                          Remove
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTeamId(null)}
                          className="px-2.5 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${team.name}`}
                        onClick={() => setConfirmDeleteTeamId(team.id)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Entry Fee Criteria Editor */}
          <form
            onSubmit={handleSaveFee}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
              Entry Fee & Payment Criteria
            </h2>
            {feeError && (
              <div role="alert" className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-700 dark:text-red-300">
                {feeError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="adm-fee-amt" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Fee Amount
                </label>
                <input
                  id="adm-fee-amt"
                  type="number"
                  min={0}
                  value={feeDraft.amount}
                  onChange={(e) => setFeeDraft({ ...feeDraft, amount: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num text-neutral-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="adm-fee-upi" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  UPI ID
                </label>
                <input
                  id="adm-fee-upi"
                  type="text"
                  value={feeDraft.upiId}
                  onChange={(e) => setFeeDraft({ ...feeDraft, upiId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num text-neutral-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="adm-fee-acc" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Account / Committee Name
                </label>
                <input
                  id="adm-fee-acc"
                  type="text"
                  value={feeDraft.accountName}
                  onChange={(e) => setFeeDraft({ ...feeDraft, accountName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="adm-fee-cash" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Ground Cash Desk Note
                </label>
                <input
                  id="adm-fee-cash"
                  type="text"
                  value={feeDraft.cashCounterNote}
                  onChange={(e) => setFeeDraft({ ...feeDraft, cashCounterNote: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="adm-fee-deadline" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Registration Deadline
                </label>
                <input
                  id="adm-fee-deadline"
                  type="text"
                  value={feeDraft.deadlineText}
                  onChange={(e) => setFeeDraft({ ...feeDraft, deadlineText: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold"
              >
                Save Fee Criteria
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Highlights Manager */}
      {section === 'highlights' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Remove outdated highlights or post a new moment from the Highlights feed.
            </p>
            <button
              type="button"
              onClick={onNavigateHighlights}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            >
              <Plus size={14} />
              Post Highlight
            </button>
          </div>
          <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] divide-y divide-neutral-100 dark:divide-neutral-800/80">
            {highlights.length === 0 ? (
              <div className="p-8 text-center text-sm text-neutral-500">No highlights recorded.</div>
            ) : (
              highlights.slice(0, 25).map((hl) => (
                <div key={hl.id} className="p-4 sm:px-6 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 capitalize">
                      {hl.category} · {hl.teamShortName} · {hl.overLabel}
                    </div>
                    <div className="font-semibold text-sm text-neutral-900 dark:text-white truncate">
                      {hl.title}
                    </div>
                    <div className="text-xs text-neutral-600 dark:text-neutral-400 truncate">
                      {hl.description}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete highlight ${hl.title}`}
                    onClick={() => onDeleteHighlight(hl.id)}
                    className="p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-red-600 shrink-0"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Tournament Settings & Security */}
      {section === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onUpdateTournamentSettings({
                name: settingsDraft.name.trim() || tournamentSettings.name,
                season: settingsDraft.season.trim() || tournamentSettings.season,
                venue: settingsDraft.venue.trim() || tournamentSettings.venue,
              });
            }}
            className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 space-y-4"
          >
            <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
              Tournament Details
            </h2>
            <div>
              <label htmlFor="adm-t-name" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                Tournament Name
              </label>
              <input
                id="adm-t-name"
                type="text"
                value={settingsDraft.name}
                onChange={(e) => setSettingsDraft({ ...settingsDraft, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="adm-t-season" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Season
                </label>
                <input
                  id="adm-t-season"
                  type="text"
                  value={settingsDraft.season}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, season: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="adm-t-venue" className="block text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1">
                  Ground / Venue
                </label>
                <input
                  id="adm-t-venue"
                  type="text"
                  value={settingsDraft.venue}
                  onChange={(e) => setSettingsDraft({ ...settingsDraft, venue: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold"
            >
              Save Details
            </button>
          </form>

          <div className="space-y-6">
            <form
              onSubmit={handlePasswordChange}
              className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-6 space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                Admin Security
              </h2>
              {adminSession?.source === 'env' ? (
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Admin credentials are protected by environment secrets. To rotate them, update <span className="font-mono-num">ADMIN_USERNAME</span> and <span className="font-mono-num">ADMIN_PASSWORD</span> in Settings → Secrets.
                </p>
              ) : adminSession?.source === 'claimed' ? (
                <>
                  {pwMessage && (
                    <div
                      className={`p-2.5 rounded-lg text-xs flex items-center gap-1.5 ${
                        pwMessage.type === 'ok'
                          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                          : 'bg-red-500/10 text-red-700 dark:text-red-300'
                      }`}
                    >
                      {pwMessage.type === 'ok' && <CheckCircle2 size={14} />}
                      {pwMessage.text}
                    </div>
                  )}
                  <input
                    type="password"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                  />
                  <input
                    type="password"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New password (min 6 chars)"
                    className="w-full px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-[#192621] text-xs font-semibold text-neutral-800 dark:text-neutral-200"
                  >
                    Update Password
                  </button>
                </>
              ) : (
                <p className="text-xs text-neutral-600 dark:text-neutral-400">
                  Signed in via verified Google Organizer account ({googleEmail}).
                </p>
              )}
            </form>

            <div className="rounded-2xl border border-red-200 dark:border-red-900/50 bg-white dark:bg-[#111A17] p-6 space-y-3">
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-white flex items-center gap-1.5">
                <RotateCcw size={15} className="text-red-500" />
                Reset Tournament Data
              </h3>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Restore the initial 6 seeded teams, matches, highlights, and default fee criteria.
              </p>
              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetTournamentData();
                      setConfirmReset(false);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                  >
                    Confirm Full Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs text-neutral-700 dark:text-neutral-300"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="px-4 py-2 rounded-lg border border-red-300 dark:border-red-900/70 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  Reset to Default Data
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
