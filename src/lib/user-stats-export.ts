import { jsPDF } from 'jspdf';
import { Language } from '../types';
import {
  loadDailyGoals,
  computeDailyGoalsSummary,
  getLocalDateKey,
  getGoalCountForDate,
  getGoalDisplayTitle,
  getGoalDisplayUnit,
  getCategoryDisplayLabel,
} from './daily-spiritual-goals';
import {
  loadQuizAttempts,
  computeQuizStats,
  getCategoryLabel,
} from './quiz-stats-storage';
import { loadMediaFavorites } from './media-favorites';
import {
  loadZakatCalculations,
  computeZakatStatsSummary,
  formatZakatAmount,
  ZakatCurrency,
} from './zakat-stats-storage';
import { videos as allVideos } from '../data/videos';
import { ebooks as allEbooks } from '../data/ebooks';
import { all114Surahs } from '../data/all-114-surahs';

export interface ExportSectionSelection {
  goals: boolean;
  quizzes: boolean;
  favorites: boolean;
  zakat: boolean;
}

export interface CompiledGoalHabit {
  id: string;
  title: string;
  pdfTitle: string;
  category: string;
  todayCount: number;
  targetCount: number;
  unit: string;
  completedToday: boolean;
}

export interface CompiledQuizSession {
  id: string;
  date: string;
  quizName: string;
  pdfQuizName: string;
  category: string;
  mode: 'standard' | 'kids';
  correctAnswers: number;
  totalQuestions: number;
  accuracy: number;
}

export interface CompiledFavoriteVideo {
  id: string;
  title: string;
  pdfTitle: string;
  category: string;
  duration: string;
  date: string;
  savedAt: string | null;
}

export interface CompiledFavoriteEbook {
  id: string;
  title: string;
  pdfTitle: string;
  author: string;
  category: string;
  isFree: boolean;
  priceEur: number | null;
  savedAt: string | null;
}

export interface CompiledFavoriteSurah {
  number: number;
  nameArabic: string;
  englishName: string;
  frenchName: string;
  numberOfAyahs: number;
}

export interface UserStatisticsExportPayload {
  schemaVersion: string;
  application: string;
  exportedAt: string;
  dateKey: string;
  language: Language;
  includedSections: ExportSectionSelection;
  dailyGoals?: {
    todayDateKey: string;
    completedToday: number;
    totalHabits: number;
    completionPct: number;
    streakDays: number;
    habits: CompiledGoalHabit[];
    last7Days: Array<{
      dateKey: string;
      completedGoals: number;
      totalGoals: number;
      completionPct: number;
    }>;
  };
  quizPerformance?: {
    totalAttempts: number;
    totalCorrect: number;
    totalIncorrect: number;
    totalQuestions: number;
    averageAccuracy: number;
    bestAccuracy: number;
    improvementDelta: number | null;
    estimatedPoints: number;
    categoryBreakdown: Array<{
      category: string;
      label: string;
      pdfLabel: string;
      attempts: number;
      correctAnswers: number;
      totalQuestions: number;
      accuracy: number;
    }>;
    recentSessions: CompiledQuizSession[];
  };
  favorites?: {
    totalItems: number;
    videosCount: number;
    ebooksCount: number;
    surahsCount: number;
    videos: CompiledFavoriteVideo[];
    ebooks: CompiledFavoriteEbook[];
    surahs: CompiledFavoriteSurah[];
  };
  zakatCalculations?: {
    totalSaved: number;
    eligibleCount: number;
    paidCount: number;
    latestZakatDueFormatted: string | null;
    records: Array<{
      id: string;
      createdAt: string;
      label: string;
      currency: ZakatCurrency;
      nisabStandard: 'silver' | 'gold';
      nisabValue: number;
      hawlMet: boolean;
      savings: number;
      goldAndSilver: number;
      businessStocks: number;
      investments: number;
      receivables: number;
      totalAssets: number;
      totalLiabilities: number;
      netWealth: number;
      isEligible: boolean;
      zakatDue: number;
      status: 'planned' | 'paid';
      paidAt: string | null;
    }>;
  };
}

const QURAN_FAVORITE_SURAHS_KEY = 'quran_favorite_surahs_v1';

function loadFavoriteSurahNumbers(): number[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(QURAN_FAVORITE_SURAHS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(
        parsed.filter(
          (n): n is number =>
            typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 114
        )
      )
    );
  } catch {
    return [];
  }
}

