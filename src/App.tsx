import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  BarChart3,
  Flame,
  Home,
  Lock,
  LogIn,
  LogOut,
  Moon,
  Radio,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
} from 'lucide-react';
import { AdminView, TournamentSettings } from './components/AdminView';
import { BroadcastOverlay } from './components/BroadcastOverlay';
import { HighlightsView } from './components/HighlightsView';
import { LiveScorerView } from './components/LiveScorerView';
import { NewMatchModal } from './components/NewMatchModal';
import { OverviewView } from './components/OverviewView';
import { PlayerStatsView } from './components/PlayerStatsView';
import { PointsTableView } from './components/PointsTableView';
import { TeamsView } from './components/TeamsView';
import {
  DEFAULT_ENTRY_FEE_CONFIG,
  SEED_HIGHLIGHTS,
  SEED_MATCHES,
  SEED_TEAMS,
} from './data/seedData';
import { auth, googleProvider } from './firebase';
import {
  AdminSession,
  clearInMemoryAdminToken,
  logoutAdminAccount,
} from './services/adminAuth';
import {
  deleteBallFromCloud,
  deleteHighlightFromCloud,
  deleteMatchFromCloud,
  deleteTeamFromCloud,
  saveBallToCloud,
  saveHighlightToCloud,
  saveMatchToCloud,
  saveTeamToCloud,
  seedTournamentToCloud,
  subscribeToHighlights,
  updateTeamPaymentInCloud,
} from './services/firestoreSync';
import {
  BallEvent,
  DismissalType,
  EntryFeeConfig,
  ExtraType,
  Highlight,
  Match,
  PaymentStatus,
  Team,
} from './types/cricket';
import {
  buildBallCommentary,
  computePlayerStats,
  computePointsTable,
  createHighlightFromBall,
  deriveMatchResult,
  getBattingTeamId,
  getBowlingTeamId,
  shouldSwapStrike,
  summarizeInnings,
} from './utils/cricketEngine';

type NavTab = 'overview' | 'scorer' | 'points' | 'teams' | 'stats' | 'highlights' | 'admin';

const STORAGE_KEY = 'mcc-karutola-state-v1';
const FEE_CONFIG_KEY = 'mcc-karutola-entry-fee-v1';
const SETTINGS_KEY = 'mcc-karutola-settings-v1';
const THEME_KEY = 'mcc-karutola-theme';

const DEFAULT_TOURNAMENT_SETTINGS: TournamentSettings = {
  name: 'Village Premier Trophy',
  season: '2026',
  venue: 'Karutola Ground',
};

function loadSavedTournamentSettings(): TournamentSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_TOURNAMENT_SETTINGS;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.name === 'string') {
      return { ...DEFAULT_TOURNAMENT_SETTINGS, ...parsed };
    }
    return DEFAULT_TOURNAMENT_SETTINGS;
  } catch {
    return DEFAULT_TOURNAMENT_SETTINGS;
  }
}

function loadSavedFeeConfig(): EntryFeeConfig {
  try {
    const raw = localStorage.getItem(FEE_CONFIG_KEY);
    if (!raw) return DEFAULT_ENTRY_FEE_CONFIG;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.amount === 'number' && typeof parsed?.upiId === 'string') {
      return { ...DEFAULT_ENTRY_FEE_CONFIG, ...parsed };
    }
    return DEFAULT_ENTRY_FEE_CONFIG;
  } catch {
    return DEFAULT_ENTRY_FEE_CONFIG;
  }
}

