import { Language, Route } from '../types';

export type SpiritualGoalCategory = 'quran' | 'adhkar' | 'prayer' | 'charity' | 'learning';

export interface SpiritualGoalItem {
  id: string;
  title: string;
  localizedTitle?: Record<Language, string>;
  category: SpiritualGoalCategory;
  targetCount: number;
  unit: string;
  localizedUnit?: Record<Language, string>;
  routeHint?: Route;
  createdAt: number;
}

export interface DailyGoalsState {
  goals: SpiritualGoalItem[];
  completionsByDate: Record<string, Record<string, number>>;
}

export interface NewSpiritualGoalInput {
  title: string;
  localizedTitle?: Record<Language, string>;
  category: SpiritualGoalCategory;
  targetCount: number;
  unit?: string;
  localizedUnit?: Record<Language, string>;
  routeHint?: Route;
}

export interface DayTimelineItem {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  isToday: boolean;
  completedGoals: number;
  totalGoals: number;
  completionPct: number;
}

export interface DailyGoalsSummary {
  completedGoals: number;
  totalGoals: number;
  completionPct: number;
  streakDays: number;
  last7Days: DayTimelineItem[];
}

export const DAILY_GOALS_STORAGE_KEY = 'islam_daily_spiritual_goals_v1';
export const DAILY_GOALS_UPDATED_EVENT = 'islam-daily-goals-updated';
const MAX_STORED_DAYS = 90;

export const DEFAULT_SPIRITUAL_GOALS: SpiritualGoalItem[] = [
  {
    id: 'goal-quran-page',
    title: 'Read 1 page of Quran',
    localizedTitle: {
      en: 'Read 1 page of Quran',
      fr: 'Lire 1 page du Coran',
      ar: 'قراءة صفحة من القرآن الكريم',
    },
    category: 'quran',
    targetCount: 1,
    unit: 'page',
    localizedUnit: {
      en: 'page',
      fr: 'page',
      ar: 'صفحة',
    },
    routeHint: 'coran',
    createdAt: 1,
  },
  {
    id: 'goal-morning-evening-adhkar',
    title: 'Morning & Evening Adhkar',
    localizedTitle: {
      en: 'Morning & Evening Adhkar',
      fr: 'Adhkar du matin et du soir',
      ar: 'أذكار الصباح والمساء',
    },
    category: 'adhkar',
    targetCount: 2,
    unit: 'sessions',
    localizedUnit: {
      en: 'sessions',
      fr: 'sessions',
      ar: 'مرتين',
    },
    createdAt: 2,
  },
  {
    id: 'goal-salawat',
    title: 'Salawat upon the Prophet',
    localizedTitle: {
      en: 'Salawat upon the Prophet',
      fr: 'Prier sur le Prophète (Salawat)',
      ar: 'الصلاة على النبي ﷺ',
    },
    category: 'adhkar',
    targetCount: 10,
    unit: 'times',
    localizedUnit: {
      en: 'times',
      fr: 'fois',
      ar: 'مرات',
    },
    createdAt: 3,
  },
  {
    id: 'goal-sunnah-prayer',
    title: 'Duha or Sunnah Prayer',
    localizedTitle: {
      en: 'Duha or Sunnah Prayer',
      fr: 'Prière de Duha ou Sunnah',
      ar: 'صلاة الضحى أو السنن الرواتب',
    },
    category: 'prayer',
    targetCount: 2,
    unit: "rak'ahs",
    localizedUnit: {
      en: "rak'ahs",
      fr: 'rakaat',
      ar: 'ركعتان',
    },
    createdAt: 4,
  },
];