function estimateQuizPoints(
  attempts: ReturnType<typeof loadQuizAttempts>
): number {
  let points = 0;
  for (const attempt of attempts) {
    points += attempt.correctAnswers * 100 + 25;
    if (attempt.totalQuestions > 0 && attempt.correctAnswers === attempt.totalQuestions) {
      points += 150;
    }
  }
  return points;
}

/**
 * Compiles a fresh snapshot of local user statistics (Daily Goals, Quiz Scores, Favorites).
 */
export function compileUserStatisticsSnapshot(
  lang: Language,
  sections: ExportSectionSelection
): UserStatisticsExportPayload {
  const now = new Date();
  const todayKey = getLocalDateKey(now);
  const pdfLang: Language = lang === 'ar' ? 'fr' : lang;

  const payload: UserStatisticsExportPayload = {
    schemaVersion: '1.0',
    application: 'Islam avec Aboubakar',
    exportedAt: now.toISOString(),
    dateKey: todayKey,
    language: lang,
    includedSections: { ...sections },
  };

  if (sections.goals) {
    const goalsState = loadDailyGoals();
    const summary = computeDailyGoalsSummary(goalsState, todayKey, lang);

    payload.dailyGoals = {
      todayDateKey: todayKey,
      completedToday: summary.completedGoals,
      totalHabits: summary.totalGoals,
      completionPct: summary.completionPct,
      streakDays: summary.streakDays,
      habits: goalsState.goals.map((goal) => {
        const count = getGoalCountForDate(goalsState, todayKey, goal.id);
        return {
          id: goal.id,
          title: getGoalDisplayTitle(goal, lang),
          pdfTitle: getGoalDisplayTitle(goal, pdfLang),
          category: getCategoryDisplayLabel(goal.category, pdfLang),
          todayCount: count,
          targetCount: goal.targetCount,
          unit: getGoalDisplayUnit(goal, pdfLang),
          completedToday: count >= goal.targetCount,
        };
      }),
      last7Days: summary.last7Days.map((d) => ({
        dateKey: d.dateKey,
        completedGoals: d.completedGoals,
        totalGoals: d.totalGoals,
        completionPct: d.completionPct,
      })),
    };
  }

  if (sections.quizzes) {
    const attempts = loadQuizAttempts();
    const stats = computeQuizStats(attempts, lang);
    const pdfStats = computeQuizStats(attempts, pdfLang);

    payload.quizPerformance = {
      totalAttempts: stats.totalAttempts,
      totalCorrect: stats.totalCorrect,
      totalIncorrect: stats.totalIncorrect,
      totalQuestions: stats.totalQuestions,
      averageAccuracy: stats.averageAccuracy,
      bestAccuracy: stats.bestAccuracy,
      improvementDelta: stats.improvementDelta,
      estimatedPoints: estimateQuizPoints(attempts),
      categoryBreakdown: stats.categoryBreakdown.map((cat) => ({
        category: cat.category,
        label: cat.label,
        pdfLabel: getCategoryLabel(cat.category, pdfLang),
        attempts: cat.attempts,
        correctAnswers: cat.correctAnswers,
        totalQuestions: cat.totalQuestions,
        accuracy: cat.accuracy,
      })),
      recentSessions: [...stats.trendSeries]
        .reverse()
        .slice(0, 25)
        .map((session) => {
          const pdfMatch = pdfStats.trendSeries.find((item) => item.id === session.id);
          return {
            id: session.id,
            date: pdfMatch?.fullDate ?? session.fullDate,
            quizName: session.quizName,
            pdfQuizName: pdfMatch?.quizName ?? session.quizName,
            category: pdfMatch?.categoryLabel ?? session.categoryLabel,
            mode: session.mode,
            correctAnswers: session.correctAnswers,
            totalQuestions: session.totalQuestions,
            accuracy: session.accuracy,
          };
        }),
    };
  }

  if (sections.favorites) {
    const mediaFavs = loadMediaFavorites();
    const videoMap = new Map(allVideos.map((v) => [v.id, v]));
    const ebookMap = new Map(allEbooks.map((b) => [b.id, b]));
    const surahMap = new Map(all114Surahs.map((s) => [s.number, s]));

    const videos: CompiledFavoriteVideo[] = mediaFavs.videoIds
      .map((id) => videoMap.get(id))
      .filter((v): v is (typeof allVideos)[number] => Boolean(v))
      .map((v) => ({
        id: v.id,
        title: v.title[lang],
        pdfTitle: v.title[pdfLang],
        category: v.category,
        duration: v.duration,
        date: v.date,
        savedAt: mediaFavs.savedAt[`video:${v.id}`] ?? null,
      }));

    const ebooks: CompiledFavoriteEbook[] = mediaFavs.ebookIds
      .map((id) => ebookMap.get(id))
      .filter((b): b is (typeof allEbooks)[number] => Boolean(b))
      .map((b) => ({
        id: b.id,
        title: b.title[lang],
        pdfTitle: b.title[pdfLang],
        author: b.author,
        category: b.category,
        isFree: b.isFree,
        priceEur: b.isFree ? 0 : b.price ?? null,
        savedAt: mediaFavs.savedAt[`ebook:${b.id}`] ?? null,
      }));

    const surahs: CompiledFavoriteSurah[] = loadFavoriteSurahNumbers()
      .map((num) => surahMap.get(num))
      .filter((s): s is (typeof all114Surahs)[number] => Boolean(s))
      .map((s) => ({
        number: s.number,
        nameArabic: s.name,
        englishName: s.englishName,
        frenchName: s.frenchName,
        numberOfAyahs: s.numberOfAyahs,
      }));

    payload.favorites = {
      totalItems: videos.length + ebooks.length + surahs.length,
      videosCount: videos.length,
      ebooksCount: ebooks.length,
      surahsCount: surahs.length,
      videos,
      ebooks,
      surahs,
    };
  }

  if (sections.zakat) {
    const zakatRecords = loadZakatCalculations();
    const zakatSummary = computeZakatStatsSummary(zakatRecords);
    const locale = lang === 'en' ? 'en-US' : 'fr-FR';
    const latest = zakatSummary.latestRecord;

    payload.zakatCalculations = {
      totalSaved: zakatSummary.totalSaved,
      eligibleCount: zakatSummary.eligibleCount,
      paidCount: zakatSummary.paidCount,
      latestZakatDueFormatted: latest
        ? formatZakatAmount(latest.zakatDue, latest.currency, locale)
        : null,
      records: zakatRecords.map((rec) => ({
        id: rec.id,
        createdAt: rec.createdAt,
        label: rec.label,
        currency: rec.currency,
        nisabStandard: rec.nisabStandard,
        nisabValue: rec.nisabValue,
        hawlMet: rec.hawlMet,
        savings: rec.assets.savings,
        goldAndSilver: rec.totalGoldAndSilver,
        businessStocks: rec.assets.businessStocks,
        investments: rec.assets.investments,
        receivables: rec.assets.receivables,
        totalAssets: rec.totalAssets,
        totalLiabilities: rec.totalLiabilities,
        netWealth: rec.netWealth,
        isEligible: rec.isEligible,
        zakatDue: rec.zakatDue,
        status: rec.status,
        paidAt: rec.paidAt,
      })),
    };
  }

  return payload;
}

