import { Language } from '../types';

export type SpiritualJournalCategory = 'blessing' | 'reflection' | 'dua';

export interface SpiritualJournalEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD (local date)
  category: SpiritualJournalCategory;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface JournalDaySnapshot {
  dateKey: string;
  dayShort: string;
  dayNumber: number;
  count: number;
  isToday: boolean;
}

export interface SpiritualJournalMetrics {
  totalEntries: number;
  todayEntriesCount: number;
  streakDays: number;
  blessingsCount: number;
  reflectionsCount: number;
  duasCount: number;
  last7Days: JournalDaySnapshot[];
}

export const SPIRITUAL_JOURNAL_STORAGE_KEY = 'islam_spiritual_journal_v1';
export const SPIRITUAL_JOURNAL_UPDATED_EVENT = 'islam_spiritual_journal_updated';

const MAX_JOURNAL_ENTRIES = 365;

export function getJournalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidCategory(value: unknown): value is SpiritualJournalCategory {
  return value === 'blessing' || value === 'reflection' || value === 'dua';
}

function emitJournalUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SPIRITUAL_JOURNAL_UPDATED_EVENT));
  }
}

export function loadJournalEntries(): SpiritualJournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SPIRITUAL_JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter(
        (item): item is SpiritualJournalEntry =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.dateKey === 'string' &&
          typeof item.content === 'string' &&
          item.content.trim().length > 0
      )
      .map((item) => ({
        id: item.id,
        dateKey: item.dateKey,
        category: isValidCategory(item.category) ? item.category : 'reflection',
        title: typeof item.title === 'string' ? item.title : '',
        content: item.content,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : new Date().toISOString(),
      }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

function persistJournalEntries(entries: SpiritualJournalEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      SPIRITUAL_JOURNAL_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_JOURNAL_ENTRIES))
    );
    emitJournalUpdated();
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function saveJournalEntry(input: {
  dateKey?: string;
  category: SpiritualJournalCategory;
  title: string;
  content: string;
}): SpiritualJournalEntry {
  const nowIso = new Date().toISOString();
  const entry: SpiritualJournalEntry = {
    id: `journal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    dateKey: input.dateKey || getJournalDateKey(),
    category: input.category,
    title: input.title.trim().slice(0, 120),
    content: input.content.trim().slice(0, 2000),
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const existing = loadJournalEntries();
  persistJournalEntries([entry, ...existing]);
  return entry;
}

export function updateJournalEntry(
  id: string,
  patch: {
    category: SpiritualJournalCategory;
    title: string;
    content: string;
  }
): SpiritualJournalEntry | null {
  const entries = loadJournalEntries();
  let updatedItem: SpiritualJournalEntry | null = null;
  const nowIso = new Date().toISOString();

  const next = entries.map((entry) => {
    if (entry.id !== id) return entry;
    updatedItem = {
      ...entry,
      category: patch.category,
      title: patch.title.trim().slice(0, 120),
      content: patch.content.trim().slice(0, 2000),
      updatedAt: nowIso,
    };
    return updatedItem;
  });

  if (updatedItem) {
    persistJournalEntries(next);
  }
  return updatedItem;
}

export function deleteJournalEntry(id: string): void {
  const next = loadJournalEntries().filter((entry) => entry.id !== id);
  persistJournalEntries(next);
}

export function computeJournalMetrics(
  entries: SpiritualJournalEntry[],
  lang: Language,
  todayKey: string = getJournalDateKey()
): SpiritualJournalMetrics {
  const countsByDate = new Map<string, number>();
  let blessingsCount = 0;
  let reflectionsCount = 0;
  let duasCount = 0;

  for (const entry of entries) {
    countsByDate.set(entry.dateKey, (countsByDate.get(entry.dateKey) ?? 0) + 1);
    if (entry.category === 'blessing') blessingsCount += 1;
    else if (entry.category === 'dua') duasCount += 1;
    else reflectionsCount += 1;
  }

  // Consecutive days streak (starting from today, or yesterday if today not yet logged)
  const todayDate = new Date();
  let streakDays = 0;
  const cursor = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  if ((countsByDate.get(getJournalDateKey(cursor)) ?? 0) === 0) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while ((countsByDate.get(getJournalDateKey(cursor)) ?? 0) > 0) {
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
    if (streakDays > 365) break;
  }

  const locale = lang === 'ar' ? 'ar-SA' : lang === 'en' ? 'en-US' : 'fr-FR';
  const shortFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
  const last7Days: JournalDaySnapshot[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate() - offset);
    const key = getJournalDateKey(d);
    last7Days.push({
      dateKey: key,
      dayShort: shortFmt.format(d).replace(/\.$/, ''),
      dayNumber: d.getDate(),
      count: countsByDate.get(key) ?? 0,
      isToday: key === todayKey,
    });
  }

  return {
    totalEntries: entries.length,
    todayEntriesCount: countsByDate.get(todayKey) ?? 0,
    streakDays,
    blessingsCount,
    reflectionsCount,
    duasCount,
    last7Days,
  };
}

export interface DailyJournalPrompt {
  category: SpiritualJournalCategory;
  title: Record<Language, string>;
  question: Record<Language, string>;
}

const DAILY_PROMPTS: DailyJournalPrompt[] = [
  {
    category: 'blessing',
    title: {
      fr: 'Bienfaits discrets du jour',
      en: 'Quiet blessings of today',
      ar: 'نِعَم اليوم الخفية',
    },
    question: {
      fr: 'Pour quels bienfaits discrets d’Allah souhaitez-vous dire Al-Hamdulillah aujourd’hui ?',
      en: 'Which quiet blessings from Allah are you grateful for today?',
      ar: 'ما هي النِّعم الهادئة التي تحمد الله عليها اليوم؟',
    },
  },
  {
    category: 'reflection',
    title: {
      fr: 'Instant de sérénité',
      en: 'Moment of stillness',
      ar: 'لحظة سكينة وتدبّر',
    },
    question: {
      fr: 'Quel verset, hadith ou moment de prière a apaisé votre cœur aujourd’hui ?',
      en: 'Which verse, hadith, or moment in prayer brought calm to your heart today?',
      ar: 'ما الآية أو الحديث أو لحظة الصلاة التي أدخلت الطمأنينة إلى قلبك اليوم؟',
    },
  },
  {
    category: 'dua',
    title: {
      fr: 'Intention & invocation',
      en: 'Sincere intention & du’a',
      ar: 'نية صادقة ودعاء',
    },
    question: {
      fr: 'Quelle invocation sincère souhaitez-vous confier à Allah pour vous et vos proches ?',
      en: 'What heartfelt du’a would you like to entrust to Allah for yourself and loved ones?',
      ar: 'ما الدعاء الصادق الذي ترفعه إلى الله اليوم لنفسك ولمن تحب؟',
    },
  },
  {
    category: 'blessing',
    title: {
      fr: 'Gratitude dans l’épreuve',
      en: 'Gratitude & patience',
      ar: 'الشكر والصبر الجميل',
    },
    question: {
      fr: 'Quelle facilité ou sagesse avez-vous remarquée au cœur de votre journée ?',
      en: 'What ease or hidden wisdom did you notice throughout your day?',
      ar: 'ما التيسير أو الحكمة التي لمستها في تفاصيل يومك؟',
    },
  },
  {
    category: 'reflection',
    title: {
      fr: 'Un pas vers le meilleur',
      en: 'A small step forward',
      ar: 'خطوة نحو الأفضل',
    },
    question: {
      fr: 'Quelle bonne action ou parole bienveillante souhaitez-vous cultiver demain ?',
      en: 'Which good deed or kind word do you intend to nurture tomorrow?',
      ar: 'ما العمل الصالح أو الكلمة الطيبة التي تنوي المداومة عليها غداً؟',
    },
  },
];

export function getTodayJournalPrompt(date: Date = new Date()): DailyJournalPrompt {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.floor(diff / (1000 * 60 * 60 * 24));
  return DAILY_PROMPTS[Math.abs(dayOfYear) % DAILY_PROMPTS.length];
}