export const SUGGESTED_SPIRITUAL_GOALS: NewSpiritualGoalInput[] = [
  {
    title: 'Read Surah Al-Mulk before sleep',
    localizedTitle: {
      en: 'Read Surah Al-Mulk before sleep',
      fr: 'Lire Sourate Al-Mulk avant de dormir',
      ar: 'قراءة سورة الملك قبل النوم',
    },
    category: 'quran',
    targetCount: 1,
    unit: 'surah',
    localizedUnit: { en: 'surah', fr: 'sourate', ar: 'سورة' },
    routeHint: 'coran',
  },
  {
    title: 'Istighfar (Seeking Forgiveness)',
    localizedTitle: {
      en: 'Istighfar (Seeking Forgiveness)',
      fr: 'Istighfar (Demande de pardon)',
      ar: 'الاستغفار اليومي',
    },
    category: 'adhkar',
    targetCount: 33,
    unit: 'times',
    localizedUnit: { en: 'times', fr: 'fois', ar: 'مرة' },
  },
  {
    title: 'Daily Charity (Sadaqah)',
    localizedTitle: {
      en: 'Daily Charity (Sadaqah)',
      fr: 'Aumône quotidienne (Sadaqa)',
      ar: 'صدقة يومية ولو يسيرة',
    },
    category: 'charity',
    targetCount: 1,
    unit: 'act',
    localizedUnit: { en: 'act', fr: 'acte', ar: 'عمل' },
    routeHint: 'dons',
  },
  {
    title: 'Learn 1 Islamic Lesson or Quiz',
    localizedTitle: {
      en: 'Learn 1 Islamic Lesson or Quiz',
      fr: 'Apprendre 1 leçon ou faire un quiz',
      ar: 'تعلّم درس ديني أو مسابقة',
    },
    category: 'learning',
    targetCount: 1,
    unit: 'lesson',
    localizedUnit: { en: 'lesson', fr: 'leçon', ar: 'درس' },
    routeHint: 'quiz',
  },
];

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getOffsetDate(daysAgo: number): Date {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return d;
}

export function getGoalDisplayTitle(goal: SpiritualGoalItem, lang: Language): string {
  if (goal.localizedTitle && goal.localizedTitle[lang]) {
    return goal.localizedTitle[lang];
  }
  return goal.title;
}

export function getGoalDisplayUnit(goal: SpiritualGoalItem, lang: Language): string {
  if (goal.localizedUnit && goal.localizedUnit[lang]) {
    return goal.localizedUnit[lang];
  }
  return goal.unit;
}

export function getCategoryDisplayLabel(
  category: SpiritualGoalCategory,
  lang: Language
): string {
  const labels: Record<SpiritualGoalCategory, Record<Language, string>> = {
    quran: { en: 'Quran', fr: 'Coran', ar: 'القرآن' },
    adhkar: { en: 'Adhkar', fr: 'Adhkar', ar: 'الأذكار' },
    prayer: { en: 'Prayer', fr: 'Prière', ar: 'الصلاة' },
    charity: { en: 'Charity', fr: 'Sadaqa', ar: 'الصدقة' },
    learning: { en: 'Learning', fr: 'Savoir', ar: 'العلم' },
  };
  return labels[category]?.[lang] ?? labels.adhkar[lang];
}

function isValidCategory(value: unknown): value is SpiritualGoalCategory {
  return (
    value === 'quran' ||
    value === 'adhkar' ||
    value === 'prayer' ||
    value === 'charity' ||
    value === 'learning'
  );
}

function sanitizeGoal(raw: unknown): SpiritualGoalItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || !item.id.trim()) return null;
  if (typeof item.title !== 'string' || !item.title.trim()) return null;

  const targetCount = Number(item.targetCount);
  const cleanTarget =
    Number.isFinite(targetCount) && targetCount >= 1
      ? Math.min(Math.round(targetCount), 999)
      : 1;

  const localizedTitle =
    item.localizedTitle && typeof item.localizedTitle === 'object'
      ? (item.localizedTitle as Record<Language, string>)
      : undefined;

  const localizedUnit =
    item.localizedUnit && typeof item.localizedUnit === 'object'
      ? (item.localizedUnit as Record<Language, string>)
      : undefined;

  const routeHint =
    item.routeHint === 'coran' ||
    item.routeHint === 'blog' ||
    item.routeHint === 'quiz' ||
    item.routeHint === 'dons'
      ? item.routeHint
      : undefined;

  return {
    id: item.id,
    title: item.title.trim().slice(0, 120),
    localizedTitle,
    category: isValidCategory(item.category) ? item.category : 'adhkar',
    targetCount: cleanTarget,
    unit: typeof item.unit === 'string' && item.unit.trim() ? item.unit.trim().slice(0, 24) : '',
    localizedUnit,
    routeHint,
    createdAt: Number.isFinite(Number(item.createdAt)) ? Number(item.createdAt) : Date.now(),
  };
}