function loadSavedState<T>(field: 'teams' | 'matches' | 'highlights', fallback: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.[field]) && parsed[field].length > 0) {
      return parsed[field] as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light') return false;
      if (saved === 'dark') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });

  const [teams, setTeams] = useState<Team[]>(() => loadSavedState('teams', SEED_TEAMS));
  const [matches, setMatches] = useState<Match[]>(() => loadSavedState('matches', SEED_MATCHES));
  const [highlights, setHighlights] = useState<Highlight[]>(() =>
    loadSavedState('highlights', SEED_HIGHLIGHTS)
  );
  const [entryFeeConfig, setEntryFeeConfig] = useState<EntryFeeConfig>(() => loadSavedFeeConfig());
  const [tournamentSettings, setTournamentSettings] = useState<TournamentSettings>(() =>
    loadSavedTournamentSettings()
  );
  // Server-verified admin session stored strictly in React memory (never localStorage)
  const [adminSession, setAdminSession] = useState<AdminSession | null>(null);
  const [activeMatchId, setActiveMatchId] = useState<string>(() => {
    const initial = loadSavedState<Match[]>('matches', SEED_MATCHES);
    return (
      initial.find((m) => m.status === 'live')?.id ||
      initial.find((m) => m.status === 'upcoming')?.id ||
      initial[0]?.id ||
      ''
    );
  });

  const [broadcastMatchId, setBroadcastMatchId] = useState<string | null>(null);
  const [newMatchOpen, setNewMatchOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const isFirebaseAdmin = Boolean(
    user?.emailVerified && user.email?.toLowerCase() === 'sangambohare@gmail.com'
  );
  const isAdmin = Boolean(adminSession) || isFirebaseAdmin;

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage errors
    }
  }, [darkMode]);

  // Persist tournament state locally for instant zero-latency reloads
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ teams, matches, highlights })
      );
    } catch {
      // ignore quota errors
    }
  }, [teams, matches, highlights]);

  useEffect(() => {
    try {
      localStorage.setItem(FEE_CONFIG_KEY, JSON.stringify(entryFeeConfig));
    } catch {
      // ignore quota errors
    }
  }, [entryFeeConfig]);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to cloud highlights when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const unsub = subscribeToHighlights((cloudItems) => {
      if (!cloudItems.length) return;
      setHighlights((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const merged = [...prev];
        for (const item of cloudItems) {
          if (item.id && !seen.has(item.id) && item.title && item.description) {
            merged.push({
              id: item.id,
              matchId: item.matchId || '',
              category: item.category || 'custom',
              title: item.title,
              description: item.description,
              overLabel: item.overLabel || '',
              playerName: item.playerName || '',
              teamShortName: item.teamShortName || 'MCC',
              timestampMs: item.timestampMs || Date.now(),
            });
          }
        }
        return merged.sort((a, b) => b.timestampMs - a.timestampMs).slice(0, 80);
      });
    });
    return unsub;
  }, [authReady, user]);

  const teamMap = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);
  const pointsTable = useMemo(() => computePointsTable(teams, matches), [teams, matches]);
  const playerStats = useMemo(() => computePlayerStats(teams, matches), [teams, matches]);

  const handleSignIn = async () => {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      if (res.user) {
        await seedTournamentToCloud(teams, matches).catch(() => undefined);
        showToast(`Signed in as ${res.user.displayName || 'Organizer'} · Cloud sync active`);
      }
    } catch {
      showToast('Sign-in was cancelled. Working in local mode.');
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out. Changes saved locally.');
  };

  const handleAdminLogin = (session: AdminSession) => {
    setAdminSession(session);
    showToast(`Admin signed in (${session.username})`);
  };

  const handleAdminLogout = async () => {
    if (adminSession) {
      await logoutAdminAccount();
      setAdminSession(null);
    }
    clearInMemoryAdminToken();
    if (isFirebaseAdmin) {
      await signOut(auth).catch(() => undefined);
    }
    showToast('Signed out of Admin');
  };

  const requireAdminAction = (): boolean => {
    if (!isAdmin) {
      showToast('Admin login required for this action');
      setActiveTab('admin');
      return false;
    }
    return true;
  };

  const handleRegisterTeam = (team: Team) => {
    setTeams((prev) => [...prev, team]);
    if (user?.emailVerified) {
      void saveTeamToCloud(team).catch((err) => {
        console.warn('Cloud save team error:', err);
      });
    }
    if (team.paymentStatus === 'pending') {
      showToast(`${team.name} submitted · awaiting payment verification`);
    } else {
      showToast(`${team.name} entered into MCC Karutola 2026`);
    }
  };

  const handleUpdateTournamentSettings = (settings: TournamentSettings) => {
    if (!requireAdminAction()) return;
    setTournamentSettings(settings);
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
    showToast('Tournament details updated');
  };

  const handleUpdateEntryFeeConfig = (config: EntryFeeConfig) => {
    if (!requireAdminAction()) return;
    setEntryFeeConfig(config);
    showToast(`Entry fee criteria updated (${config.currencySymbol}${config.amount.toLocaleString('en-IN')})`);
  };

  const handleUpdateTeamPaymentStatus = (teamId: string, status: PaymentStatus) => {
    if (!requireAdminAction()) return;
    const nextEntryStatus: Team['entryStatus'] = status === 'verified' ? 'confirmed' : 'pending';
    setTeams((prev) =>
      prev.map((t) =>
        t.id === teamId
          ? { ...t, paymentStatus: status, entryStatus: nextEntryStatus }
          : t
      )
    );
    if (user?.emailVerified) {
      void updateTeamPaymentInCloud(teamId, {
        paymentStatus: status,
        entryStatus: nextEntryStatus,
      }).catch((err) => {
        console.warn('Cloud update payment error:', err);
      });
    }
    const label =
      status === 'verified'
        ? 'Payment verified · team confirmed'
        : status === 'pending'
          ? 'Marked pending verification'
          : 'Marked unpaid';
    showToast(label);
  };

  const handleDeleteTeam = (teamId: string) => {
    if (!requireAdminAction()) return;
    setTeams((prev) => prev.filter((t) => t.id !== teamId));
    if (user?.emailVerified) {
      void deleteTeamFromCloud(teamId);
    }
    showToast('Team removed');
  };

  const handleDeleteMatch = (matchId: string) => {
    if (!requireAdminAction()) return;
    setMatches((prev) => prev.filter((m) => m.id !== matchId));
    if (activeMatchId === matchId) {
      const remaining = matches.filter((m) => m.id !== matchId);
      setActiveMatchId(remaining[0]?.id || '');
    }
    if (user?.emailVerified) {
      void deleteMatchFromCloud(matchId);
    }
    showToast('Match removed');
  };

  const handleDeleteHighlight = (highlightId: string) => {
    if (!requireAdminAction()) return;
    setHighlights((prev) => prev.filter((h) => h.id !== highlightId));
    if (user?.emailVerified) {
      void deleteHighlightFromCloud(highlightId);
    }
    showToast('Highlight removed');
  };

  const handleResetTournamentData = () => {
    if (!requireAdminAction()) return;
    setTeams(SEED_TEAMS);
    setMatches(SEED_MATCHES);
    setHighlights(SEED_HIGHLIGHTS);
    setEntryFeeConfig(DEFAULT_ENTRY_FEE_CONFIG);
    setTournamentSettings(DEFAULT_TOURNAMENT_SETTINGS);
    setActiveMatchId(SEED_MATCHES.find((m) => m.status === 'live')?.id || SEED_MATCHES[0]?.id || '');
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(FEE_CONFIG_KEY);
      localStorage.removeItem(SETTINGS_KEY);
    } catch {
      // ignore storage errors
    }
    showToast('Tournament reset to default data');
  };

  const handleCreateMatch = (params: {
    teamAId: string;
    teamBId: string;
    oversLimit: number;
    stage: string;
    scheduledAt: string;
    venue: string;
  }) => {
    if (!requireAdminAction()) return;
    const teamA = teamMap.get(params.teamAId);
    const teamB = teamMap.get(params.teamBId);
    const nextNum = matches.reduce((max, m) => Math.max(max, m.matchNumber), 0) + 1;
    const newMatch: Match = {
      id: `match-${String(nextNum).padStart(2, '0')}-${Date.now().toString(36)}`,
      matchNumber: nextNum,
      stage: params.stage,
      teamAId: params.teamAId,
      teamBId: params.teamBId,
      oversLimit: params.oversLimit,
      venue: params.venue,
      scheduledAt: params.scheduledAt,
      status: 'upcoming',
      battingFirstTeamId: params.teamAId,
      currentInnings: 1,
      strikerId: teamA?.players[0]?.id,
      nonStrikerId: teamA?.players[1]?.id,
      currentBowlerId: teamB?.players[0]?.id,
      balls: [],
      updatedAtMs: Date.now(),
    };
    setMatches((prev) => [...prev, newMatch]);
    setActiveMatchId(newMatch.id);
    setActiveTab('scorer');
    if (user?.emailVerified) {
      void saveMatchToCloud(newMatch).catch(() => undefined);
    }
    showToast(`Match ${nextNum} scheduled`);
  };

  const handleStartMatch = (
    matchId: string,
    tossWinnerId: string,
    tossDecision: 'bat' | 'bowl'
  ) => {
    if (!requireAdminAction()) return;
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        const otherId = tossWinnerId === m.teamAId ? m.teamBId : m.teamAId;
        const battingFirstTeamId = tossDecision === 'bat' ? tossWinnerId : otherId;
        const bowlingFirstTeamId = battingFirstTeamId === m.teamAId ? m.teamBId : m.teamAId;
        const batTeam = teamMap.get(battingFirstTeamId);
        const bowlTeam = teamMap.get(bowlingFirstTeamId);
        const updated: Match = {
          ...m,
          status: 'live',
          tossWinnerId,
          tossDecision,
          battingFirstTeamId,
          currentInnings: 1,
          strikerId: batTeam?.players[0]?.id,
          nonStrikerId: batTeam?.players[1]?.id,
          currentBowlerId:
            bowlTeam?.players[Math.min(5, Math.max(0, bowlTeam.players.length - 1))]?.id,
          updatedAtMs: Date.now(),
        };
        if (user?.emailVerified) {
          void saveMatchToCloud(updated).catch(() => undefined);
        }
        return updated;
      })
    );
    showToast('Live scoring started');
  };

  const handleRecordBall = (params: {
    matchId: string;
    batRuns: number;
    extraType: ExtraType;
    isWicket: boolean;
    dismissalType?: DismissalType;
    fielderName?: string;
    nextBatterId?: string;
  }) => {
    if (!requireAdminAction()) return;
    let createdBall: BallEvent | null = null;
    let updatedMatchRef: Match | null = null;
    let newHighlight: Highlight | null = null;

    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== params.matchId || m.status !== 'live') return m;
        const batTeamId = getBattingTeamId(m, m.currentInnings);
        const bowlTeamId = getBowlingTeamId(m, m.currentInnings);
        const batTeam = teamMap.get(batTeamId);
        const bowlTeam = teamMap.get(bowlTeamId);
        if (!batTeam || !bowlTeam) return m;

        const innSummary = summarizeInnings(m, m.currentInnings, teamMap);
        const striker =
          batTeam.players.find((p) => p.id === m.strikerId) || batTeam.players[0];
        const nonStriker =
          batTeam.players.find((p) => p.id === m.nonStrikerId) || batTeam.players[1] || batTeam.players[0];
        const bowler =
          bowlTeam.players.find((p) => p.id === m.currentBowlerId) || bowlTeam.players[0];

        const isLegal = params.extraType !== 'wide' && params.extraType !== 'noball';
        const extras =
          params.extraType === 'wide' || params.extraType === 'noball'
            ? 1
            : params.extraType === 'bye' || params.extraType === 'legbye'
              ? Math.max(1, params.batRuns)
              : 0;
        const recordedBatRuns =
          params.extraType === 'bye' || params.extraType === 'legbye' ? 0 : params.batRuns;

        const overNumber = Math.floor(innSummary.legalBalls / 6);
        const ballInOver = isLegal ? (innSummary.legalBalls % 6) + 1 : 0;
        const seq = m.balls.length + 1;
        const commentary = buildBallCommentary({
          strikerName: striker.name,
          bowlerName: bowler.name,
          batRuns: params.batRuns,
          extraType: params.extraType,
          isWicket: params.isWicket,
          dismissalType: params.dismissalType,
          fielderName: params.fielderName,
        });

        const ball: BallEvent = {
          id: `${m.id}-b${seq}-${Date.now().toString(36)}`,
          innings: m.currentInnings,
          seq,
          overNumber,
          ballInOver,
          batRuns: recordedBatRuns,
          extras,
          extraType: params.extraType,
          isLegal,
          isWicket: params.isWicket,
          dismissalType: params.isWicket ? params.dismissalType || 'bowled' : undefined,
          dismissedPlayerId: params.isWicket ? striker.id : undefined,
          dismissedPlayerName: params.isWicket ? striker.name : undefined,
          fielderName: params.fielderName,
          strikerId: striker.id,
          strikerName: striker.name,
          nonStrikerId: nonStriker.id,
          nonStrikerName: nonStriker.name,
          bowlerId: bowler.id,
          bowlerName: bowler.name,
          commentary,
          timestampMs: Date.now(),
        };

        const prevBatterRuns =
          innSummary.battingLines.find((b) => b.playerId === striker.id)?.runs || 0;
        const afterBatterRuns = prevBatterRuns + (params.extraType === 'none' || params.extraType === 'noball' ? recordedBatRuns : 0);

        newHighlight = createHighlightFromBall(
          m,
          ball,
          batTeam.shortName,
          afterBatterRuns,
          prevBatterRuns
        );

        let nextStrikerId = striker.id;
        let nextNonStrikerId = nonStriker.id;
        const legalAfter = innSummary.legalBalls + (isLegal ? 1 : 0);

        if (params.isWicket) {
          const outIds = new Set(
            innSummary.battingLines.filter((b) => b.isOut).map((b) => b.playerId)
          );
          outIds.add(striker.id);
          const candidate =
            batTeam.players.find((p) => p.id === params.nextBatterId && !outIds.has(p.id)) ||
            batTeam.players.find((p) => !outIds.has(p.id) && p.id !== nonStriker.id);
          if (candidate) nextStrikerId = candidate.id;
        }

        if (shouldSwapStrike(ball, legalAfter)) {
          const tmp = nextStrikerId;
          nextStrikerId = nextNonStrikerId;
          nextNonStrikerId = tmp;
        }

        createdBall = ball;
        const updated: Match = {
          ...m,
          strikerId: nextStrikerId,
          nonStrikerId: nextNonStrikerId,
          balls: [...m.balls, ball],
          updatedAtMs: Date.now(),
        };
        updatedMatchRef = updated;
        return updated;
      })
    );

    if (newHighlight) {
      const hl = newHighlight;
      setHighlights((prev) => [hl, ...prev].slice(0, 80));
      if (user?.emailVerified) {
        void saveHighlightToCloud(hl).catch(() => undefined);
      }
    }

    if (createdBall && updatedMatchRef && user?.emailVerified) {
      void saveBallToCloud(updatedMatchRef, createdBall).catch(() => undefined);
    }
  };

  const handleUndoBall = (matchId: string) => {
    if (!requireAdminAction()) return;
    let removedBallId: string | null = null;
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId || m.balls.length === 0) return m;
        const last = m.balls[m.balls.length - 1];
        removedBallId = last.id;
        return {
          ...m,
          balls: m.balls.slice(0, -1),
          strikerId: last.strikerId,
          nonStrikerId: last.nonStrikerId,
          currentBowlerId: last.bowlerId,
          currentInnings: last.innings,
          status: m.status === 'completed' ? 'live' : m.status,
          updatedAtMs: Date.now(),
        };
      })
    );
    if (removedBallId && user?.emailVerified) {
      void deleteBallFromCloud(matchId, removedBallId).catch(() => undefined);
    }
    showToast('Last delivery undone');
  };

  const handleSwapStrike = (matchId: string) => {
    if (!requireAdminAction()) return;
    setMatches((prev) =>
      prev.map((m) =>
        m.id === matchId
          ? { ...m, strikerId: m.nonStrikerId, nonStrikerId: m.strikerId, updatedAtMs: Date.now() }
          : m
      )
    );
  };

  const handleChangeLineup = (
    matchId: string,
    updates: { strikerId?: string; nonStrikerId?: string; currentBowlerId?: string }
  ) => {
    if (!requireAdminAction()) return;
    setMatches((prev) =>
      prev.map((m) => (m.id === matchId ? { ...m, ...updates, updatedAtMs: Date.now() } : m))
    );
  };

  const handleEndInnings = (matchId: string) => {
    if (!requireAdminAction()) return;
    setMatches((prev) =>
      prev.map((m) => {
        if (m.id !== matchId) return m;
        const nextBatId = getBattingTeamId(m, 2);
        const nextBowlId = getBowlingTeamId(m, 2);
        const nextBat = teamMap.get(nextBatId);
        const nextBowl = teamMap.get(nextBowlId);
        return {
          ...m,
          currentInnings: 2,
          strikerId: nextBat?.players[0]?.id,
          nonStrikerId: nextBat?.players[1]?.id,
          currentBowlerId:
            nextBowl?.players[Math.min(5, Math.max(0, nextBowl.players.length - 1))]?.id,
          updatedAtMs: Date.now(),
        };
      })
    );
    showToast('2nd Innings ready — chase begins');
  };

  const handleCompleteMatch = (matchId: string) => {
    if (!requireAdminAction()) return;
    const match = matches.find((m) => m.id === matchId);
    if (!match) return;
    const outcome = deriveMatchResult(match, teamMap);
    const updatedMatch: Match = {
      ...match,
      status: 'completed',
      winnerTeamId: outcome.winnerTeamId,
      resultText: outcome.resultText,
      updatedAtMs: Date.now(),
    };
    setMatches((prev) => prev.map((m) => (m.id === matchId ? updatedMatch : m)));

    const resultHl: Highlight = {
      id: `hl-${matchId}-final-${Date.now().toString(36)}`,
      matchId,
      category: 'result',
      title: `Match ${match.matchNumber} Final Result`,
      description: outcome.resultText,
      overLabel: 'Final',
      playerName: '',
      teamShortName: outcome.winnerTeamId
        ? teamMap.get(outcome.winnerTeamId)?.shortName || 'MCC'
        : 'MCC',
      timestampMs: Date.now(),
    };
    setHighlights((prev) => [resultHl, ...prev]);

    if (user?.emailVerified) {
      void saveMatchToCloud(updatedMatch).catch(() => undefined);
      void saveHighlightToCloud(resultHl).catch(() => undefined);
    }
    showToast(outcome.resultText);
  };

  const handleAddHighlight = (highlight: Highlight) => {
    if (!requireAdminAction()) return;
    setHighlights((prev) => [highlight, ...prev]);
    if (user?.emailVerified) {
      void saveHighlightToCloud(highlight).catch(() => undefined);
    }
    showToast('Highlight posted');
  };

  const broadcastMatch = broadcastMatchId
    ? matches.find((m) => m.id === broadcastMatchId) || null
    : null;

  const navItems: Array<{ id: NavTab; label: string; icon: typeof Home }> = [
    { id: 'overview', label: 'Live', icon: Home },
    { id: 'points', label: 'Standings', icon: Trophy },
    { id: 'teams', label: 'Teams', icon: Users },
    { id: 'stats', label: 'Players', icon: BarChart3 },
    { id: 'highlights', label: 'Highlights', icon: Flame },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F4] text-[#111815] dark:bg-[#0B1210] dark:text-[#EEF2F0] transition-colors">
      {/* Clean 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-neutral-200/80 dark:border-neutral-800/80 bg-[#F6F7F4]/90 dark:bg-[#0B1210]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-4 md:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-2xl font-extrabold tracking-tight text-neutral-900 dark:text-white whitespace-nowrap shrink-0"
          >
            MCC Karutola
          </button>

          {/* Zone 2: 5 Concise Single-Line Nav Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    active
                      ? 'text-neutral-900 dark:text-white border-[#0D6E4C] dark:border-emerald-400 font-semibold'
                      : 'text-neutral-600 dark:text-neutral-400 border-transparent hover:text-neutral-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Compact Theme Toggle */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDarkMode((prev) => !prev)}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] flex items-center justify-center text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#182420] transition-colors"
            >
              {darkMode ? <Sun size={16} /> : <Moon size={16} />}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                activeTab === 'admin' || isAdmin
                  ? 'border-emerald-600/60 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                  : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#182420]'
              }`}
            >
              {isAdmin ? <ShieldCheck size={14} /> : <Lock size={14} />}
              Admin
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('scorer')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Radio size={14} />
                Score Match
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 pt-6 pb-24 md:pb-12">
        {activeTab === 'overview' && (
          <OverviewView
            teams={teams}
            matches={matches}
            pointsTable={pointsTable}
            highlights={highlights}
            teamMap={teamMap}
            isAdmin={isAdmin}
            tournamentSettings={tournamentSettings}
            onNavigate={setActiveTab}
            onScoreMatch={(id) => {
              setActiveMatchId(id);
              setActiveTab('scorer');
            }}
            onOpenBroadcast={(id) => setBroadcastMatchId(id)}
          />
        )}

        {activeTab === 'scorer' && (
          <LiveScorerView
            matches={matches}
            activeMatchId={activeMatchId}
            onSelectMatch={setActiveMatchId}
            teamMap={teamMap}
            isAdmin={isAdmin}
            onOpenAdmin={() => setActiveTab('admin')}
            onRecordBall={handleRecordBall}
            onUndoBall={handleUndoBall}
            onSwapStrike={handleSwapStrike}
            onChangeLineup={handleChangeLineup}
            onStartMatch={handleStartMatch}
            onEndInnings={handleEndInnings}
            onCompleteMatch={handleCompleteMatch}
            onOpenBroadcast={() => setBroadcastMatchId(activeMatchId)}
            onCreateMatch={() => {
              if (requireAdminAction()) setNewMatchOpen(true);
            }}
          />
        )}

        {activeTab === 'points' && (
          <PointsTableView
            pointsTable={pointsTable}
            matches={matches}
            teamMap={teamMap}
            isAdmin={isAdmin}
            onScoreMatch={(id) => {
              setActiveMatchId(id);
              setActiveTab('scorer');
            }}
          />
        )}

        {activeTab === 'teams' && (
          <TeamsView
            teams={teams}
            pointsTable={pointsTable}
            entryFeeConfig={entryFeeConfig}
            isAdmin={isAdmin}
            onOpenAdmin={() => setActiveTab('admin')}
            onRegisterTeam={handleRegisterTeam}
            onUpdateEntryFeeConfig={handleUpdateEntryFeeConfig}
            onUpdateTeamPaymentStatus={handleUpdateTeamPaymentStatus}
          />
        )}

        {activeTab === 'stats' && (
          <PlayerStatsView
            stats={playerStats}
            teams={teams}
            teamMap={teamMap}
          />
        )}

        {activeTab === 'highlights' && (
          <HighlightsView
            highlights={highlights}
            matches={matches}
            teams={teams}
            teamMap={teamMap}
            isAdmin={isAdmin}
            onAddHighlight={handleAddHighlight}
          />
        )}

        {activeTab === 'admin' && (
          <AdminView
            isAdmin={isAdmin}
            adminSession={adminSession}
            googleEmail={user?.email || null}
            onAdminLogin={handleAdminLogin}
            onAdminLogout={() => {
              void handleAdminLogout();
            }}
            onGoogleSignIn={() => {
              void handleSignIn();
            }}
            teams={teams}
            matches={matches}
            highlights={highlights}
            teamMap={teamMap}
            entryFeeConfig={entryFeeConfig}
            tournamentSettings={tournamentSettings}
            onUpdateTournamentSettings={handleUpdateTournamentSettings}
            onUpdateEntryFeeConfig={handleUpdateEntryFeeConfig}
            onUpdateTeamPaymentStatus={handleUpdateTeamPaymentStatus}
            onDeleteTeam={handleDeleteTeam}
            onScoreMatch={(id) => {
              setActiveMatchId(id);
              setActiveTab('scorer');
            }}
            onCreateMatch={() => {
              if (requireAdminAction()) setNewMatchOpen(true);
            }}
            onDeleteMatch={handleDeleteMatch}
            onDeleteHighlight={handleDeleteHighlight}
            onNavigateHighlights={() => setActiveTab('highlights')}
            onResetTournamentData={handleResetTournamentData}
          />
        )}
      </main>

      {/* Clean Quiet Footer with Optional Organizer Cloud Sign-In */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800/80 py-5 pb-20 md:pb-6 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500 dark:text-neutral-400">
          <span>
            MCC Karutola · {tournamentSettings.name} · Season {tournamentSettings.season}
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveTab('admin')}
              className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white transition-colors"
            >
              {isAdmin ? <ShieldCheck size={13} className="text-emerald-500" /> : <Lock size={13} />}
              {isAdmin ? 'Admin Panel' : 'Admin Login'}
            </button>
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 hover:text-neutral-900 dark:hover:text-white transition-colors"
              >
                <LogOut size={13} />
                Sign out ({user.displayName || user.email})
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium hover:underline"
              >
                <LogIn size={13} />
                Cloud Sync Sign-In
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (56px, combined sticky chrome 112px / 844px = 13.3%) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 border-t border-neutral-200 dark:border-neutral-800 bg-[#F6F7F4]/95 dark:bg-[#0B1210]/95 backdrop-blur-md grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex flex-col items-center justify-center h-full gap-1 text-[10px] font-medium transition-colors ${
                active
                  ? 'text-[#0D6E4C] dark:text-emerald-400 font-semibold'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Icon size={18} strokeWidth={active ? 2.4 : 1.8} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Modals & Overlays */}
      {broadcastMatch && (
        <BroadcastOverlay
          match={broadcastMatch}
          teamMap={teamMap}
          onClose={() => setBroadcastMatchId(null)}
        />
      )}

      {newMatchOpen && (
        <NewMatchModal
          teams={teams}
          nextMatchNumber={matches.reduce((max, m) => Math.max(max, m.matchNumber), 0) + 1}
          onClose={() => setNewMatchOpen(false)}
          onCreate={handleCreateMatch}
        />
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 px-4 py-2.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-semibold shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
