import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  Timestamp,
  Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { Language, Quiz } from '../types';

export type ChallengeStatus = 'waiting' | 'active' | 'finished';

export interface QuizChallengeRoom {
  challengeId: string;
  quizId: string;
  quizTitleFr: string;
  quizTitleEn: string;
  quizTitleAr: string;
  totalQuestions: number;
  hostUid: string;
  hostName: string;
  status: ChallengeStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface QuizChallengeParticipant {
  participantId: string;
  challengeId: string;
  displayName: string;
  score: number;
  answeredCount: number;
  totalQuestions: number;
  completed: boolean;
  isHost: boolean;
  joinedAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CHALLENGE_CODE_REGEX = /^[A-Z0-9-]{6,32}$/;

export function normalizeChallengeCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 32);
}

export function isValidChallengeCodeClient(code: string): boolean {
  return CHALLENGE_CODE_REGEX.test(code);
}

export function generateChallengeCode(): string {
  let suffix = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i += 1) {
      suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
  } else {
    for (let i = 0; i < 6; i += 1) {
      suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    }
  }
  return `DF-${suffix}`;
}

export function sanitizeDisplayName(name: string, fallback = 'Joueur'): string {
  const clean = name.trim().replace(/\s+/g, ' ').slice(0, 40);
  return clean.length >= 1 ? clean : fallback;
}

export function getChallengeQuizTitle(room: QuizChallengeRoom, lang: Language): string {
  if (lang === 'ar') return room.quizTitleAr || room.quizTitleFr;
  if (lang === 'en') return room.quizTitleEn || room.quizTitleFr;
  return room.quizTitleFr;
}

export function buildChallengeShareUrl(challengeId: string): string {
  if (typeof window === 'undefined') return `#quiz?challenge=${challengeId}`;
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#quiz?challenge=${encodeURIComponent(challengeId)}`;
}

export function subscribeToChallengeAuth(callback: (user: User | null) => void): Unsubscribe {
  return onAuthStateChanged(auth, callback);
}

export async function signInForChallenge(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signOutFromChallenge(): Promise<void> {
  await signOut(auth);
}

export async function createFriendlyChallenge(
  quiz: Quiz,
  user: User,
  nickname: string
): Promise<string> {
  const totalQuestions = Math.max(1, Math.min(50, quiz.questions.length));
  const challengeId = generateChallengeCode();
  const hostName = sanitizeDisplayName(nickname || user.displayName || 'Hôte', 'Hôte');

  const challengePath = `quiz_challenges/${challengeId}`;
  const participantPath = `quiz_challenges/${challengeId}/participants/${user.uid}`;

  const challengePayload = {
    challengeId,
    quizId: quiz.id.slice(0, 64),
    quizTitleFr: (quiz.title.fr || quiz.id).slice(0, 140),
    quizTitleEn: (quiz.title.en || quiz.title.fr || quiz.id).slice(0, 140),
    quizTitleAr: (quiz.title.ar || quiz.title.fr || quiz.id).slice(0, 140),
    totalQuestions,
    hostUid: user.uid,
    hostName,
    status: 'waiting' as ChallengeStatus,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'quiz_challenges', challengeId), challengePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, challengePath);
  }

  const hostParticipantPayload = {
    participantId: user.uid,
    challengeId,
    displayName: hostName,
    score: 0,
    answeredCount: 0,
    totalQuestions,
    completed: false,
    isHost: true,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(
      doc(db, 'quiz_challenges', challengeId, 'participants', user.uid),
      hostParticipantPayload
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, participantPath);
  }

  return challengeId;
}