function sanitizeCompletions(
  raw: unknown
): Record<string, Record<string, number>> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, Record<string, number>> = {};

  const entries = Object.entries(raw as Record<string, unknown>)
    .filter(([key]) => /^\d{4}-\d{2}-\d{2}$/.test(key))
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-MAX_STORED_DAYS);

  for (const [dateKey, dayMap] of entries) {
    if (!dayMap || typeof dayMap !== 'object') continue;
    const cleanDay: Record<string, number> = {};
    for (const [goalId, count] of Object.entries(dayMap as Record<string, unknown>)) {
      const n = Number(count);
      if (Number.isFinite(n) && n > 0) {
        cleanDay[goalId] = Math.min(Math.round(n), 999);
      }
    }
    if (Object.keys(cleanDay).length > 0) {
      result[dateKey] = cleanDay;
    }
  }

  return result;
}

export function loadDailyGoals(): DailyGoalsState {
  if (typeof window === 'undefined') {
    return { goals: DEFAULT_SPIRITUAL_GOALS, completionsByDate: {} };
  }
  try {
    const raw = window.localStorage.getItem(DAILY_GOALS_STORAGE_KEY);
    if (!raw) {
      return { goals: DEFAULT_SPIRITUAL_GOALS, completionsByDate: {} };
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { goals: DEFAULT_SPIRITUAL_GOALS, completionsByDate: {} };
    }

    const goals = Array.isArray(parsed.goals)
      ? parsed.goals
          .map(sanitizeGoal)
          .filter((g): g is SpiritualGoalItem => g !== null)
      : DEFAULT_SPIRITUAL_GOALS;

    const completionsByDate = sanitizeCompletions(parsed.completionsByDate);
    return { goals, completionsByDate };
  } catch {
    return { goals: DEFAULT_SPIRITUAL_GOALS, completionsByDate: {} };
  }
}

export function saveDailyGoals(state: DailyGoalsState): void {
  if (typeof window === 'undefined') return;
  try {
    const pruned: DailyGoalsState = {
      goals: state.goals,
      completionsByDate: sanitizeCompletions(state.completionsByDate),
    };
    window.localStorage.setItem(DAILY_GOALS_STORAGE_KEY, JSON.stringify(pruned));
    window.dispatchEvent(new Event(DAILY_GOALS_UPDATED_EVENT));
  } catch {
    // Ignore storage quota or private mode errors
  }
}

export function getGoalCountForDate(
  state: DailyGoalsState,
  dateKey: string,
  goalId: string
): number {
  return state.completionsByDate[dateKey]?.[goalId] ?? 0;
}

export function toggleGoalCompletion(
  state: DailyGoalsState,
  dateKey: string,
  goalId: string
): DailyGoalsState {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return state;

  const current = getGoalCountForDate(state, dateKey, goalId);
  const nextCount = current >= goal.targetCount ? 0 : goal.targetCount;

  const prevDay = state.completionsByDate[dateKey] ?? {};
  const nextDay = { ...prevDay };
  if (nextCount <= 0) {
    delete nextDay[goalId];
  } else {
    nextDay[goalId] = nextCount;
  }

  return {
    ...state,
    completionsByDate: {
      ...state.completionsByDate,
      [dateKey]: nextDay,
    },
  };
}

