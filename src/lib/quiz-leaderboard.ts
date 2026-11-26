import { Language } from '../types';
import { QuizAttemptRecord, getCategoryLabel } from './quiz-stats-storage';

export type LeaderboardTimeframe = 'all' | 'month' | 'week';
export type LeaderboardScope = 'all' | 'standard' | 'kids';

export interface LeaderboardEntry {
  id: string;
  name: string;
  initials: string;
  city: string;
  specialty: string;
  mode: 'standard' | 'kids';
  points: number;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  quizzesCompleted: number;
  streakDays: number;
  isCurrentUser?: boolean;
  rank: number;
}

export interface LeaderboardUserProfile {
  displayName: string;
  city: string;
}

export const LEADERBOARD_PROFILE_KEY = 'islam_quiz_leaderboard_profile_v1';

interface MockPerformerSeed {
  id: string;
  name: string;
  city: string;
  specialty: string;
  mode: 'standard' | 'kids';
  // All-time base stats (month and week scale deterministically)
  allTime: {
    quizzesCompleted: number;
    correctAnswers: number;
    totalQuestions: number;
    perfectQuizzes: number;
    streakDays: number;
  };
  monthFactor: number;
  weekFactor: number;
}

const MOCK_PERFORMERS: MockPerformerSeed[] = [
  {
    id: 'mock-1',
    name: 'Youssef Benali',
    city: 'Casablanca',
    specialty: 'prophetes',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 26,
      correctAnswers: 148,
      totalQuestions: 156,
      perfectQuizzes: 11,
      streakDays: 19,
    },
    monthFactor: 0.48,
    weekFactor: 0.22,
  },
  {
    id: 'mock-2',
    name: 'Amina Haddad',
    city: 'Paris',
    specialty: 'piliers',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 24,
      correctAnswers: 136,
      totalQuestions: 144,
      perfectQuizzes: 9,
      streakDays: 15,
    },
    monthFactor: 0.54,
    weekFactor: 0.26,
  },
  {
    id: 'mock-3',
    name: 'Tariq Al-Mansoor',
    city: 'London',
    specialty: 'coran',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 21,
      correctAnswers: 118,
      totalQuestions: 126,
      perfectQuizzes: 8,
      streakDays: 12,
    },
    monthFactor: 0.52,
    weekFactor: 0.24,
  },
  {
    id: 'mock-4',
    name: 'Khadija Diallo',
    city: 'Dakar',
    specialty: 'piliers',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 19,
      correctAnswers: 105,
      totalQuestions: 114,
      perfectQuizzes: 6,
      streakDays: 11,
    },
    monthFactor: 0.5,
    weekFactor: 0.2,
  },
  {
    id: 'mock-5',
    name: 'Bilal El-Khoury',
    city: 'Montreal',
    specialty: 'prophetes',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 16,
      correctAnswers: 89,
      totalQuestions: 98,
      perfectQuizzes: 5,
      streakDays: 9,
    },
    monthFactor: 0.56,
    weekFactor: 0.25,
  },
  {
    id: 'mock-6',
    name: 'Maryam Al-Zahrani',
    city: 'Riyadh',
    specialty: 'kids',
    mode: 'kids',
    allTime: {
      quizzesCompleted: 18,
      correctAnswers: 84,
      totalQuestions: 90,
      perfectQuizzes: 9,
      streakDays: 14,
    },
    monthFactor: 0.55,
    weekFactor: 0.28,
  },
  {
    id: 'mock-7',
    name: 'Ibrahim Kaya',
    city: 'Istanbul',
    specialty: 'histoire',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 14,
      correctAnswers: 76,
      totalQuestions: 86,
      perfectQuizzes: 4,
      streakDays: 7,
    },
    monthFactor: 0.5,
    weekFactor: 0.22,
  },
  {
    id: 'mock-8',
    name: 'Nadia Cherif',
    city: 'Brussels',
    specialty: 'piliers',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 12,
      correctAnswers: 64,
      totalQuestions: 74,
      perfectQuizzes: 3,
      streakDays: 6,
    },
    monthFactor: 0.58,
    weekFactor: 0.25,
  },
  {
    id: 'mock-9',
    name: 'Zayd Rahman',
    city: 'Kuala Lumpur',
    specialty: 'kids',
    mode: 'kids',
    allTime: {
      quizzesCompleted: 13,
      correctAnswers: 58,
      totalQuestions: 65,
      perfectQuizzes: 5,
      streakDays: 8,
    },
    monthFactor: 0.6,
    weekFactor: 0.3,
  },
  {
    id: 'mock-10',
    name: 'Salma Mansouri',
    city: 'Tunis',
    specialty: 'prophetes',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 9,
      correctAnswers: 46,
      totalQuestions: 54,
      perfectQuizzes: 2,
      streakDays: 5,
    },
    monthFactor: 0.65,
    weekFactor: 0.33,
  },
  {
    id: 'mock-11',
    name: 'Omar Farooq',
    city: 'Cairo',
    specialty: 'kids',
    mode: 'kids',
    allTime: {
      quizzesCompleted: 7,
      correctAnswers: 31,
      totalQuestions: 35,
      perfectQuizzes: 3,
      streakDays: 4,
    },
    monthFactor: 0.7,
    weekFactor: 0.4,
  },
  {
    id: 'mock-12',
    name: 'Lina Bouzid',
    city: 'Lyon',
    specialty: 'piliers',
    mode: 'standard',
    allTime: {
      quizzesCompleted: 4,
      correctAnswers: 19,
      totalQuestions: 24,
      perfectQuizzes: 1,
      streakDays: 2,
    },
    monthFactor: 0.75,
    weekFactor: 0.5,
  },
];

