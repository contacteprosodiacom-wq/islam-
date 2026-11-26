import { Article, Reciter, Surah } from '../types';
import { all114Surahs } from '../data/all-114-surahs';
import { blogArticles } from '../data/blog';

export const READING_PROGRESS_STORAGE_KEY = 'islam_continue_reading_v1';
export const READING_PROGRESS_EVENT = 'islam-reading-progress-updated';

export interface LastReadSurah {
  type: 'surah';
  surahNumber: number;
  surahName: string;
  surahNameArabic: string;
  frenchName: string;
  englishNameTranslation?: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  reciterId?: string;
  reciterName?: string;
  timestamp: number;
}

export interface LastReadArticle {
  type: 'article';
  articleId: string;
  title: { fr: string; en: string; ar: string };
  excerpt: { fr: string; en: string; ar: string };
  category: { fr: string; en: string; ar: string };
  image: string;
  readTime: string;
  date: string;
  timestamp: number;
}

export type LastReadItem = LastReadSurah | LastReadArticle;

export interface ReadingProgressState {
  latest: LastReadItem | null;
  lastSurah: LastReadSurah | null;
  lastArticle: LastReadArticle | null;
}

const EMPTY_STATE: ReadingProgressState = {
  latest: null,
  lastSurah: null,
  lastArticle: null
};

const isLocalizedText = (val: unknown): val is { fr: string; en: string; ar: string } => {
  if (!val || typeof val !== 'object') return false;
  const obj = val as Record<string, unknown>;
  return (
    typeof obj.fr === 'string' &&
    typeof obj.en === 'string' &&
    typeof obj.ar === 'string'
  );
};

const sanitizeSurahItem = (raw: unknown): LastReadSurah | null => {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<LastReadSurah>;
  if (
    item.type !== 'surah' ||
    typeof item.surahNumber !== 'number' ||
    !Number.isInteger(item.surahNumber) ||
    item.surahNumber < 1 ||
    item.surahNumber > 114
  ) {
    return null;
  }

  const catalog = all114Surahs.find((s) => s.number === item.surahNumber);
  return {
    type: 'surah',
    surahNumber: item.surahNumber,
    surahName:
      typeof item.surahName === 'string' && item.surahName.trim()
        ? item.surahName
        : catalog?.englishName || `Surah ${item.surahNumber}`,
    surahNameArabic:
      typeof item.surahNameArabic === 'string' && item.surahNameArabic.trim()
        ? item.surahNameArabic
        : catalog?.name || '',
    frenchName:
      typeof item.frenchName === 'string' && item.frenchName.trim()
        ? item.frenchName
        : catalog?.frenchName || catalog?.englishName || '',
    englishNameTranslation:
      typeof item.englishNameTranslation === 'string'
        ? item.englishNameTranslation
        : catalog?.englishNameTranslation,
    numberOfAyahs:
      typeof item.numberOfAyahs === 'number' && item.numberOfAyahs > 0
        ? item.numberOfAyahs
        : catalog?.numberOfAyahs || 7,
    revelationType:
      item.revelationType === 'Medinan' || item.revelationType === 'Meccan'
        ? item.revelationType
        : catalog?.revelationType || 'Meccan',
    reciterId: typeof item.reciterId === 'string' && item.reciterId.trim() ? item.reciterId : undefined,
    reciterName:
      typeof item.reciterName === 'string' && item.reciterName.trim() ? item.reciterName : undefined,
    timestamp:
      typeof item.timestamp === 'number' && Number.isFinite(item.timestamp)
        ? item.timestamp
        : Date.now()
  };
};

