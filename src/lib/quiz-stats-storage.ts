import { Language } from '../types';
import { kidsLearningModules } from '../data/kids-quiz-modules';

export type QuizAttemptMode = 'standard' | 'kids';

export interface QuizAttemptRecord {
  id: string;
  quizId: string;
  quizTitle: Record<Language, string>;
  category: string;
  mode: QuizAttemptMode;
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
  timestamp: number;
  difficulty?: string;
}

export interface NewQuizAttemptInput {
  quizId: string;
  quizTitle: Record<Language, string>;
  category: string;
  mode: QuizAttemptMode;
  correctAnswers: number;
  totalQuestions: number;
  difficulty?: string;
  timestamp?: number;
}

export interface QuizTrendPoint {
  id: string;
  index: number;
  attemptLabel: string;
  shortDate: string;
  fullDate: string;
  quizName: string;
  category: string;
  categoryLabel: string;
  mode: QuizAttemptMode;
  correctAnswers: number;
  incorrectAnswers: number;
  totalQuestions: number;
  accuracy: number;
  movingAverage: number;
  deltaFromPrev: number | null;
  timestamp: number;
}

export interface QuizCategorySummary {
  category: string;
  label: string;
  attempts: number;
  correctAnswers: number;
  incorrectAnswers: number;
  totalQuestions: number;
  accuracy: number;
}

export interface ComputedQuizStats {
  totalAttempts: number;
  totalCorrect: number;
  totalIncorrect: number;
  totalQuestions: number;
  averageAccuracy: number;
  bestAccuracy: number;
  bestCorrectCount: number;
  improvementDelta: number | null;
  recentWindowAvg: number | null;
  earlierWindowAvg: number | null;
  trendSeries: QuizTrendPoint[];
  categoryBreakdown: QuizCategorySummary[];
}

export const QUIZ_STATS_STORAGE_KEY = 'islam_quiz_statistics_v1';
export const QUIZ_STATS_UPDATED_EVENT = 'islam-quiz-stats-updated';
const KIDS_PROGRESS_STORAGE_KEY = 'islam_kids_academy_progress_v1';
const MAX_STORED_ATTEMPTS = 100;

function isValidLocalizedTitle(value: unknown): value is Record<Language, string> {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.fr === 'string' &&
    typeof record.en === 'string' &&
    typeof record.ar === 'string'
  );
}

function sanitizeAttempt(raw: unknown): QuizAttemptRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;

  if (typeof item.quizId !== 'string' || !item.quizId.trim()) return null;
  if (!isValidLocalizedTitle(item.quizTitle)) return null;

  const totalQuestions = Number(item.totalQuestions);
  const correctAnswers = Number(item.correctAnswers);
  const timestamp = Number(item.timestamp);

  if (!Number.isFinite(totalQuestions) || totalQuestions <= 0) return null;
  if (!Number.isFinite(correctAnswers) || correctAnswers < 0) return null;
  if (!Number.isFinite(timestamp) || timestamp <= 0) return null;

  const clampedCorrect = Math.min(Math.round(correctAnswers), Math.round(totalQuestions));
  const cleanTotal = Math.round(totalQuestions);
  const accuracy = Math.round((clampedCorrect / cleanTotal) * 100);
  const mode: QuizAttemptMode = item.mode === 'kids' ? 'kids' : 'standard';

  return {
    id: typeof item.id === 'string' && item.id.trim() ? item.id : `${item.quizId}-${timestamp}`,
    quizId: item.quizId,
    quizTitle: {
      fr: item.quizTitle.fr,
      en: item.quizTitle.en,
      ar: item.quizTitle.ar,
    },
    category: typeof item.category === 'string' && item.category.trim() ? item.category : mode === 'kids' ? 'kids' : 'general',
    mode,
    correctAnswers: clampedCorrect,
    totalQuestions: cleanTotal,
    accuracy,
    timestamp,
    difficulty: typeof item.difficulty === 'string' ? item.difficulty : undefined,
  };
}

/**
 * If the user has prior completed Kids Academy modules stored locally before
 * this statistics ledger existed, import them once so existing history is preserved.
 */