export function calculateQuizPoints(
  correctAnswers: number,
  quizzesCompleted: number,
  perfectQuizzes: number
): number {
  return correctAnswers * 100 + quizzesCompleted * 25 + perfectQuizzes * 150;
}

export function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function loadLeaderboardProfile(): LeaderboardUserProfile {
  if (typeof window === 'undefined') {
    return { displayName: '', city: '' };
  }
  try {
    const raw = window.localStorage.getItem(LEADERBOARD_PROFILE_KEY);
    if (!raw) return { displayName: '', city: '' };
    const parsed = JSON.parse(raw) as Partial<LeaderboardUserProfile>;
    return {
      displayName: typeof parsed.displayName === 'string' ? parsed.displayName.slice(0, 40) : '',
      city: typeof parsed.city === 'string' ? parsed.city.slice(0, 32) : '',
    };
  } catch {
    return { displayName: '', city: '' };
  }
}

export function saveLeaderboardProfile(profile: LeaderboardUserProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      LEADERBOARD_PROFILE_KEY,
      JSON.stringify({
        displayName: profile.displayName.trim().slice(0, 40),
        city: profile.city.trim().slice(0, 32),
      })
    );
  } catch {
    // Ignore storage errors
  }
}

function getTimeframeCutoffMs(timeframe: LeaderboardTimeframe): number {
  if (timeframe === 'all') return 0;
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  return timeframe === 'week' ? now - 7 * dayMs : now - 30 * dayMs;
}

function computeUserStreakDays(attempts: QuizAttemptRecord[]): number {
  if (attempts.length === 0) return 0;
  const dayKeys = new Set<string>();
  for (const a of attempts) {
    const d = new Date(a.timestamp);
    dayKeys.add(`${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`);
  }
  return dayKeys.size;
}

export interface BuiltLeaderboard {
  entries: LeaderboardEntry[];
  currentUserEntry: LeaderboardEntry;
  nextRankEntry: LeaderboardEntry | null;
  pointsToNextRank: number;
}