export async function fetchChallengeRoom(
  rawCode: string
): Promise<QuizChallengeRoom | null> {
  const challengeId = normalizeChallengeCode(rawCode);
  if (!isValidChallengeCodeClient(challengeId)) {
    return null;
  }

  const path = `quiz_challenges/${challengeId}`;
  try {
    const snap = await getDoc(doc(db, 'quiz_challenges', challengeId));
    if (!snap.exists()) return null;
    return snap.data() as QuizChallengeRoom;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function joinFriendlyChallenge(
  rawCode: string,
  user: User,
  nickname: string
): Promise<{ room: QuizChallengeRoom; alreadyJoined: boolean }> {
  const challengeId = normalizeChallengeCode(rawCode);
  if (!isValidChallengeCodeClient(challengeId)) {
    throw new Error('INVALID_CODE');
  }

  const room = await fetchChallengeRoom(challengeId);
  if (!room) {
    throw new Error('ROOM_NOT_FOUND');
  }

  const participantRef = doc(db, 'quiz_challenges', challengeId, 'participants', user.uid);
  const participantPath = `quiz_challenges/${challengeId}/participants/${user.uid}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(participantRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, participantPath);
  }

  if (existingSnap.exists()) {
    return { room, alreadyJoined: true };
  }

  if (room.status === 'finished') {
    throw new Error('ROOM_FINISHED');
  }

  const displayName = sanitizeDisplayName(nickname || user.displayName || 'Participant', 'Participant');
  const participantPayload = {
    participantId: user.uid,
    challengeId,
    displayName,
    score: 0,
    answeredCount: 0,
    totalQuestions: room.totalQuestions,
    completed: false,
    isHost: room.hostUid === user.uid,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(participantRef, participantPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, participantPath);
  }

  return { room, alreadyJoined: false };
}

export async function updateChallengeStatus(
  challengeId: string,
  nextStatus: 'active' | 'finished'
): Promise<void> {
  const path = `quiz_challenges/${challengeId}`;
  try {
    await updateDoc(doc(db, 'quiz_challenges', challengeId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteFriendlyChallenge(challengeId: string): Promise<void> {
  const path = `quiz_challenges/${challengeId}`;
  try {
    await deleteDoc(doc(db, 'quiz_challenges', challengeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncParticipantProgress(
  challengeId: string,
  participantId: string,
  progress: {
    score: number;
    answeredCount: number;
    completed: boolean;
    displayName?: string;
  }
): Promise<void> {
  const path = `quiz_challenges/${challengeId}/participants/${participantId}`;
  const payload: Record<string, unknown> = {
    score: Math.max(0, Math.round(progress.score)),
    answeredCount: Math.max(0, Math.round(progress.answeredCount)),
    completed: Boolean(progress.completed),
    updatedAt: serverTimestamp(),
  };
  if (progress.displayName) {
    payload.displayName = sanitizeDisplayName(progress.displayName);
  }

  try {
    await updateDoc(
      doc(db, 'quiz_challenges', challengeId, 'participants', participantId),
      payload
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeToChallengeRoom(
  challengeId: string,
  onData: (room: QuizChallengeRoom | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `quiz_challenges/${challengeId}`;
  return onSnapshot(
    doc(db, 'quiz_challenges', challengeId),
    (snap) => {
      onData(snap.exists() ? (snap.data() as QuizChallengeRoom) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToChallengeParticipants(
  challengeId: string,
  onData: (participants: QuizChallengeParticipant[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `quiz_challenges/${challengeId}/participants`;
  const q = query(
    collection(db, 'quiz_challenges', challengeId, 'participants'),
    where('challengeId', '==', challengeId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: QuizChallengeParticipant[] = snapshot.docs.map(
        (d) => d.data() as QuizChallengeParticipant
      );
      list.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (a.completed !== b.completed) return a.completed ? -1 : 1;
        if (b.answeredCount !== a.answeredCount) return b.answeredCount - a.answeredCount;
        const aTime = a.updatedAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
        const bTime = b.updatedAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeToMyHostedChallenges(
  hostUid: string,
  onData: (rooms: QuizChallengeRoom[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'quiz_challenges';
  const q = query(collection(db, 'quiz_challenges'), where('hostUid', '==', hostUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const rooms = snapshot.docs.map((d) => d.data() as QuizChallengeRoom);
      rooms.sort((a, b) => {
        const aMs = a.createdAt?.toMillis?.() ?? 0;
        const bMs = b.createdAt?.toMillis?.() ?? 0;
        return bMs - aMs;
      });
      onData(rooms.slice(0, 8));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