function bootstrapFromExistingKidsProgress(): QuizAttemptRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawKids = window.localStorage.getItem(KIDS_PROGRESS_STORAGE_KEY);
    if (!rawKids) return [];
    const parsed = JSON.parse(rawKids) as {
      completedModules?: Record<string, { score?: number; total?: number; unlockedAt?: number }>;
    };
    const completed = parsed?.completedModules;
    if (!completed || typeof completed !== 'object') return [];

    const imported: QuizAttemptRecord[] = [];
    for (const [moduleId, entry] of Object.entries(completed)) {
      const mod = kidsLearningModules.find((m) => m.id === moduleId);
      if (!mod || !entry) continue;
      const total = Number(entry.total) || mod.questions.length;
      const score = Number(entry.score);
      const ts = Number(entry.unlockedAt) || Date.now();
      if (!Number.isFinite(score) || total <= 0) continue;

      const clean = sanitizeAttempt({
        id: `kids-import-${moduleId}-${ts}`,
        quizId: mod.id,
        quizTitle: mod.title,
        category: 'kids',
        mode: 'kids',
        correctAnswers: score,
        totalQuestions: total,
        timestamp: ts,
      });
      if (clean) imported.push(clean);
    }

    imported.sort((a, b) => a.timestamp - b.timestamp);
    if (imported.length > 0) {
      window.localStorage.setItem(QUIZ_STATS_STORAGE_KEY, JSON.stringify(imported));
    }
    return imported;
  } catch {
    return [];
  }
}

export function loadQuizAttempts(): QuizAttemptRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QUIZ_STATS_STORAGE_KEY);
    if (raw === null) {
      return bootstrapFromExistingKidsProgress();
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeAttempt)
      .filter((entry): entry is QuizAttemptRecord => entry !== null)
      .sort((a, b) => a.timestamp - b.timestamp);
  } catch {
    return [];
  }
}

export function recordQuizAttempt(input: NewQuizAttemptInput): QuizAttemptRecord | null {
  if (typeof window === 'undefined') return null;
  const timestamp = input.timestamp ?? Date.now();
  const id = `${input.mode}-${input.quizId}-${timestamp}-${Math.random().toString(36).slice(2, 7)}`;

  const clean = sanitizeAttempt({
    id,
    quizId: input.quizId,
    quizTitle: input.quizTitle,
    category: input.category,
    mode: input.mode,
    correctAnswers: input.correctAnswers,
    totalQuestions: input.totalQuestions,
    difficulty: input.difficulty,
    timestamp,
  });

  if (!clean) return null;

  try {
    const existing = loadQuizAttempts();
    const updated = [...existing, clean]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-MAX_STORED_ATTEMPTS);

    window.localStorage.setItem(QUIZ_STATS_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event(QUIZ_STATS_UPDATED_EVENT));
    return clean;
  } catch {
    return null;
  }
}

export function clearQuizAttempts(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(QUIZ_STATS_STORAGE_KEY, JSON.stringify([]));
    window.dispatchEvent(new Event(QUIZ_STATS_UPDATED_EVENT));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function getCategoryLabel(category: string, lang: Language): string {
  const normalized = category.toLowerCase();
  const labels: Record<string, Record<Language, string>> = {
    piliers: {
      fr: "Piliers de l'Islam",
      en: 'Pillars of Islam',
      ar: 'أركان الإسلام',
    },
    prophetes: {
      fr: 'Sira & Prophètes',
      en: 'Prophets & Sira',
      ar: 'سير الأنبياء والسيرة',
    },
    coran: {
      fr: 'Coran & Tafsir',
      en: 'Quran & Tafsir',
      ar: 'القرآن والتفسير',
    },
    fiqh: {
      fr: 'Fiqh & Pratique',
      en: 'Fiqh & Practice',
      ar: 'الفقه والعبادات',
    },
    histoire: {
      fr: 'Histoire Islamique',
      en: 'Islamic History',
      ar: 'التاريخ الإسلامي',
    },
    kids: {
      fr: 'Espace Enfants',
      en: 'Kids Academy',
      ar: 'واحة الأطفال',
    },
    general: {
      fr: 'Culture Générale',
      en: 'General Knowledge',
      ar: 'ثقافة إسلامية',
    },
  };

  if (labels[normalized]) {
    return labels[normalized][lang];
  }
  return category.charAt(0).toUpperCase() + category.slice(1);
}

function formatAttemptDates(timestamp: number, lang: Language): { shortDate: string; fullDate: string } {
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const date = new Date(timestamp);

  try {
    const shortDate = new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
    }).format(date);
    const fullDate = new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
    return { shortDate, fullDate };
  } catch {
    const iso = date.toISOString();
    return { shortDate: iso.slice(5, 10), fullDate: iso.slice(0, 16).replace('T', ' ') };
  }
}