const sanitizeArticleItem = (raw: unknown): LastReadArticle | null => {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as Partial<LastReadArticle>;
  if (item.type !== 'article' || typeof item.articleId !== 'string' || !item.articleId.trim()) {
    return null;
  }

  const catalog = blogArticles.find((a) => a.id === item.articleId);
  const title = isLocalizedText(item.title) ? item.title : catalog?.title;
  const excerpt = isLocalizedText(item.excerpt) ? item.excerpt : catalog?.excerpt;
  const category = isLocalizedText(item.category) ? item.category : catalog?.category;
  if (!title || !excerpt || !category) return null;

  return {
    type: 'article',
    articleId: item.articleId,
    title,
    excerpt,
    category,
    image:
      typeof item.image === 'string' && item.image.trim()
        ? item.image
        : catalog?.image || '',
    readTime:
      typeof item.readTime === 'string' && item.readTime.trim()
        ? item.readTime
        : catalog?.readTime || '5 min',
    date:
      typeof item.date === 'string' && item.date.trim()
        ? item.date
        : catalog?.date || '',
    timestamp:
      typeof item.timestamp === 'number' && Number.isFinite(item.timestamp)
        ? item.timestamp
        : Date.now()
  };
};

export const sanitizeReadingProgress = (raw: unknown): ReadingProgressState => {
  if (!raw || typeof raw !== 'object') return EMPTY_STATE;
  const parsed = raw as Partial<ReadingProgressState>;

  const lastSurah = sanitizeSurahItem(parsed.lastSurah);
  const lastArticle = sanitizeArticleItem(parsed.lastArticle);

  let latest: LastReadItem | null = null;
  if (parsed.latest && typeof parsed.latest === 'object') {
    const candidate = parsed.latest as { type?: string };
    if (candidate.type === 'surah') {
      latest = sanitizeSurahItem(parsed.latest);
    } else if (candidate.type === 'article') {
      latest = sanitizeArticleItem(parsed.latest);
    }
  }

  if (!latest) {
    if (lastSurah && lastArticle) {
      latest = lastSurah.timestamp >= lastArticle.timestamp ? lastSurah : lastArticle;
    } else {
      latest = lastSurah || lastArticle || null;
    }
  }

  return {
    latest,
    lastSurah,
    lastArticle
  };
};

export const loadReadingProgress = (): ReadingProgressState => {
  if (typeof window === 'undefined') return EMPTY_STATE;
  try {
    const raw = window.localStorage.getItem(READING_PROGRESS_STORAGE_KEY);
    if (!raw) return EMPTY_STATE;
    return sanitizeReadingProgress(JSON.parse(raw));
  } catch (err) {
    console.warn('Failed to load reading progress from localStorage:', err);
    return EMPTY_STATE;
  }
};

const persistReadingProgress = (next: ReadingProgressState) => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(READING_PROGRESS_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(READING_PROGRESS_EVENT, { detail: next }));
  } catch (err) {
    console.warn('Failed to save reading progress to localStorage:', err);
  }
};

export const saveLastReadSurah = (surah: Surah, reciter?: Pick<Reciter, 'id' | 'name'>) => {
  const current = loadReadingProgress();
  const entry: LastReadSurah = {
    type: 'surah',
    surahNumber: surah.number,
    surahName: surah.englishName,
    surahNameArabic: surah.name,
    frenchName: surah.frenchName || surah.englishName,
    englishNameTranslation: surah.englishNameTranslation,
    numberOfAyahs: surah.numberOfAyahs,
    revelationType: surah.revelationType,
    reciterId: reciter?.id,
    reciterName: reciter?.name,
    timestamp: Date.now()
  };

  persistReadingProgress({
    latest: entry,
    lastSurah: entry,
    lastArticle: current.lastArticle
  });
};

export const saveLastReadArticle = (article: Article) => {
  const current = loadReadingProgress();
  const entry: LastReadArticle = {
    type: 'article',
    articleId: article.id,
    title: article.title,
    excerpt: article.excerpt,
    category: article.category,
    image: article.image,
    readTime: article.readTime,
    date: article.date,
    timestamp: Date.now()
  };

  persistReadingProgress({
    latest: entry,
    lastSurah: current.lastSurah,
    lastArticle: entry
  });
};

export const clearReadingProgress = () => {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(READING_PROGRESS_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(READING_PROGRESS_EVENT, { detail: EMPTY_STATE }));
  } catch (err) {
    console.warn('Failed to clear reading progress from localStorage:', err);
  }
};