export function stepGoalProgress(
  state: DailyGoalsState,
  dateKey: string,
  goalId: string,
  delta: number
): DailyGoalsState {
  const goal = state.goals.find((g) => g.id === goalId);
  if (!goal) return state;

  const current = getGoalCountForDate(state, dateKey, goalId);
  const nextCount = Math.max(0, Math.min(goal.targetCount, current + delta));

  const prevDay = state.completionsByDate[dateKey] ?? {};
  const nextDay = { ...prevDay };
  if (nextCount <= 0) {
    delete nextDay[goalId];
  } else {
    nextDay[goalId] = nextCount;
  }

  return {
    ...state,
    completionsByDate: {
      ...state.completionsByDate,
      [dateKey]: nextDay,
    },
  };
}

export function addDailyGoal(
  state: DailyGoalsState,
  input: NewSpiritualGoalInput
): DailyGoalsState {
  const cleanTitle = input.title.trim().slice(0, 120);
  if (!cleanTitle) return state;

  const newGoal: SpiritualGoalItem = {
    id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    localizedTitle: input.localizedTitle,
    category: input.category,
    targetCount: Math.max(1, Math.min(999, Math.round(input.targetCount || 1))),
    unit: (input.unit ?? '').trim().slice(0, 24),
    localizedUnit: input.localizedUnit,
    routeHint: input.routeHint,
    createdAt: Date.now(),
  };

  return {
    ...state,
    goals: [...state.goals, newGoal],
  };
}

export function removeDailyGoal(
  state: DailyGoalsState,
  goalId: string
): DailyGoalsState {
  return {
    ...state,
    goals: state.goals.filter((g) => g.id !== goalId),
  };
}

export function resetDayProgress(
  state: DailyGoalsState,
  dateKey: string
): DailyGoalsState {
  const nextCompletions = { ...state.completionsByDate };
  delete nextCompletions[dateKey];
  return {
    ...state,
    completionsByDate: nextCompletions,
  };
}

function countCompletedGoalsForDate(
  state: DailyGoalsState,
  dateKey: string
): number {
  const dayMap = state.completionsByDate[dateKey];
  if (!dayMap) return 0;
  let completed = 0;
  for (const goal of state.goals) {
    if ((dayMap[goal.id] ?? 0) >= goal.targetCount) {
      completed += 1;
    }
  }
  return completed;
}

export function computeDailyGoalsSummary(
  state: DailyGoalsState,
  selectedDateKey: string,
  lang: Language
): DailyGoalsSummary {
  const totalGoals = state.goals.length;
  const completedGoals = countCompletedGoalsForDate(state, selectedDateKey);
  const completionPct =
    totalGoals > 0 ? Math.round((completedGoals / totalGoals) * 100) : 0;

  // Build 7-day rolling timeline ending today
  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const todayKey = getLocalDateKey();
  const last7Days: DayTimelineItem[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = getOffsetDate(offset);
    const key = getLocalDateKey(d);
    const done = countCompletedGoalsForDate(state, key);
    let dayShort = '';
    try {
      dayShort = new Intl.DateTimeFormat(locale, { weekday: 'short' })
        .format(d)
        .replace('.', '');
    } catch {
      dayShort = key.slice(8, 10);
    }

    last7Days.push({
      dateKey: key,
      dayShort,
      dayNumber: d.getDate(),
      isToday: key === todayKey,
      completedGoals: done,
      totalGoals,
      completionPct: totalGoals > 0 ? Math.round((done / totalGoals) * 100) : 0,
    });
  }

  // Consecutive days streak with at least 1 completed spiritual habit
  let streakDays = 0;
  const todayDone = countCompletedGoalsForDate(state, todayKey);
  const startOffset = todayDone > 0 ? 0 : 1;

  for (let offset = startOffset; offset < MAX_STORED_DAYS; offset += 1) {
    const key = getLocalDateKey(getOffsetDate(offset));
    if (countCompletedGoalsForDate(state, key) > 0) {
      streakDays += 1;
    } else {
      break;
    }
  }

  return {
    completedGoals,
    totalGoals,
    completionPct,
    streakDays,
    last7Days,
  };
}
