import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, TOURNAMENT_ID } from '../firebase';
import { BallEvent, Highlight, Match, PaymentStatus, Team } from '../types/cricket';

export const TOURNAMENT_PATH = `tournaments/${TOURNAMENT_ID}`;

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 120) || 'id';
}

function getValidUid(): string | null {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  return user.uid;
}

export async function ensureTournamentDoc(): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const ref = doc(db, 'tournaments', TOURNAMENT_ID);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        name: 'MCC Karutola Village Premier Trophy',
        season: '2026',
        venue: 'MCC Karutola Village Ground',
        defaultOvers: 6,
        isPublic: true,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, TOURNAMENT_PATH);
  }
}

export async function saveTeamToCloud(team: Team): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const teamId = sanitizeId(team.id);
  const path = `${TOURNAMENT_PATH}/teams/${teamId}`;
  const ref = doc(db, 'tournaments', TOURNAMENT_ID, 'teams', teamId);
  try {
    const payload = {
      tournamentId: TOURNAMENT_ID,
      name: team.name.trim().slice(0, 48),
      shortName: team.shortName.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'TM',
      village: team.village.trim().slice(0, 60),
      captainName: team.captainName.trim().slice(0, 50),
      primaryColor: /^#[0-9a-fA-F]{6}$/.test(team.primaryColor) ? team.primaryColor : '#0D6E4C',
      secondaryColor: /^#[0-9a-fA-F]{6}$/.test(team.secondaryColor) ? team.secondaryColor : '#E5A93C',
      logoType: team.logoType,
      ...(team.logoUrl ? { logoUrl: team.logoUrl.slice(0, 240) } : {}),
      ...(team.crestIcon ? { crestIcon: team.crestIcon } : {}),
      ...(team.crestShape ? { crestShape: team.crestShape } : {}),
      playerNames: team.players.slice(0, 15).map((p) => p.name.trim().slice(0, 50)).filter(Boolean),
      playerCount: Math.min(15, team.players.length),
      entryStatus: team.entryStatus,
      ...(team.paymentStatus ? { paymentStatus: team.paymentStatus } : {}),
      ...(team.paymentMethod ? { paymentMethod: team.paymentMethod } : {}),
      ...(typeof team.paymentAmount === 'number' && Number.isFinite(team.paymentAmount)
        ? { paymentAmount: Math.max(0, Math.min(500000, Math.round(team.paymentAmount))) }
        : {}),
      ...(team.paymentRef ? { paymentRef: team.paymentRef.trim().slice(0, 60) } : {}),
      ...(team.payerName ? { payerName: team.payerName.trim().slice(0, 60) } : {}),
      isPublic: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTeamPaymentInCloud(
  teamId: string,
  updates: { paymentStatus: PaymentStatus; entryStatus: Team['entryStatus'] }
): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const safeId = sanitizeId(teamId);
  const path = `${TOURNAMENT_PATH}/teams/${safeId}`;
  const ref = doc(db, 'tournaments', TOURNAMENT_ID, 'teams', safeId);
  try {
    await updateDoc(ref, {
      paymentStatus: updates.paymentStatus,
      entryStatus: updates.entryStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTeamFromCloud(teamId: string): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const safeId = sanitizeId(teamId);
  try {
    await deleteDoc(doc(db, 'tournaments', TOURNAMENT_ID, 'teams', safeId));
  } catch {
    // Non-blocking cleanup
  }
}

export async function deleteMatchFromCloud(matchId: string): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const safeId = sanitizeId(matchId);
  try {
    await deleteDoc(doc(db, 'tournaments', TOURNAMENT_ID, 'matches', safeId));
  } catch {
    // Non-blocking cleanup
  }
}

export async function deleteHighlightFromCloud(highlightId: string): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const safeId = sanitizeId(highlightId);
  try {
    await deleteDoc(doc(db, 'tournaments', TOURNAMENT_ID, 'highlights', safeId));
  } catch {
    // Non-blocking cleanup
  }
}

export async function saveMatchToCloud(match: Match): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const matchId = sanitizeId(match.id);
  const path = `${TOURNAMENT_PATH}/matches/${matchId}`;
  const ref = doc(db, 'tournaments', TOURNAMENT_ID, 'matches', matchId);
  try {
    const existingSnap = await getDoc(ref);
    if (!existingSnap.exists()) {
      await setDoc(ref, {
        tournamentId: TOURNAMENT_ID,
        matchNumber: Math.max(1, Math.min(200, Math.floor(match.matchNumber))),
        stage: match.stage.slice(0, 40),
        teamAId: sanitizeId(match.teamAId),
        teamBId: sanitizeId(match.teamBId),
        oversLimit: Math.max(1, Math.min(50, Math.floor(match.oversLimit))),
        venue: match.venue.slice(0, 80),
        scheduledAt: match.scheduledAt.slice(0, 40),
        status: match.status,
        ...(match.tossWinnerId ? { tossWinnerId: sanitizeId(match.tossWinnerId) } : {}),
        ...(match.tossDecision ? { tossDecision: match.tossDecision } : {}),
        ...(match.resultText ? { resultText: match.resultText.slice(0, 140) } : {}),
        ...(match.winnerTeamId ? { winnerTeamId: sanitizeId(match.winnerTeamId) } : {}),
        stateVersion: match.balls.length,
        isPublic: true,
        ownerId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        status: match.status,
        ...(match.tossWinnerId ? { tossWinnerId: sanitizeId(match.tossWinnerId) } : {}),
        ...(match.tossDecision ? { tossDecision: match.tossDecision } : {}),
        ...(match.resultText ? { resultText: match.resultText.slice(0, 140) } : {}),
        ...(match.winnerTeamId ? { winnerTeamId: sanitizeId(match.winnerTeamId) } : {}),
        stateVersion: match.balls.length,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveBallToCloud(match: Match, ball: BallEvent): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const matchId = sanitizeId(match.id);
  const ballId = sanitizeId(ball.id);
  const path = `${TOURNAMENT_PATH}/matches/${matchId}/balls/${ballId}`;
  const ref = doc(db, 'tournaments', TOURNAMENT_ID, 'matches', matchId, 'balls', ballId);
  try {
    await ensureTournamentDoc();
    const matchSnap = await getDoc(doc(db, 'tournaments', TOURNAMENT_ID, 'matches', matchId));
    if (!matchSnap.exists()) {
      await saveMatchToCloud(match);
    }
    await setDoc(ref, {
      tournamentId: TOURNAMENT_ID,
      matchId,
      innings: ball.innings,
      seq: ball.seq,
      overNumber: ball.overNumber,
      ballInOver: ball.ballInOver,
      runs: ball.batRuns,
      extras: ball.extras,
      extraType: ball.extraType,
      isWicket: ball.isWicket,
      ...(ball.dismissalType ? { dismissalType: ball.dismissalType.slice(0, 24) } : {}),
      strikerName: ball.strikerName.slice(0, 50),
      bowlerName: ball.bowlerName.slice(0, 50),
      commentary: ball.commentary.slice(0, 180),
      isPublic: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBallFromCloud(matchId: string, ballId: string): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const safeMatch = sanitizeId(matchId);
  const safeBall = sanitizeId(ballId);
  const path = `${TOURNAMENT_PATH}/matches/${safeMatch}/balls/${safeBall}`;
  try {
    await deleteDoc(doc(db, 'tournaments', TOURNAMENT_ID, 'matches', safeMatch, 'balls', safeBall));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveHighlightToCloud(highlight: Highlight): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  const hlId = sanitizeId(highlight.id);
  const path = `${TOURNAMENT_PATH}/highlights/${hlId}`;
  const ref = doc(db, 'tournaments', TOURNAMENT_ID, 'highlights', hlId);
  try {
    await ensureTournamentDoc();
    await setDoc(ref, {
      tournamentId: TOURNAMENT_ID,
      matchId: sanitizeId(highlight.matchId),
      category: highlight.category,
      title: highlight.title.trim().slice(0, 90),
      description: highlight.description.trim().slice(0, 240),
      overLabel: highlight.overLabel.slice(0, 20),
      playerName: highlight.playerName.slice(0, 60),
      teamShortName: highlight.teamShortName.slice(0, 6),
      isPublic: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function seedTournamentToCloud(teams: Team[], matches: Match[]): Promise<void> {
  const uid = getValidUid();
  if (!uid) return;
  await ensureTournamentDoc();
  const batch = writeBatch(db);
  for (const team of teams.slice(0, 6)) {
    const teamId = sanitizeId(team.id);
    batch.set(doc(db, 'tournaments', TOURNAMENT_ID, 'teams', teamId), {
      tournamentId: TOURNAMENT_ID,
      name: team.name.slice(0, 48),
      shortName: team.shortName.slice(0, 4),
      village: team.village.slice(0, 60),
      captainName: team.captainName.slice(0, 50),
      primaryColor: team.primaryColor,
      secondaryColor: team.secondaryColor,
      logoType: team.logoType,
      ...(team.logoUrl ? { logoUrl: team.logoUrl.slice(0, 240) } : {}),
      ...(team.crestIcon ? { crestIcon: team.crestIcon } : {}),
      ...(team.crestShape ? { crestShape: team.crestShape } : {}),
      playerNames: team.players.slice(0, 15).map((p) => p.name.slice(0, 50)),
      playerCount: Math.min(15, team.players.length),
      entryStatus: team.entryStatus,
      ...(team.paymentStatus ? { paymentStatus: team.paymentStatus } : {}),
      ...(team.paymentMethod ? { paymentMethod: team.paymentMethod } : {}),
      ...(typeof team.paymentAmount === 'number' && Number.isFinite(team.paymentAmount)
        ? { paymentAmount: Math.max(0, Math.min(500000, Math.round(team.paymentAmount))) }
        : {}),
      ...(team.paymentRef ? { paymentRef: team.paymentRef.trim().slice(0, 60) } : {}),
      ...(team.payerName ? { payerName: team.payerName.trim().slice(0, 60) } : {}),
      isPublic: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  for (const match of matches.slice(0, 4)) {
    const matchId = sanitizeId(match.id);
    batch.set(doc(db, 'tournaments', TOURNAMENT_ID, 'matches', matchId), {
      tournamentId: TOURNAMENT_ID,
      matchNumber: match.matchNumber,
      stage: match.stage.slice(0, 40),
      teamAId: sanitizeId(match.teamAId),
      teamBId: sanitizeId(match.teamBId),
      oversLimit: match.oversLimit,
      venue: match.venue.slice(0, 80),
      scheduledAt: match.scheduledAt.slice(0, 40),
      status: match.status,
      ...(match.resultText ? { resultText: match.resultText.slice(0, 140) } : {}),
      ...(match.winnerTeamId ? { winnerTeamId: sanitizeId(match.winnerTeamId) } : {}),
      stateVersion: match.balls.length,
      isPublic: true,
      ownerId: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, TOURNAMENT_PATH);
  }
}

export function subscribeToHighlights(
  onUpdate: (items: Partial<Highlight>[]) => void
): () => void {
  const path = `${TOURNAMENT_PATH}/highlights`;
  const q = query(
    collection(db, 'tournaments', TOURNAMENT_ID, 'highlights'),
    where('tournamentId', '==', TOURNAMENT_ID),
    where('isPublic', '==', true),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          matchId: String(data.matchId || ''),
          category: (data.category || 'custom') as Highlight['category'],
          title: String(data.title || ''),
          description: String(data.description || ''),
          overLabel: String(data.overLabel || ''),
          playerName: String(data.playerName || ''),
          teamShortName: String(data.teamShortName || 'MCC'),
          timestampMs: data.createdAt?.toMillis?.() || Date.now(),
        };
      });
      onUpdate(items);
    },
    (error) => {
      console.warn('Highlight live sync skipped:', error.message);
    }
  );
}

export async function fetchCloudTeamCount(): Promise<number> {
  try {
    const q = query(
      collection(db, 'tournaments', TOURNAMENT_ID, 'teams'),
      where('tournamentId', '==', TOURNAMENT_ID),
      where('isPublic', '==', true),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.size;
  } catch {
    return 0;
  }
}
