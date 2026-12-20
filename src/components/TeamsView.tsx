import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  Check,
  Copy,
  Plus,
  Settings2,
  Smartphone,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  CrestIcon,
  CrestShape,
  EntryFeeConfig,
  PaymentMethod,
  PaymentStatus,
  PlayerRole,
  PointsRow,
  Team,
} from '../types/cricket';
import { validatePaymentCriteria, validateTeamEntryInput } from '../utils/cricketEngine';
import { TeamLogo } from './TeamLogo';

interface TeamsViewProps {
  teams: Team[];
  pointsTable: PointsRow[];
  entryFeeConfig: EntryFeeConfig;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onRegisterTeam: (team: Team) => void;
  onUpdateEntryFeeConfig: (config: EntryFeeConfig) => void;
  onUpdateTeamPaymentStatus: (teamId: string, status: PaymentStatus) => void;
}

const COLOR_PRESETS: Array<{ label: string; primary: string; secondary: string }> = [
  { label: 'Emerald & Gold', primary: '#0D6E4C', secondary: '#E5A93C' },
  { label: 'Crimson & Silver', primary: '#B92B27', secondary: '#F1F5F9' },
  { label: 'Sapphire & Amber', primary: '#0E7490', secondary: '#FCD34D' },
  { label: 'Burnt Orange', primary: '#C2410C', secondary: '#FEF08A' },
  { label: 'Indigo Royal', primary: '#3730A3', secondary: '#FDE047' },
  { label: 'Forest Slate', primary: '#1E3A2F', secondary: '#6EE7B7' },
];

const CREST_ICONS: Array<{ id: CrestIcon; label: string }> = [
  { id: 'crown', label: 'Crown' },
  { id: 'flame', label: 'Flame' },
  { id: 'shield', label: 'Shield' },
  { id: 'zap', label: 'Bolt' },
  { id: 'trophy', label: 'Trophy' },
  { id: 'star', label: 'Star' },
  { id: 'swords', label: 'Blades' },
];

const CREST_SHAPES: Array<{ id: CrestShape; label: string }> = [
  { id: 'shield', label: 'Shield' },
  { id: 'hex', label: 'Hex' },
  { id: 'circle', label: 'Circle' },
  { id: 'diamond', label: 'Diamond' },
];

const PAYMENT_METHOD_META: Record<
  PaymentMethod,
  { label: string; refLabel: string; refPlaceholder: string; icon: typeof Smartphone }
> = {
  upi: {
    label: 'UPI',
    refLabel: 'UPI Transaction / UTR ID *',
    refPlaceholder: 'e.g. UTR998877665544',
    icon: Smartphone,
  },
  bank_transfer: {
    label: 'Bank Transfer',
    refLabel: 'Bank Transfer UTR / Ref No. *',
    refPlaceholder: 'e.g. IMPS504291008812',
    icon: Building2,
  },
  cash: {
    label: 'Cash',
    refLabel: 'Receipt No. / Collector Name *',
    refPlaceholder: 'e.g. RCPT-209 · Ground Desk',
    icon: Banknote,
  },
};

function getPaymentStatusMeta(team: Team): { label: string; className: string; status: PaymentStatus } {
  const status: PaymentStatus =
    team.paymentStatus || (team.entryStatus === 'confirmed' ? 'verified' : 'pending');
  if (status === 'verified') {
    return {
      status,
      label: 'Verified · Paid',
      className: 'text-emerald-700 dark:text-emerald-400',
    };
  }
  if (status === 'pending') {
    return {
      status,
      label: 'Pending Verification',
      className: 'text-amber-700 dark:text-amber-400',
    };
  }
  return {
    status,
    label: 'Unpaid',
    className: 'text-red-600 dark:text-red-400',
  };
}

function formatCurrency(symbol: string, amount: number): string {
  return `${symbol}${amount.toLocaleString('en-IN')}`;
}