export function buildGlobalLeaderboard(
  userAttempts: QuizAttemptRecord[],
  timeframe: LeaderboardTimeframe,
  scope: LeaderboardScope,
  profile: LeaderboardUserProfile,
  lang: Language
): BuiltLeaderboard {
  const cutoff = getTimeframeCutoffMs(timeframe);

  // Filter real user attempts by timeframe and mode scope
  const relevantUserAttempts = userAttempts.filter((attempt) => {
    if (attempt.timestamp < cutoff) return false;
    if (scope !== 'all' && attempt.mode !== scope) return false;
    return true;
  });

  const userCorrect = relevantUserAttempts.reduce((sum, a) => sum + a.correctAnswers, 0);
  const userTotalQ = relevantUserAttempts.reduce((sum, a) => sum + a.totalQuestions, 0);
  const userPerfect = relevantUserAttempts.filter(
    (a) => a.totalQuestions > 0 && a.correctAnswers === a.totalQuestions
  ).length;
  const userQuizzes = relevantUserAttempts.length;
  const userAccuracy = userTotalQ > 0 ? Math.round((userCorrect / userTotalQ) * 100) : 0;
  const userPoints = calculateQuizPoints(userCorrect, userQuizzes, userPerfect);

  // Determine user's most played category
  const catCounts = new Map<string, number>();
  for (const a of relevantUserAttempts) {
    catCounts.set(a.category, (catCounts.get(a.category) ?? 0) + 1);
  }
  let topCat = scope === 'kids' ? 'kids' : 'general';
  let topCatCount = 0;
  for (const [cat, count] of catCounts.entries()) {
    if (count > topCatCount) {
      topCat = cat;
      topCatCount = count;
    }
  }

  const fallbackUserName = lang === 'ar' ? 'أنت' : lang === 'en' ? 'You' : 'Vous';
  const fallbackCity =
    lang === 'ar' ? 'ملفك المحلي' : lang === 'en' ? 'Local Profile' : 'Profil local';

  const resolvedUserName = profile.displayName.trim() || fallbackUserName;
  const resolvedUserCity = profile.city.trim() || fallbackCity;

  const currentUserBase: Omit<LeaderboardEntry, 'rank'> = {
    id: 'current-user',
    name: resolvedUserName,
    initials: getInitials(resolvedUserName),
    city: resolvedUserCity,
    specialty: getCategoryLabel(topCat, lang),
    mode: scope === 'kids' ? 'kids' : 'standard',
    points: userPoints,
    correctAnswers: userCorrect,
    totalQuestions: userTotalQ,
    accuracy: userAccuracy,
    quizzesCompleted: userQuizzes,
    streakDays: computeUserStreakDays(relevantUserAttempts),
    isCurrentUser: true,
  };

  // Build mock community rows scaled to timeframe and filtered by scope
  const mockRows: Omit<LeaderboardEntry, 'rank'>[] = MOCK_PERFORMERS.filter((m) =>
    scope === 'all' ? true : m.mode === scope
  ).map((seed) => {
    const factor =
      timeframe === 'all' ? 1 : timeframe === 'month' ? seed.monthFactor : seed.weekFactor;

    const quizzesCompleted = Math.max(1, Math.round(seed.allTime.quizzesCompleted * factor));
    const totalQuestions = Math.max(5, Math.round(seed.allTime.totalQuestions * factor));
    const correctAnswers = Math.min(
      totalQuestions,
      Math.max(1, Math.round(seed.allTime.correctAnswers * factor))
    );
    const perfectQuizzes = Math.min(
      quizzesCompleted,
      Math.round(seed.allTime.perfectQuizzes * factor)
    );
    const streakDays =
      timeframe === 'week'
        ? Math.min(7, seed.allTime.streakDays)
        : timeframe === 'month'
          ? Math.min(30, seed.allTime.streakDays)
          : seed.allTime.streakDays;
    const accuracy = Math.round((correctAnswers / totalQuestions) * 100);
    const points = calculateQuizPoints(correctAnswers, quizzesCompleted, perfectQuizzes);

    return {
      id: seed.id,
      name: seed.name,
      initials: getInitials(seed.name),
      city: seed.city,
      specialty: getCategoryLabel(seed.specialty, lang),
      mode: seed.mode,
      points,
      correctAnswers,
      totalQuestions,
      accuracy,
      quizzesCompleted,
      streakDays,
      isCurrentUser: false,
    };
  });

  // Combine and sort by points desc, then accuracy desc, then correctAnswers desc
  const combined = [...mockRows, currentUserBase].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    if (b.correctAnswers !== a.correctAnswers) return b.correctAnswers - a.correctAnswers;
    return a.isCurrentUser ? -1 : 1;
  });

  const rankedEntries: LeaderboardEntry[] = combined.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));

  const currentUserIndex = rankedEntries.findIndex((e) => e.isCurrentUser);
  const currentUserEntry = rankedEntries[currentUserIndex];
  const nextRankEntry = currentUserIndex > 0 ? rankedEntries[currentUserIndex - 1] : null;
  const pointsToNextRank = nextRankEntry
    ? Math.max(1, nextRankEntry.points - currentUserEntry.points + 1)
    : 0;

  return {
    entries: rankedEntries,
    currentUserEntry,
    nextRankEntry,
    pointsToNextRank,
  };
}