/**
 * Strips characters unsupported by jsPDF's built-in WinAnsi Helvetica encoding
 * so French/English reports always render cleanly without garbled glyphs.
 */
function sanitizePdfText(text: string): string {
  return text
    .replace(/[’‘]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[—–]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDownloadFileName(dateKey: string, ext: 'json' | 'pdf'): string {
  return `islam-aboubakar-statistiques-${dateKey}.${ext}`;
}

/**
 * Triggers a clean browser download of the compiled statistics as a formatted UTF-8 JSON file.
 */
export function exportStatisticsAsJson(payload: UserStatisticsExportPayload): string {
  // Remove internal pdf-only helper keys from exported JSON for a pristine schema
  const cleanJson = {
    schemaVersion: payload.schemaVersion,
    application: payload.application,
    exportedAt: payload.exportedAt,
    dateKey: payload.dateKey,
    language: payload.language,
    includedSections: payload.includedSections,
    ...(payload.dailyGoals
      ? {
          dailyGoals: {
            todayDateKey: payload.dailyGoals.todayDateKey,
            completedToday: payload.dailyGoals.completedToday,
            totalHabits: payload.dailyGoals.totalHabits,
            completionPct: payload.dailyGoals.completionPct,
            streakDays: payload.dailyGoals.streakDays,
            habits: payload.dailyGoals.habits.map(
              ({ pdfTitle: _unused, ...rest }) => rest
            ),
            last7Days: payload.dailyGoals.last7Days,
          },
        }
      : {}),
    ...(payload.quizPerformance
      ? {
          quizPerformance: {
            totalAttempts: payload.quizPerformance.totalAttempts,
            totalCorrect: payload.quizPerformance.totalCorrect,
            totalIncorrect: payload.quizPerformance.totalIncorrect,
            totalQuestions: payload.quizPerformance.totalQuestions,
            averageAccuracy: payload.quizPerformance.averageAccuracy,
            bestAccuracy: payload.quizPerformance.bestAccuracy,
            improvementDelta: payload.quizPerformance.improvementDelta,
            estimatedPoints: payload.quizPerformance.estimatedPoints,
            categoryBreakdown: payload.quizPerformance.categoryBreakdown.map(
              ({ pdfLabel: _unused, ...rest }) => rest
            ),
            recentSessions: payload.quizPerformance.recentSessions.map(
              ({ pdfQuizName: _unused, ...rest }) => rest
            ),
          },
        }
      : {}),
    ...(payload.favorites
      ? {
          favorites: {
            totalItems: payload.favorites.totalItems,
            videosCount: payload.favorites.videosCount,
            ebooksCount: payload.favorites.ebooksCount,
            surahsCount: payload.favorites.surahsCount,
            videos: payload.favorites.videos.map(({ pdfTitle: _unused, ...rest }) => rest),
            ebooks: payload.favorites.ebooks.map(({ pdfTitle: _unused, ...rest }) => rest),
            surahs: payload.favorites.surahs,
          },
        }
      : {}),
    ...(payload.zakatCalculations
      ? {
          zakatCalculations: payload.zakatCalculations,
        }
      : {}),
  };

  const fileName = buildDownloadFileName(payload.dateKey, 'json');
  const blob = new Blob([JSON.stringify(cleanJson, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

/**
 * Generates and downloads a structured multi-page A4 editorial PDF report using jsPDF.
 */
export function exportStatisticsAsPdf(
  payload: UserStatisticsExportPayload,
  lang: Language
): string {
  const isEn = lang === 'en';
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 16;
  const contentWidth = pageWidth - marginX * 2;
  let y = 0;

  const INK: [number, number, number] = [26, 18, 9];
  const EMERALD: [number, number, number] = [27, 67, 50];
  const GOLD: [number, number, number] = [201, 168, 76];
  const MUTED: [number, number, number] = [110, 99, 82];
  const HAIRLINE: [number, number, number] = [230, 223, 208];
  const CREAM: [number, number, number] = [250, 247, 240];

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 18) {
      doc.addPage();
      y = 18;
    }
  };

  const drawSectionHeading = (title: string, subtitle?: string) => {
    ensureSpace(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(...EMERALD);
    doc.text(sanitizePdfText(title), marginX, y);
    y += 4.5;
    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(...MUTED);
      doc.text(sanitizePdfText(subtitle), marginX, y);
      y += 3.5;
    }
    doc.setDrawColor(...GOLD);
    doc.setLineWidth(0.45);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 6;
  };

  // --- HEADER BANNER ---
  doc.setFillColor(...INK);
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setFillColor(...GOLD);
  doc.rect(0, 34, pageWidth, 1.2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(...GOLD);
  doc.text('ISLAM AVEC ABOUBAKAR', marginX, 12);

  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text(
    isEn ? 'Personal Statistics & Progress Report' : 'Rapport Personnel de Statistiques',
    marginX,
    21
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(220, 214, 200);
  const formattedExportDate = new Intl.DateTimeFormat(isEn ? 'en-US' : 'fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(payload.exportedAt));
  doc.text(
    sanitizePdfText(
      isEn ? `Generated on ${formattedExportDate}` : `Généré le ${formattedExportDate}`
    ),
    marginX,
    28.5
  );

  y = 44;

  // --- SECTION 1: DAILY SPIRITUAL GOALS ---
  if (payload.dailyGoals) {
    const g = payload.dailyGoals;
    drawSectionHeading(
      isEn ? '1. Daily Spiritual Goals' : '1. Progression des Objectifs Quotidiens',
      isEn
        ? `Date: ${g.todayDateKey}  |  Completion: ${g.completionPct}% (${g.completedToday}/${g.totalHabits})  |  Streak: ${g.streakDays} day(s)`
        : `Date : ${g.todayDateKey}  |  Accomplissement : ${g.completionPct}% (${g.completedToday}/${g.totalHabits})  |  Série : ${g.streakDays} jour(s)`
    );

    // Visual horizontal progress bar
    ensureSpace(12);
    doc.setFillColor(...CREAM);
    doc.roundedRect(marginX, y, contentWidth, 7, 1.5, 1.5, 'F');
    const barFillWidth = Math.max(0, Math.min(contentWidth, (g.completionPct / 100) * contentWidth));
    if (barFillWidth > 0) {
      doc.setFillColor(...(g.completionPct === 100 ? EMERALD : GOLD));
      doc.roundedRect(marginX, y, barFillWidth, 7, 1.5, 1.5, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...INK);
    doc.text(
      `${g.completionPct}% (${g.completedToday}/${g.totalHabits})`,
      marginX + contentWidth - 2,
      y + 4.8,
      { align: 'right' }
    );
    y += 12;

    if (g.habits.length === 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(
        isEn ? 'No daily habits configured.' : 'Aucun objectif quotidien configuré.',
        marginX,
        y
      );
      y += 7;
    } else {
      for (const habit of g.habits) {
        ensureSpace(8);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...(habit.completedToday ? EMERALD : INK));
        const statusMark = habit.completedToday ? '[OK]' : '[  ]';
        const titleLine = sanitizePdfText(`${statusMark} ${habit.pdfTitle || habit.title}`);
        doc.text(titleLine.slice(0, 76), marginX, y);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(...MUTED);
        const progressMeta = sanitizePdfText(
          `${habit.todayCount}/${habit.targetCount}${habit.unit ? ` ${habit.unit}` : ''}  (${habit.category})`
        );
        doc.text(progressMeta, pageWidth - marginX, y, { align: 'right' });

        y += 5.5;
        doc.setDrawColor(...HAIRLINE);
        doc.setLineWidth(0.2);
        doc.line(marginX, y - 1.5, pageWidth - marginX, y - 1.5);
      }
      y += 4;
    }

    // 7-day compact summary line
    ensureSpace(12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...MUTED);
    doc.text(isEn ? 'Last 7 days:' : '7 derniers jours :', marginX, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(...INK);
    const weekSummary = g.last7Days
      .map((d) => `${d.dateKey.slice(5)}: ${d.completionPct}%`)
      .join('   |   ');
    doc.text(weekSummary, marginX, y);
    y += 10;
  }

  // --- SECTION 2: QUIZ PERFORMANCE ---
  if (payload.quizPerformance) {
    const q = payload.quizPerformance;
    drawSectionHeading(
      isEn ? '2. Quiz Scores & Mastery' : '2. Scores de Quiz & Progression',
      isEn
        ? `Quizzes: ${q.totalAttempts}  |  Correct: ${q.totalCorrect}/${q.totalQuestions} (${q.averageAccuracy}%)  |  Best: ${q.bestAccuracy}%  |  Points: ${q.estimatedPoints} pts`
        : `Quiz terminés : ${q.totalAttempts}  |  Bonnes réponses : ${q.totalCorrect}/${q.totalQuestions} (${q.averageAccuracy}%)  |  Record : ${q.bestAccuracy}%  |  Points : ${q.estimatedPoints} pts`
    );

    if (q.totalAttempts === 0) {
      ensureSpace(10);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(
        isEn
          ? 'No completed quiz attempts recorded locally yet.'
          : 'Aucun quiz complété enregistré localement pour le moment.',
        marginX,
        y
      );
      y += 9;
    } else {
      // Category Breakdown
      if (q.categoryBreakdown.length > 0) {
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...INK);
        doc.text(isEn ? 'Performance by Category' : 'Performance par catégorie', marginX, y);
        y += 5;

        for (const cat of q.categoryBreakdown) {
          ensureSpace(7);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(...INK);
          doc.text(sanitizePdfText(cat.pdfLabel || cat.label), marginX + 2, y);
          doc.setTextColor(...MUTED);
          doc.text(
            `${cat.attempts} quiz  |  ${cat.correctAnswers}/${cat.totalQuestions}  (${cat.accuracy}%)`,
            pageWidth - marginX,
            y,
            { align: 'right' }
          );
          y += 5;
        }
        y += 3;
      }

      // Recent Sessions Table
      if (q.recentSessions.length > 0) {
        ensureSpace(12);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...INK);
        doc.text(
          isEn ? 'Recent Quiz Sessions' : 'Historique récent des sessions',
          marginX,
          y
        );
        y += 5.5;

        for (const session of q.recentSessions.slice(0, 15)) {
          ensureSpace(7.5);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(...INK);
          const label = sanitizePdfText(
            `${session.pdfQuizName || session.quizName} (${session.category})`
          );
          doc.text(label.slice(0, 68), marginX, y);

          doc.setFont('helvetica', 'bold');
          doc.setTextColor(...EMERALD);
          doc.text(
            `${session.correctAnswers}/${session.totalQuestions} (${session.accuracy}%)`,
            pageWidth - marginX - 32,
            y,
            { align: 'right' }
          );

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(7.5);
          doc.setTextColor(...MUTED);
          doc.text(sanitizePdfText(session.date).slice(0, 18), pageWidth - marginX, y, {
            align: 'right',
          });

          y += 5.2;
          doc.setDrawColor(...HAIRLINE);
          doc.setLineWidth(0.18);
          doc.line(marginX, y - 1.5, pageWidth - marginX, y - 1.5);
        }
        y += 6;
      }
    }
  }

  // --- SECTION 3: SAVED FAVORITES ---
  if (payload.favorites) {
    const f = payload.favorites;
    drawSectionHeading(
      isEn ? '3. Saved Favorites' : '3. Contenus Favoris Sauvegardés',
      isEn
        ? `Total: ${f.totalItems}  |  Videos: ${f.videosCount}  |  Ebooks: ${f.ebooksCount}  |  Quran Surahs: ${f.surahsCount}`
        : `Total : ${f.totalItems}  |  Vidéos : ${f.videosCount}  |  Ebooks : ${f.ebooksCount}  |  Sourates : ${f.surahsCount}`
    );

    if (f.totalItems === 0) {
      ensureSpace(10);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(
        isEn
          ? 'No favorite videos, ebooks, or surahs saved yet.'
          : 'Aucune vidéo, ebook ou sourate enregistré en favori.',
        marginX,
        y
      );
      y += 8;
    } else {
      // Favorite Videos
      if (f.videos.length > 0) {
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...INK);
        doc.text(
          isEn ? `Favorite Videos (${f.videos.length})` : `Vidéos favorites (${f.videos.length})`,
          marginX,
          y
        );
        y += 5;

        for (const vid of f.videos) {
          ensureSpace(7);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(...INK);
          doc.text(`- ${sanitizePdfText(vid.pdfTitle || vid.title).slice(0, 72)}`, marginX + 2, y);
          doc.setTextColor(...MUTED);
          doc.text(sanitizePdfText(`${vid.category} | ${vid.duration}`), pageWidth - marginX, y, {
            align: 'right',
          });
          y += 5;
        }
        y += 3;
      }

      // Favorite Ebooks
      if (f.ebooks.length > 0) {
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...INK);
        doc.text(
          isEn ? `Favorite Ebooks (${f.ebooks.length})` : `Ebooks favoris (${f.ebooks.length})`,
          marginX,
          y
        );
        y += 5;

        for (const book of f.ebooks) {
          ensureSpace(7);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(...INK);
          doc.text(
            `- ${sanitizePdfText(book.pdfTitle || book.title).slice(0, 68)}`,
            marginX + 2,
            y
          );
          doc.setTextColor(...MUTED);
          const priceLabel = book.isFree
            ? isEn
              ? 'Free'
              : 'Gratuit'
            : `${book.priceEur ?? 0} EUR`;
          doc.text(sanitizePdfText(`${book.author} | ${priceLabel}`), pageWidth - marginX, y, {
            align: 'right',
          });
          y += 5;
        }
        y += 3;
      }

      // Favorite Quran Surahs
      if (f.surahs.length > 0) {
        ensureSpace(10);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9.5);
        doc.setTextColor(...INK);
        doc.text(
          isEn
            ? `Favorite Quran Surahs (${f.surahs.length})`
            : `Sourates favorites (${f.surahs.length})`,
          marginX,
          y
        );
        y += 5;

        for (const surah of f.surahs) {
          ensureSpace(6.5);
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(8.5);
          doc.setTextColor(...INK);
          const nameLine = isEn
            ? `${surah.number}. ${surah.englishName}`
            : `${surah.number}. ${surah.englishName} (${surah.frenchName})`;
          doc.text(`- ${sanitizePdfText(nameLine)}`, marginX + 2, y);
          doc.setTextColor(...MUTED);
          doc.text(
            `${surah.numberOfAyahs} ${isEn ? 'ayahs' : 'versets'}`,
            pageWidth - marginX,
            y,
            { align: 'right' }
          );
          y += 4.8;
        }
      }
    }
  }

  // --- SECTION 4: SAVED ZAKAT CALCULATIONS ---
  if (payload.zakatCalculations) {
    const z = payload.zakatCalculations;
    drawSectionHeading(
      isEn ? '4. Saved Zakat Calculations' : '4. Historique des Calculs de Zakat',
      isEn
        ? `Saved: ${z.totalSaved}  |  Eligible: ${z.eligibleCount}  |  Marked paid: ${z.paidCount}`
        : `Calculs enregistrés : ${z.totalSaved}  |  Éligibles : ${z.eligibleCount}  |  Acquittés : ${z.paidCount}`
    );

    if (z.records.length === 0) {
      ensureSpace(10);
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(9);
      doc.setTextColor(...MUTED);
      doc.text(
        isEn
          ? 'No Zakat calculations saved yet.'
          : 'Aucun calcul de Zakat enregistré pour le moment.',
        marginX,
        y
      );
      y += 8;
    } else {
      const pdfLocale = isEn ? 'en-US' : 'fr-FR';
      for (const rec of z.records.slice(0, 15)) {
        ensureSpace(13);
        const dateText = new Intl.DateTimeFormat(pdfLocale, {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        }).format(new Date(rec.createdAt));

        const titleText = sanitizePdfText(
          `${dateText}${rec.label ? ` - ${rec.label}` : ''} (${
            rec.nisabStandard === 'gold'
              ? isEn
                ? 'Gold 85g'
                : 'Or 85g'
              : isEn
                ? 'Silver 595g'
                : 'Argent 595g'
          })`
        );

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(...INK);
        doc.text(titleText.slice(0, 70), marginX, y);

        const zakatText = sanitizePdfText(
          `${isEn ? 'Zakat' : 'Zakat'} : ${formatZakatAmount(rec.zakatDue, rec.currency, pdfLocale)}`
        );
        doc.setTextColor(...(rec.isEligible ? EMERALD : MUTED));
        doc.text(zakatText, pageWidth - marginX, y, { align: 'right' });

        y += 4.5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.setTextColor(...MUTED);
        const detailText = sanitizePdfText(
          `${isEn ? 'Net wealth' : 'Patrimoine net'}: ${formatZakatAmount(rec.netWealth, rec.currency, pdfLocale, false)}  |  ${isEn ? 'Nisab' : 'Nissab'}: ${formatZakatAmount(rec.nisabValue, rec.currency, pdfLocale, false)}  |  ${
            rec.status === 'paid'
              ? isEn
                ? 'Paid'
                : 'Acquittée'
              : rec.isEligible
                ? isEn
                  ? 'Due'
                  : 'À verser'
                : isEn
                  ? 'Below Nisab / Hawl'
                  : 'Non exigible'
          }`
        );
        doc.text(detailText, marginX + 2, y);

        y += 5;
        doc.setDrawColor(...HAIRLINE);
        doc.setLineWidth(0.2);
        doc.line(marginX, y - 1.5, pageWidth - marginX, y - 1.5);
      }
      y += 4;
    }
  }

  // --- PAGE FOOTERS ---
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...HAIRLINE);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 13, pageWidth - marginX, pageHeight - 13);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...MUTED);
    doc.text(
      isEn
        ? 'Islam avec Aboubakar - Exported from local browser storage'
        : 'Islam avec Aboubakar - Exporté depuis votre espace personnel local',
      marginX,
      pageHeight - 8.5
    );
    doc.text(`Page ${p} / ${totalPages}`, pageWidth - marginX, pageHeight - 8.5, {
      align: 'right',
    });
  }

  const fileName = buildDownloadFileName(payload.dateKey, 'pdf');
  doc.save(fileName);
  return fileName;
}