export function computeQuizStats(
  attempts: QuizAttemptRecord[],
  lang: Language
): ComputedQuizStats {
  const sorted = [...attempts].sort((a, b) => a.timestamp - b.timestamp);
  const totalAttempts = sorted.length;

  if (totalAttempts === 0) {
    return {
      totalAttempts: 0,
      totalCorrect: 0,
      totalIncorrect: 0,
      totalQuestions: 0,
      averageAccuracy: 0,
      bestAccuracy: 0,
      bestCorrectCount: 0,
      improvementDelta: null,
      recentWindowAvg: null,
      earlierWindowAvg: null,
      trendSeries: [],
      categoryBreakdown: [],
    };
  }

  let totalCorrect = 0;
  let totalQuestions = 0;
  let bestAccuracy = 0;
  let bestCorrectCount = 0;

  const categoryMap = new Map<
    string,
    { attempts: number; correctAnswers: number; totalQuestions: number }
  >();

  const trendSeries: QuizTrendPoint[] = sorted.map((attempt, idx) => {
    totalCorrect += attempt.correctAnswers;
    totalQuestions += attempt.totalQuestions;
    if (attempt.accuracy > bestAccuracy) bestAccuracy = attempt.accuracy;
    if (attempt.correctAnswers > bestCorrectCount) bestCorrectCount = attempt.correctAnswers;

    const catEntry = categoryMap.get(attempt.category) ?? {
      attempts: 0,
      correctAnswers: 0,
      totalQuestions: 0,
    };
    catEntry.attempts += 1;
    catEntry.correctAnswers += attempt.correctAnswers;
    catEntry.totalQuestions += attempt.totalQuestions;
    categoryMap.set(attempt.category, catEntry);

    // 3-attempt trailing moving average for smooth trend visualization
    const windowStart = Math.max(0, idx - 2);
    const windowSlice = sorted.slice(windowStart, idx + 1);
    const movingAverage = Math.round(
      windowSlice.reduce((sum, item) => sum + item.accuracy, 0) / windowSlice.length
    );

    const prevAttempt = idx > 0 ? sorted[idx - 1] : null;
    const deltaFromPrev = prevAttempt ? attempt.accuracy - prevAttempt.accuracy : null;
    const { shortDate, fullDate } = formatAttemptDates(attempt.timestamp, lang);

    return {
      id: attempt.id,
      index: idx + 1,
      attemptLabel: `#${idx + 1}`,
      shortDate,
      fullDate,
      quizName: attempt.quizTitle[lang] || attempt.quizTitle.fr,
      category: attempt.category,
      categoryLabel: getCategoryLabel(attempt.category, lang),
      mode: attempt.mode,
      correctAnswers: attempt.correctAnswers,
      incorrectAnswers: Math.max(0, attempt.totalQuestions - attempt.correctAnswers),
      totalQuestions: attempt.totalQuestions,
      accuracy: attempt.accuracy,
      movingAverage,
      deltaFromPrev,
      timestamp: attempt.timestamp,
    };
  });

  const totalIncorrect = Math.max(0, totalQuestions - totalCorrect);
  const averageAccuracy = totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

  // Improvement trend: compare recent window vs earlier window (requires >= 2 attempts)
  let improvementDelta: number | null = null;
  let recentWindowAvg: number | null = null;
  let earlierWindowAvg: number | null = null;

  if (totalAttempts >= 2) {
    const windowSize = totalAttempts >= 6 ? 3 : Math.floor(totalAttempts / 2);
    const earlierSlice = sorted.slice(0, windowSize);
    const recentSlice = sorted.slice(-windowSize);

    earlierWindowAvg = Math.round(
      earlierSlice.reduce((sum, item) => sum + item.accuracy, 0) / earlierSlice.length
    );
    recentWindowAvg = Math.round(
      recentSlice.reduce((sum, item) => sum + item.accuracy, 0) / recentSlice.length
    );
    improvementDelta = recentWindowAvg - earlierWindowAvg;
  }

  const categoryBreakdown: QuizCategorySummary[] = Array.from(categoryMap.entries())
    .map(([category, data]) => ({
      category,
      label: getCategoryLabel(category, lang),
      attempts: data.attempts,
      correctAnswers: data.correctAnswers,
      incorrectAnswers: Math.max(0, data.totalQuestions - data.correctAnswers),
      totalQuestions: data.totalQuestions,
      accuracy:
        data.totalQuestions > 0
          ? Math.round((data.correctAnswers / data.totalQuestions) * 100)
          : 0,
    }))
    .sort((a, b) => b.correctAnswers - a.correctAnswers);

  return {
    totalAttempts,
    totalCorrect,
    totalIncorrect,
    totalQuestions,
    averageAccuracy,
    bestAccuracy,
    bestCorrectCount,
    improvementDelta,
    recentWindowAvg,
    earlierWindowAvg,
    trendSeries,
    categoryBreakdown,
  };
}