export function TeamsView({
  teams,
  pointsTable,
  entryFeeConfig,
  isAdmin,
  onOpenAdmin,
  onRegisterTeam,
  onUpdateEntryFeeConfig,
  onUpdateTeamPaymentStatus,
}: TeamsViewProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [formStep, setFormStep] = useState<1 | 2>(1);
  const [criteriaOpen, setCriteriaOpen] = useState(false);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<'all' | 'confirmed' | 'pending'>('all');
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Step 1: Team & Squad state
  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [village, setVillage] = useState('');
  const [captainName, setCaptainName] = useState('');
  const [primaryColor, setPrimaryColor] = useState(COLOR_PRESETS[0].primary);
  const [secondaryColor, setSecondaryColor] = useState(COLOR_PRESETS[0].secondary);
  const [crestIcon, setCrestIcon] = useState<CrestIcon>('trophy');
  const [crestShape, setCrestShape] = useState<CrestShape>('shield');
  const [squad, setSquad] = useState<Array<{ name: string; role: PlayerRole }>>([
    { name: '', role: 'All-Rounder' },
    { name: '', role: 'Batter' },
    { name: '', role: 'Bowler' },
    { name: '', role: 'Wicket-Keeper' },
  ]);

  // Step 2: Entry fee payment state
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [amountPaid, setAmountPaid] = useState<string>(String(entryFeeConfig.amount));
  const [payerName, setPayerName] = useState('');
  const [paymentRef, setPaymentRef] = useState('');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Organizer criteria modal draft state
  const [draftConfig, setDraftConfig] = useState<EntryFeeConfig>(entryFeeConfig);
  const [criteriaError, setCriteriaError] = useState<string | null>(null);

  const selectedTeam = teams.find((t) => t.id === selectedTeamId) || null;
  const pointsMap = new Map(pointsTable.map((r) => [r.team.id, r]));

  const confirmedCount = teams.filter((t) => getPaymentStatusMeta(t).status === 'verified').length;
  const pendingCount = teams.filter((t) => getPaymentStatusMeta(t).status !== 'verified').length;
  const collectedFees = teams.reduce((sum, t) => {
    const status = getPaymentStatusMeta(t).status;
    if (status !== 'verified') return sum;
    return sum + (t.paymentAmount ?? entryFeeConfig.amount);
  }, 0);

  const filteredTeams = teams.filter((team) => {
    if (filterMode === 'all') return true;
    const status = getPaymentStatusMeta(team).status;
    return filterMode === 'confirmed' ? status === 'verified' : status !== 'verified';
  });

  const handleCopyUpi = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(entryFeeConfig.upiId).catch(() => undefined);
    }
    setCopiedUpi(true);
    window.setTimeout(() => setCopiedUpi(false), 1800);
  };

  const resetForm = () => {
    setFormStep(1);
    setName('');
    setShortName('');
    setVillage('');
    setCaptainName('');
    setSquad([
      { name: '', role: 'All-Rounder' },
      { name: '', role: 'Batter' },
      { name: '', role: 'Bowler' },
      { name: '', role: 'Wicket-Keeper' },
    ]);
    setPaymentMethod('upi');
    setAmountPaid(String(entryFeeConfig.amount));
    setPayerName('');
    setPaymentRef('');
    setAgreedToTerms(false);
    setErrorMsg(null);
  };

  const openEntryModal = () => {
    resetForm();
    setFormOpen(true);
  };

  const handleContinueToPayment = () => {
    const cleanedNames = squad.map((s) => s.name.trim()).filter(Boolean);
    const validationError = validateTeamEntryInput({
      name,
      shortName,
      village,
      captainName,
      playerNames: cleanedNames,
    });
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    setErrorMsg(null);
    if (!payerName.trim()) {
      setPayerName(captainName.trim());
    }
    if (!amountPaid || Number(amountPaid) < entryFeeConfig.amount) {
      setAmountPaid(String(entryFeeConfig.amount));
    }
    setFormStep(2);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formStep === 1) {
      handleContinueToPayment();
      return;
    }

    const parsedAmount = Number(amountPaid);
    const payError = validatePaymentCriteria({
      requiredAmount: entryFeeConfig.amount,
      paymentMethod,
      amountPaid: parsedAmount,
      payerName,
      paymentRef,
      agreedToTerms,
    });
    if (payError) {
      setErrorMsg(payError);
      return;
    }

    const code = shortName.trim().toUpperCase();
    const slug = `${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
    const newTeam: Team = {
      id: `team-${slug}`,
      name: name.trim(),
      shortName: code,
      village: village.trim(),
      captainName: captainName.trim(),
      primaryColor,
      secondaryColor,
      logoType: 'crest',
      crestIcon,
      crestShape,
      entryStatus: 'pending',
      paymentStatus: 'pending',
      paymentMethod,
      paymentAmount: Math.round(parsedAmount),
      paymentRef: paymentRef.trim(),
      payerName: payerName.trim(),
      paidAtMs: Date.now(),
      createdAtMs: Date.now(),
      players: squad
        .filter((s) => s.name.trim().length > 0)
        .map((s, idx) => ({
          id: `${slug}-p${idx + 1}`,
          name: s.name.trim(),
          role: s.role,
          jerseyNumber: idx + 1,
        })),
    };

    onRegisterTeam(newTeam);
    resetForm();
    setFormOpen(false);
  };

  const handleSaveCriteria = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(draftConfig.amount) || draftConfig.amount < 0 || draftConfig.amount > 500000) {
      setCriteriaError('Enter a valid entry fee amount between 0 and 500,000.');
      return;
    }
    if (draftConfig.upiId.trim().length < 3 || !draftConfig.upiId.includes('@')) {
      setCriteriaError('Enter a valid UPI ID (e.g. mcckarutola@upi).');
      return;
    }
    if (draftConfig.accountName.trim().length < 2) {
      setCriteriaError('Enter the organizing committee or account name.');
      return;
    }
    setCriteriaError(null);
    onUpdateEntryFeeConfig({
      ...draftConfig,
      amount: Math.round(draftConfig.amount),
      currencySymbol: draftConfig.currencySymbol.trim() || '₹',
      upiId: draftConfig.upiId.trim(),
      accountName: draftConfig.accountName.trim(),
      cashCounterNote: draftConfig.cashCounterNote.trim(),
      deadlineText: draftConfig.deadlineText.trim(),
      refundPolicy: draftConfig.refundPolicy.trim(),
    });
    setCriteriaOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight text-neutral-900 dark:text-white">
            Teams & Tournament Entry
          </h1>
          <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
            Register your village squad with entry fee verification or review confirmed teams in MCC Karutola 2026.
          </p>
        </div>

        <button
          type="button"
          onClick={openEntryModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          <Plus size={16} />
          Enter Team
        </button>
      </div>

      {/* Entry Fee & Payment Criteria Banner */}
      <section
        aria-label="Entry fee and payment criteria"
        className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-5 sm:p-6 space-y-4"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Entry Fee & Payment Criteria
            </div>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-display text-3xl font-extrabold text-neutral-900 dark:text-white font-mono-num">
                {formatCurrency(entryFeeConfig.currencySymbol, entryFeeConfig.amount)}
              </span>
              <span className="text-sm text-neutral-600 dark:text-neutral-400">
                per team · {entryFeeConfig.deadlineText}
              </span>
            </div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Payable to {entryFeeConfig.accountName}. {entryFeeConfig.refundPolicy}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                setDraftConfig(entryFeeConfig);
                setCriteriaError(null);
                setCriteriaOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-[#192621] transition-colors self-start shrink-0 whitespace-nowrap"
            >
              <Settings2 size={14} />
              Edit Fee Criteria
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800/80 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="space-y-1">
            <div className="text-neutral-500 dark:text-neutral-400 font-medium">UPI Transfer</div>
            <div className="flex items-center gap-2">
              <span className="font-mono-num font-semibold text-neutral-900 dark:text-white">
                {entryFeeConfig.upiId}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 text-[11px] font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#192621]"
                aria-label="Copy UPI ID"
              >
                {copiedUpi ? <Check size={12} className="text-emerald-600 dark:text-emerald-400" /> : <Copy size={12} />}
                {copiedUpi ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-neutral-500 dark:text-neutral-400 font-medium">Bank Transfer</div>
            <div className="text-neutral-700 dark:text-neutral-300">
              IMPS / NEFT accepted — submit the UTR reference number in Step 2.
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-neutral-500 dark:text-neutral-400 font-medium">Ground Cash Desk</div>
            <div className="text-neutral-700 dark:text-neutral-300">
              {entryFeeConfig.cashCounterNote}
            </div>
          </div>
        </div>
      </section>

      {/* Registration Fee Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Entry Fee</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-neutral-900 dark:text-white">
            {formatCurrency(entryFeeConfig.currencySymbol, entryFeeConfig.amount)}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Confirmed Teams</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-700 dark:text-emerald-400">
            {confirmedCount}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Pending Verification</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-amber-600 dark:text-amber-400">
            {pendingCount}
          </div>
        </div>
        <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-4">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Collected Fees</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-neutral-900 dark:text-white">
            {formatCurrency(entryFeeConfig.currencySymbol, collectedFees)}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-6 border-b border-neutral-200 dark:border-neutral-800 text-sm">
        {(
          [
            { id: 'all', label: `All Teams (${teams.length})` },
            { id: 'confirmed', label: `Confirmed (${confirmedCount})` },
            { id: 'pending', label: `Pending Payment (${pendingCount})` },
          ] as const
        ).map((tab) => {
          const active = filterMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              className={`pb-2.5 border-b-2 transition-colors whitespace-nowrap ${
                active
                  ? 'border-[#0D6E4C] dark:border-emerald-400 text-neutral-900 dark:text-white font-semibold'
                  : 'border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-800 dark:hover:text-neutral-200'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Team Cards Grid */}
      {filteredTeams.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] p-10 text-center text-sm text-neutral-500 dark:text-neutral-400">
          No teams match this payment filter yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTeams.map((team) => {
            const row = pointsMap.get(team.id);
            const payMeta = getPaymentStatusMeta(team);
            return (
              <button
                key={team.id}
                type="button"
                onClick={() => setSelectedTeamId(team.id)}
                className="text-left rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111A17] hover:border-emerald-500/60 p-6 transition-colors flex flex-col justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <TeamLogo team={team} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {team.shortName} · {team.village}
                    </div>
                    <h2 className="mt-0.5 font-display text-2xl font-bold text-neutral-900 dark:text-white truncate">
                      {team.name}
                    </h2>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-0.5">
                      Captain: {team.captainName}
                    </p>
                    <p className={`text-xs font-semibold mt-1.5 ${payMeta.className}`}>
                      {payMeta.label}
                      {typeof team.paymentAmount === 'number'
                        ? ` · ${formatCurrency(entryFeeConfig.currencySymbol, team.paymentAmount)}`
                        : ''}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800/80 grid grid-cols-3 gap-3 text-xs">
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400 block">Squad</span>
                    <span className="font-mono-num font-bold text-neutral-900 dark:text-white text-sm">
                      {team.players.length}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400 block">Record</span>
                    <span className="font-mono-num font-bold text-neutral-900 dark:text-white text-sm">
                      {row ? `${row.won}W-${row.lost}L` : '0W-0L'}
                    </span>
                  </div>
                  <div>
                    <span className="text-neutral-500 dark:text-neutral-400 block">Points</span>
                    <span className="font-mono-num font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                      {row?.points ?? 0}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Team Squad & Payment Verification Modal */}
      {selectedTeam && (() => {
        const payMeta = getPaymentStatusMeta(selectedTeam);
        const methodLabel = selectedTeam.paymentMethod
          ? PAYMENT_METHOD_META[selectedTeam.paymentMethod].label
          : 'Not recorded';
        return (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${selectedTeam.name} squad roster`}
          >
            <div className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] overflow-hidden max-h-[88vh] flex flex-col">
              <div className="px-6 py-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <TeamLogo team={selectedTeam} size="md" />
                  <div className="min-w-0">
                    <h3 className="font-display text-2xl font-bold text-neutral-900 dark:text-white truncate">
                      {selectedTeam.name}
                    </h3>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">
                      {selectedTeam.village} · Capt. {selectedTeam.captainName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedTeamId(null)}
                  aria-label="Close squad viewer"
                  className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="overflow-y-auto flex-1">
                {/* Payment Verification Details */}
                <div className="px-6 py-4 bg-neutral-50 dark:bg-[#0D1512] border-b border-neutral-200 dark:border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                      Entry Fee Payment
                    </span>
                    <span className={`text-xs font-semibold ${payMeta.className}`}>
                      {payMeta.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                    <div>
                      <span className="text-neutral-500 dark:text-neutral-400 block">Method</span>
                      <span className="font-medium text-neutral-900 dark:text-white">
                        {methodLabel}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500 dark:text-neutral-400 block">Amount</span>
                      <span className="font-mono-num font-semibold text-neutral-900 dark:text-white">
                        {typeof selectedTeam.paymentAmount === 'number'
                          ? formatCurrency(entryFeeConfig.currencySymbol, selectedTeam.paymentAmount)
                          : formatCurrency(entryFeeConfig.currencySymbol, entryFeeConfig.amount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500 dark:text-neutral-400 block">Payer</span>
                      <span className="font-medium text-neutral-900 dark:text-white">
                        {selectedTeam.payerName || selectedTeam.captainName}
                      </span>
                    </div>
                    <div>
                      <span className="text-neutral-500 dark:text-neutral-400 block">Ref / Receipt</span>
                      <span className="font-mono-num font-medium text-neutral-900 dark:text-white break-all">
                        {selectedTeam.paymentRef || '—'}
                      </span>
                    </div>
                  </div>

                  {isAdmin ? (
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      {payMeta.status !== 'verified' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTeamPaymentStatus(selectedTeam.id, 'verified')}
                          className="px-3 py-1.5 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-xs font-semibold transition-colors"
                        >
                          Approve Payment
                        </button>
                      )}
                      {payMeta.status !== 'pending' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTeamPaymentStatus(selectedTeam.id, 'pending')}
                          className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#192621]"
                        >
                          Mark Pending
                        </button>
                      )}
                      {payMeta.status !== 'unpaid' && (
                        <button
                          type="button"
                          onClick={() => onUpdateTeamPaymentStatus(selectedTeam.id, 'unpaid')}
                          className="px-3 py-1.5 rounded-lg border border-red-300 dark:border-red-900/60 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                        >
                          Mark Unpaid
                        </button>
                      )}
                    </div>
                  ) : (
                    <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-neutral-500 dark:text-neutral-400">
                      <span>Payment verification is managed by the tournament admin.</span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTeamId(null);
                          onOpenAdmin();
                        }}
                        className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap"
                      >
                        Admin Sign-In
                      </button>
                    </div>
                  )}
                </div>

                {/* Squad Players List */}
                <div className="px-6 py-2 divide-y divide-neutral-100 dark:divide-neutral-800/70">
                  {selectedTeam.players.map((p) => (
                    <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-neutral-100 dark:bg-[#192621] flex items-center justify-center text-xs font-mono-num font-bold text-neutral-700 dark:text-neutral-300 shrink-0">
                          #{p.jerseyNumber}
                        </span>
                        <div className="min-w-0">
                          <div className="font-medium text-neutral-900 dark:text-white truncate">
                            {p.name}
                          </div>
                          <div className="text-xs text-neutral-500 dark:text-neutral-400">
                            {p.role}
                          </div>
                        </div>
                      </div>
                      {p.name.toLowerCase() === selectedTeam.captainName.toLowerCase() && (
                        <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                          Captain
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2-Step Team Entry & Payment Criteria Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Register new tournament team"
        >
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] overflow-hidden max-h-[92vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Users size={18} className="text-emerald-600 dark:text-emerald-400" />
                  <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                    Tournament Team Entry
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  aria-label="Close registration form"
                  className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div
                  className={`pb-2 border-b-2 font-semibold ${
                    formStep === 1
                      ? 'border-[#0D6E4C] dark:border-emerald-400 text-neutral-900 dark:text-white'
                      : 'border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  1. Team & Squad
                </div>
                <div
                  className={`pb-2 border-b-2 font-semibold ${
                    formStep === 2
                      ? 'border-[#0D6E4C] dark:border-emerald-400 text-neutral-900 dark:text-white'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-500 dark:text-neutral-400'
                  }`}
                >
                  2. Entry Fee Payment ({formatCurrency(entryFeeConfig.currencySymbol, entryFeeConfig.amount)})
                </div>
              </div>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {errorMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300"
                >
                  {errorMsg}
                </div>
              )}

              {formStep === 1 ? (
                <>
                  {/* Live Logo Preview & Builder */}
                  <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-xl bg-neutral-50 dark:bg-[#0D1512] border border-neutral-200 dark:border-neutral-800">
                    <TeamLogo
                      size="xl"
                      team={{
                        name: name || 'New Team',
                        shortName: shortName || 'NEW',
                        primaryColor,
                        secondaryColor,
                        logoType: 'crest',
                        crestIcon,
                        crestShape,
                      }}
                    />
                    <div className="flex-1 w-full space-y-3">
                      <div>
                        <div className="text-xs font-medium text-neutral-600 dark:text-neutral-400 mb-1.5">
                          Club Colors
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {COLOR_PRESETS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              aria-label={preset.label}
                              onClick={() => {
                                setPrimaryColor(preset.primary);
                                setSecondaryColor(preset.secondary);
                              }}
                              className={`w-7 h-7 rounded-full border-2 transition-transform ${
                                primaryColor === preset.primary
                                  ? 'border-neutral-900 dark:border-white scale-110'
                                  : 'border-transparent'
                              }`}
                              style={{ background: preset.primary }}
                            />
                          ))}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="crest-icon-select" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                            Emblem Icon
                          </label>
                          <select
                            id="crest-icon-select"
                            value={crestIcon}
                            onChange={(e) => setCrestIcon(e.target.value as CrestIcon)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] text-xs text-neutral-900 dark:text-white"
                          >
                            {CREST_ICONS.map((ic) => (
                              <option key={ic.id} value={ic.id}>{ic.label}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label htmlFor="crest-shape-select" className="block text-xs text-neutral-500 dark:text-neutral-400 mb-1">
                            Badge Shape
                          </label>
                          <select
                            id="crest-shape-select"
                            value={crestShape}
                            onChange={(e) => setCrestShape(e.target.value as CrestShape)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] text-xs text-neutral-900 dark:text-white"
                          >
                            {CREST_SHAPES.map((sh) => (
                              <option key={sh.id} value={sh.id}>{sh.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Team Details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="team-name-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Team Name *
                      </label>
                      <input
                        id="team-name-input"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Mandal Tigers"
                        maxLength={48}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="team-code-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Short Code (2-4 letters) *
                      </label>
                      <input
                        id="team-code-input"
                        type="text"
                        value={shortName}
                        onChange={(e) => setShortName(e.target.value.toUpperCase().slice(0, 4))}
                        placeholder="e.g. MNT"
                        maxLength={4}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num uppercase text-neutral-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="team-village-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Village / Ward *
                      </label>
                      <input
                        id="team-village-input"
                        type="text"
                        value={village}
                        onChange={(e) => setVillage(e.target.value)}
                        placeholder="e.g. East Karutola"
                        maxLength={60}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="team-captain-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Captain Name *
                      </label>
                      <input
                        id="team-captain-input"
                        type="text"
                        value={captainName}
                        onChange={(e) => setCaptainName(e.target.value)}
                        placeholder="e.g. Sandeep Patel"
                        maxLength={50}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Squad Roster Inputs */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                        Squad Players ({squad.length}/15)
                      </span>
                      {squad.length < 15 && (
                        <button
                          type="button"
                          onClick={() => setSquad((prev) => [...prev, { name: '', role: 'All-Rounder' }])}
                          className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                        >
                          + Add Player
                        </button>
                      )}
                    </div>

                    <div className="space-y-2">
                      {squad.map((player, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            aria-label={`Player ${idx + 1} name`}
                            value={player.name}
                            onChange={(e) => {
                              const next = [...squad];
                              next[idx] = { ...next[idx], name: e.target.value };
                              setSquad(next);
                            }}
                            placeholder={`Player ${idx + 1} full name`}
                            maxLength={50}
                            className="flex-1 px-3 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                          />
                          <select
                            aria-label={`Player ${idx + 1} role`}
                            value={player.role}
                            onChange={(e) => {
                              const next = [...squad];
                              next[idx] = { ...next[idx], role: e.target.value as PlayerRole };
                              setSquad(next);
                            }}
                            className="w-36 px-2.5 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-xs text-neutral-900 dark:text-white"
                          >
                            <option value="Batter">Batter</option>
                            <option value="Bowler">Bowler</option>
                            <option value="All-Rounder">All-Rounder</option>
                            <option value="Wicket-Keeper">Keeper</option>
                          </select>
                          {squad.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setSquad((prev) => prev.filter((_, i) => i !== idx))}
                              aria-label={`Remove player ${idx + 1}`}
                              className="p-2 text-neutral-400 hover:text-red-500"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-5">
                  {/* Payment Criteria Instruction Summary */}
                  <div className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0D1512] p-4 space-y-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          Registering Team
                        </div>
                        <div className="font-semibold text-neutral-900 dark:text-white">
                          {name} ({shortName.toUpperCase()}) · {village}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          Required Fee
                        </div>
                        <div className="font-mono-num text-xl font-bold text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(entryFeeConfig.currencySymbol, entryFeeConfig.amount)}
                        </div>
                      </div>
                    </div>

                    {paymentMethod === 'upi' && (
                      <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-neutral-600 dark:text-neutral-300">
                          Send to UPI ID:{' '}
                          <span className="font-mono-num font-bold text-neutral-900 dark:text-white">
                            {entryFeeConfig.upiId}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-800 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-[#192621]"
                        >
                          {copiedUpi ? <Check size={12} /> : <Copy size={12} />}
                          {copiedUpi ? 'Copied UPI' : 'Copy UPI ID'}
                        </button>
                      </div>
                    )}
                    {paymentMethod === 'bank_transfer' && (
                      <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300">
                        Transfer to <span className="font-semibold text-neutral-900 dark:text-white">{entryFeeConfig.accountName}</span> via IMPS or NEFT, then enter your UTR/reference number below.
                      </div>
                    )}
                    {paymentMethod === 'cash' && (
                      <div className="pt-2 border-t border-neutral-200/70 dark:border-neutral-800 text-xs text-neutral-600 dark:text-neutral-300">
                        {entryFeeConfig.cashCounterNote}
                      </div>
                    )}
                  </div>

                  {/* Payment Method Selector */}
                  <div>
                    <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-2">
                      Payment Method *
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(['upi', 'bank_transfer', 'cash'] as const).map((method) => {
                        const meta = PAYMENT_METHOD_META[method];
                        const Icon = meta.icon;
                        const active = paymentMethod === method;
                        return (
                          <button
                            key={method}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(method);
                              setErrorMsg(null);
                            }}
                            className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#0D6E4C] dark:border-emerald-400 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300'
                                : 'border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-[#192621]'
                            }`}
                          >
                            <Icon size={14} />
                            {meta.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Payment Details Fields */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="payment-amount-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Amount Paid ({entryFeeConfig.currencySymbol}) *
                      </label>
                      <input
                        id="payment-amount-input"
                        type="number"
                        min={0}
                        value={amountPaid}
                        onChange={(e) => setAmountPaid(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num text-neutral-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="payer-name-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        Payer / Representative Name *
                      </label>
                      <input
                        id="payer-name-input"
                        type="text"
                        value={payerName}
                        onChange={(e) => setPayerName(e.target.value)}
                        placeholder="Who made the payment?"
                        maxLength={60}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label htmlFor="payment-ref-input" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                        {PAYMENT_METHOD_META[paymentMethod].refLabel}
                      </label>
                      <input
                        id="payment-ref-input"
                        type="text"
                        value={paymentRef}
                        onChange={(e) => setPaymentRef(e.target.value)}
                        placeholder={PAYMENT_METHOD_META[paymentMethod].refPlaceholder}
                        maxLength={60}
                        className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num text-neutral-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Criteria Agreement */}
                  <label className="flex items-start gap-2.5 text-xs text-neutral-700 dark:text-neutral-300 cursor-pointer">
                    <input
                      id="payment-terms-checkbox"
                      type="checkbox"
                      checked={agreedToTerms}
                      onChange={(e) => setAgreedToTerms(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded border-neutral-300 dark:border-neutral-600 accent-[#0D6E4C]"
                    />
                    <span>
                      I confirm the entry fee details above are accurate and agree that{' '}
                      <strong>{name || 'our team'}</strong> will be marked confirmed once the tournament organizer verifies payment.
                    </span>
                  </label>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
              {formStep === 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => setFormOpen(false)}
                    className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleContinueToPayment}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold"
                  >
                    Continue to Payment
                    <ArrowRight size={15} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setFormStep(1);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
                  >
                    <ArrowLeft size={15} />
                    Back
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold"
                  >
                    Submit Entry
                  </button>
                </>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Organizer Entry Fee Criteria Edit Modal */}
      {criteriaOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Edit entry fee criteria"
        >
          <form
            onSubmit={handleSaveCriteria}
            className="w-full max-w-lg rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-[#111A17] overflow-hidden max-h-[90vh] flex flex-col"
          >
            <div className="px-6 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-neutral-900 dark:text-white">
                Edit Fee Criteria
              </h2>
              <button
                type="button"
                onClick={() => setCriteriaOpen(false)}
                aria-label="Close fee criteria editor"
                className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4">
              {criteriaError && (
                <div
                  role="alert"
                  className="p-3 rounded-xl border border-red-500/40 bg-red-500/10 text-sm text-red-700 dark:text-red-300"
                >
                  {criteriaError}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label htmlFor="criteria-amount" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Entry Fee Amount *
                  </label>
                  <input
                    id="criteria-amount"
                    type="number"
                    min={0}
                    max={500000}
                    value={draftConfig.amount}
                    onChange={(e) => setDraftConfig({ ...draftConfig, amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num text-neutral-900 dark:text-white"
                  />
                </div>
                <div>
                  <label htmlFor="criteria-currency" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                    Currency
                  </label>
                  <input
                    id="criteria-currency"
                    type="text"
                    maxLength={4}
                    value={draftConfig.currencySymbol}
                    onChange={(e) => setDraftConfig({ ...draftConfig, currencySymbol: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="criteria-upi" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  UPI ID *
                </label>
                <input
                  id="criteria-upi"
                  type="text"
                  value={draftConfig.upiId}
                  onChange={(e) => setDraftConfig({ ...draftConfig, upiId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm font-mono-num text-neutral-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="criteria-account" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Committee / Account Name *
                </label>
                <input
                  id="criteria-account"
                  type="text"
                  value={draftConfig.accountName}
                  onChange={(e) => setDraftConfig({ ...draftConfig, accountName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="criteria-cash" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Cash Counter Note
                </label>
                <input
                  id="criteria-cash"
                  type="text"
                  value={draftConfig.cashCounterNote}
                  onChange={(e) => setDraftConfig({ ...draftConfig, cashCounterNote: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="criteria-deadline" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Deadline Note
                </label>
                <input
                  id="criteria-deadline"
                  type="text"
                  value={draftConfig.deadlineText}
                  onChange={(e) => setDraftConfig({ ...draftConfig, deadlineText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>

              <div>
                <label htmlFor="criteria-refund" className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
                  Refund & Verification Policy
                </label>
                <textarea
                  id="criteria-refund"
                  rows={2}
                  value={draftConfig.refundPolicy}
                  onChange={(e) => setDraftConfig({ ...draftConfig, refundPolicy: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-[#0D1512] text-sm text-neutral-900 dark:text-white"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setCriteriaOpen(false)}
                className="px-4 py-2 rounded-lg border border-neutral-200 dark:border-neutral-700 text-sm font-medium text-neutral-700 dark:text-neutral-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-lg bg-[#0D6E4C] hover:bg-[#0B5A3E] text-white text-sm font-semibold"
              >
                Save Criteria
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
