import { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Minus,
  Trash2,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  Download,
} from 'lucide-react';
import { Language } from '../types';
import ExportStatsModal from './ExportStatsModal';
import {
  QuizAttemptRecord,
  QuizTrendPoint,
  QuizCategorySummary,
  QUIZ_STATS_STORAGE_KEY,
  QUIZ_STATS_UPDATED_EVENT,
  loadQuizAttempts,
  clearQuizAttempts,
  computeQuizStats,
} from '../lib/quiz-stats-storage';

interface QuizStatisticsDashboardProps {
  lang: Language;
  onStartQuiz: (mode?: 'standard' | 'kids') => void;
}

type ModeFilter = 'all' | 'standard' | 'kids';
type BarChartView = 'sessions' | 'categories';

const COPY: Record<
  Language,
  {
    title: string;
    subtitleSingular: string;
    subtitlePlural: string;
    correctSuffix: string;
    filterAll: string;
    filterStandard: string;
    filterKids: string;
    resetBtn: string;
    exportBtn: string;
    confirmReset: string;
    cancel: string;
    emptyTitle: string;
    emptyBody: string;
    emptyFilteredTitle: string;
    emptyFilteredBody: string;
    startStandardCta: string;
    startKidsCta: string;
    showAllFilter: string;
    kpiCorrectLabel: string;
    kpiQuestionsSuffix: string;
    kpiAccuracyLabel: string;
    kpiIncorrectSuffix: string;
    kpiTrendLabel: string;
    kpiTrendNeedMore: string;
    kpiTrendSteady: string;
    kpiTrendWindowHint: string;
    kpiAttemptsLabel: string;
    kpiBestPrefix: string;
    trendChartTitle: string;
    trendChartSubtitle: string;
    legendAccuracy: string;
    legendMovingAvg: string;
    legendAvgLine: string;
    answersChartTitle: string;
    answersChartSubtitle: string;
    viewBySession: string;
    viewByCategory: string;
    legendCorrect: string;
    legendIncorrect: string;
    historyTitle: string;
    historySubtitle: string;
    colQuiz: string;
    colCorrect: string;
    colAccuracy: string;
    colTrend: string;
    colDate: string;
    modeStandard: string;
    modeKids: string;
    showMore: string;
    showLess: string;
    tooltipScore: string;
    tooltipAccuracy: string;
    tooltipMovingAvg: string;
    tooltipCorrect: string;
    tooltipIncorrect: string;
    tooltipAttempts: string;
    firstAttempt: string;
  }
> = {
  en: {
    title: 'Quiz Statistics',
    subtitleSingular: 'quiz completed',
    subtitlePlural: 'quizzes completed',
    correctSuffix: 'correct answers',
    filterAll: 'All',
    filterStandard: 'Family & General',
    filterKids: 'Kids Academy',
    resetBtn: 'Reset history',
    exportBtn: 'Export JSON / PDF',
    confirmReset: 'Confirm reset',
    cancel: 'Cancel',
    emptyTitle: 'No quiz performance data yet',
    emptyBody:
      'Complete any quiz to visualize your correct answers, topic mastery, and accuracy improvement trends over time.',
    emptyFilteredTitle: 'No completed quizzes in this category',
    emptyFilteredBody:
      'Switch filters or complete a quiz in this mode to start tracking your progress here.',
    startStandardCta: 'Start a General Quiz',
    startKidsCta: 'Open Kids Academy',
    showAllFilter: 'Show all quizzes',
    kpiCorrectLabel: 'Correct Answers',
    kpiQuestionsSuffix: 'questions answered',
    kpiAccuracyLabel: 'Overall Accuracy',
    kpiIncorrectSuffix: 'incorrect',
    kpiTrendLabel: 'Improvement Trend',
    kpiTrendNeedMore: 'Complete 2+ quizzes to track trend',
    kpiTrendSteady: 'Steady performance',
    kpiTrendWindowHint: 'Recent vs. earlier average',
    kpiAttemptsLabel: 'Quizzes Completed',
    kpiBestPrefix: 'Best score',
    trendChartTitle: 'Improvement Trend Over Time',
    trendChartSubtitle: 'Accuracy percentage per session with 3-quiz moving average',
    legendAccuracy: 'Session accuracy',
    legendMovingAvg: '3-quiz trend',
    legendAvgLine: 'Overall avg',
    answersChartTitle: 'Correct Answers Distribution',
    answersChartSubtitle: 'Correct vs. incorrect answers across sessions or categories',
    viewBySession: 'By Session',
    viewByCategory: 'By Category',
    legendCorrect: 'Correct',
    legendIncorrect: 'Incorrect',
    historyTitle: 'Recent Quiz Sessions',
    historySubtitle: 'Chronological log of completed quizzes stored locally',
    colQuiz: 'Quiz & Category',
    colCorrect: 'Correct',
    colAccuracy: 'Accuracy',
    colTrend: 'Change',
    colDate: 'Date',
    modeStandard: 'General',
    modeKids: 'Kids',
    showMore: 'Show all',
    showLess: 'Show less',
    tooltipScore: 'Score',
    tooltipAccuracy: 'Accuracy',
    tooltipMovingAvg: '3-quiz trend',
    tooltipCorrect: 'Correct',
    tooltipIncorrect: 'Incorrect',
    tooltipAttempts: 'Sessions',
    firstAttempt: 'Baseline',
  },
  fr: {
    title: 'Statistiques des Quiz',
    subtitleSingular: 'quiz complété',
    subtitlePlural: 'quiz complétés',
    correctSuffix: 'bonnes réponses',
    filterAll: 'Tous',
    filterStandard: 'Général & Famille',
    filterKids: 'Espace Enfants',
    resetBtn: 'Réinitialiser',
    exportBtn: 'Exporter JSON / PDF',
    confirmReset: 'Confirmer',
    cancel: 'Annuler',
    emptyTitle: 'Aucune statistique enregistrée',
    emptyBody:
      'Terminez un quiz pour visualiser vos bonnes réponses, votre précision par thème et votre courbe de progression dans le temps.',
    emptyFilteredTitle: 'Aucun quiz complété dans ce filtre',
    emptyFilteredBody:
      'Changez de filtre ou terminez un quiz dans ce mode pour suivre votre évolution ici.',
    startStandardCta: 'Commencer un Quiz',
    startKidsCta: "Ouvrir l'Espace Enfants",
    showAllFilter: 'Afficher tous les quiz',
    kpiCorrectLabel: 'Bonnes Réponses',
    kpiQuestionsSuffix: 'questions répondues',
    kpiAccuracyLabel: 'Précision Globale',
    kpiIncorrectSuffix: 'erreurs',
    kpiTrendLabel: 'Tendance de Progression',
    kpiTrendNeedMore: 'Complétez 2 quiz ou plus pour mesurer',
    kpiTrendSteady: 'Performance stable',
    kpiTrendWindowHint: 'Moyenne récente vs initiale',
    kpiAttemptsLabel: 'Quiz Complétés',
    kpiBestPrefix: 'Meilleur score',
    trendChartTitle: 'Progression dans le Temps',
    trendChartSubtitle: 'Pourcentage de réussite par session avec moyenne glissante sur 3 quiz',
    legendAccuracy: 'Précision',
    legendMovingAvg: 'Tendance (3 quiz)',
    legendAvgLine: 'Moyenne globale',
    answersChartTitle: 'Répartition des Bonnes Réponses',
    answersChartSubtitle: 'Comparaison des réponses correctes et incorrectes par session ou thème',
    viewBySession: 'Par Session',
    viewByCategory: 'Par Thème',
    legendCorrect: 'Correctes',
    legendIncorrect: 'Incorrectes',
    historyTitle: 'Sessions Récentes',
    historySubtitle: 'Historique local de vos quiz terminés',
    colQuiz: 'Quiz & Thème',
    colCorrect: 'Correctes',
    colAccuracy: 'Précision',
    colTrend: 'Évolution',
    colDate: 'Date',
    modeStandard: 'Général',
    modeKids: 'Enfants',
    showMore: 'Tout afficher',
    showLess: 'Réduire',
    tooltipScore: 'Score',
    tooltipAccuracy: 'Précision',
    tooltipMovingAvg: 'Tendance (3 quiz)',
    tooltipCorrect: 'Correctes',
    tooltipIncorrect: 'Incorrectes',
    tooltipAttempts: 'Sessions',
    firstAttempt: 'Référence',
  },
  ar: {
    title: 'إحصائيات المسابقات',
    subtitleSingular: 'مسابقة مكتملة',
    subtitlePlural: 'مسابقات مكتملة',
    correctSuffix: 'إجابة صحيحة',
    filterAll: 'الكل',
    filterStandard: 'عامة للعائلة',
    filterKids: 'واحة الأطفال',
    resetBtn: 'مسح السجل',
    exportBtn: 'تصدير JSON / PDF',
    confirmReset: 'تأكيد المسح',
    cancel: 'إلغاء',
    emptyTitle: 'لا توجد بيانات أداء بعد',
    emptyBody:
      'أكمل أي مسابقة لعرض عدد إجاباتك الصحيحة، وإتقانك للمواضيع، ومنحنى تطور مستواك عبر الزمن.',
    emptyFilteredTitle: 'لا توجد مسابقات مكتملة في هذا القسم',
    emptyFilteredBody:
      'بدّل الفلتر أو أكمل مسابقة في هذا الوضع لبدء تتبع تقدمك هنا.',
    startStandardCta: 'ابدأ مسابقة عامة',
    startKidsCta: 'افتح واحة الأطفال',
    showAllFilter: 'عرض جميع المسابقات',
    kpiCorrectLabel: 'الإجابات الصحيحة',
    kpiQuestionsSuffix: 'سؤال مُجاب',
    kpiAccuracyLabel: 'الدقة الإجمالية',
    kpiIncorrectSuffix: 'إجابات خاطئة',
    kpiTrendLabel: 'مؤشر التحسّن',
    kpiTrendNeedMore: 'أكمل مسابقتين على الأقل للقياس',
    kpiTrendSteady: 'أداء مستقر',
    kpiTrendWindowHint: 'مقارنة الأداء الأخير بالسابق',
    kpiAttemptsLabel: 'المسابقات المكتملة',
    kpiBestPrefix: 'أعلى نتيجة',
    trendChartTitle: 'منحنى التحسّن عبر الزمن',
    trendChartSubtitle: 'نسبة الدقة في كل جلسة مع المتوسط المتحرك لآخر 3 مسابقات',
    legendAccuracy: 'دقة الجلسة',
    legendMovingAvg: 'منحنى التطور',
    legendAvgLine: 'المتوسط العام',
    answersChartTitle: 'توزيع الإجابات الصحيحة',
    answersChartSubtitle: 'مقارنة الإجابات الصحيحة والخاطئة حسب الجلسة أو الموضوع',
    viewBySession: 'حسب الجلسة',
    viewByCategory: 'حسب الموضوع',
    legendCorrect: 'صحيحة',
    legendIncorrect: 'خاطئة',
    historyTitle: 'آخر جلسات المسابقات',
    historySubtitle: 'سجل محفوظ محلياً لنتائجك المكتملة',
    colQuiz: 'المسابقة والموضوع',
    colCorrect: 'الصحيحة',
    colAccuracy: 'الدقة',
    colTrend: 'التغيّر',
    colDate: 'التاريخ',
    modeStandard: 'عامة',
    modeKids: 'أطفال',
    showMore: 'عرض الكل',
    showLess: 'عرض أقل',
    tooltipScore: 'النتيجة',
    tooltipAccuracy: 'الدقة',
    tooltipMovingAvg: 'منحنى التطور',
    tooltipCorrect: 'صحيحة',
    tooltipIncorrect: 'خاطئة',
    tooltipAttempts: 'الجلسات',
    firstAttempt: 'الأساس',
  },
};

interface CustomTooltipPayloadItem<T> {
  payload: T;
}

interface TrendTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem<QuizTrendPoint>[];
  copy: (typeof COPY)[Language];
  isAr: boolean;
}

function TrendTooltip({ active, payload, copy, isAr }: TrendTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0].payload;

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="bg-ink text-white border border-gold-main/30 rounded-xl px-3.5 py-2.5 shadow-lg text-xs max-w-[240px]"
    >
      <p className="font-serif font-bold text-gold-light truncate">{point.quizName}</p>
      <p className="text-[11px] text-white/65 mt-0.5">{point.fullDate}</p>
      <div className="mt-2 pt-2 border-t border-white/10 space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/75 font-sans">{copy.tooltipScore}</span>
          <span className="font-bold text-white">
            {point.correctAnswers} / {point.totalQuestions}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/75 font-sans">{copy.tooltipAccuracy}</span>
          <span className="font-bold text-emerald-300">{point.accuracy}%</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/75 font-sans">{copy.tooltipMovingAvg}</span>
          <span className="font-bold text-gold-light">{point.movingAverage}%</span>
        </div>
      </div>
    </div>
  );
}

interface BarTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem<QuizTrendPoint | QuizCategorySummary>[];
  view: BarChartView;
  copy: (typeof COPY)[Language];
  isAr: boolean;
}

function AnswersBarTooltip({ active, payload, view, copy, isAr }: BarTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;

  if (view === 'categories') {
    const cat = item as QuizCategorySummary;
    return (
      <div
        dir={isAr ? 'rtl' : 'ltr'}
        className="bg-ink text-white border border-gold-main/30 rounded-xl px-3.5 py-2.5 shadow-lg text-xs min-w-[180px]"
      >
        <p className="font-serif font-bold text-gold-light">{cat.label}</p>
        <p className="text-[11px] text-white/65 mt-0.5 font-mono tabular-nums">
          {cat.attempts} {copy.tooltipAttempts}
        </p>
        <div className="mt-2 pt-2 border-t border-white/10 space-y-1 font-mono tabular-nums">
          <div className="flex items-center justify-between gap-4">
            <span className="text-white/75 font-sans">{copy.tooltipCorrect}</span>
            <span className="font-bold text-emerald-300">{cat.correctAnswers}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-white/75 font-sans">{copy.tooltipIncorrect}</span>
            <span className="font-bold text-white/80">{cat.incorrectAnswers}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-white/75 font-sans">{copy.tooltipAccuracy}</span>
            <span className="font-bold text-gold-light">{cat.accuracy}%</span>
          </div>
        </div>
      </div>
    );
  }

  const session = item as QuizTrendPoint;
  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="bg-ink text-white border border-gold-main/30 rounded-xl px-3.5 py-2.5 shadow-lg text-xs max-w-[240px]"
    >
      <p className="font-serif font-bold text-gold-light truncate">{session.quizName}</p>
      <p className="text-[11px] text-white/65 mt-0.5">{session.fullDate}</p>
      <div className="mt-2 pt-2 border-t border-white/10 space-y-1 font-mono tabular-nums">
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/75 font-sans">{copy.tooltipCorrect}</span>
          <span className="font-bold text-emerald-300">{session.correctAnswers}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/75 font-sans">{copy.tooltipIncorrect}</span>
          <span className="font-bold text-white/80">{session.incorrectAnswers}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-white/75 font-sans">{copy.tooltipAccuracy}</span>
          <span className="font-bold text-gold-light">{session.accuracy}%</span>
        </div>
      </div>
    </div>
  );
}

export default function QuizStatisticsDashboard({
  lang,
  onStartQuiz,
}: QuizStatisticsDashboardProps) {
  const isAr = lang === 'ar';
  const copy = COPY[lang];

  const [attempts, setAttempts] = useState<QuizAttemptRecord[]>(() => loadQuizAttempts());
  const [modeFilter, setModeFilter] = useState<ModeFilter>('all');
  const [barView, setBarView] = useState<BarChartView>('sessions');
  const [confirmReset, setConfirmReset] = useState(false);
  const [showAllRows, setShowAllRows] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);

  useEffect(() => {
    const sync = () => setAttempts(loadQuizAttempts());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === QUIZ_STATS_STORAGE_KEY || event.key === null) {
        sync();
      }
    };

    window.addEventListener(QUIZ_STATS_UPDATED_EVENT, sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(QUIZ_STATS_UPDATED_EVENT, sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const filteredAttempts = useMemo(() => {
    if (modeFilter === 'all') return attempts;
    return attempts.filter((a) => a.mode === modeFilter);
  }, [attempts, modeFilter]);

  const stats = useMemo(
    () => computeQuizStats(filteredAttempts, lang),
    [filteredAttempts, lang]
  );

  // Recent 12 sessions for bar readability
  const recentSessionBars = useMemo(
    () => stats.trendSeries.slice(-12),
    [stats.trendSeries]
  );

  // History rows ordered newest first
  const reversedHistory = useMemo(
    () => [...stats.trendSeries].reverse(),
    [stats.trendSeries]
  );

  const visibleHistory = showAllRows ? reversedHistory : reversedHistory.slice(0, 8);

  const handleConfirmReset = () => {
    clearQuizAttempts();
    setConfirmReset(false);
    setModeFilter('all');
  };

  const hasAnyAttempts = attempts.length > 0;
  const hasFilteredAttempts = stats.totalAttempts > 0;

  return (
    <div className="space-y-6 font-sans" dir={isAr ? 'rtl' : 'ltr'}>
      {/* TOP CONTROL HEADER */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-[#E6DFD0]">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-ink tracking-tight">
            {copy.title}
          </h2>
          <p className="text-xs sm:text-sm text-text-sec mt-1 font-mono tabular-nums">
            {stats.totalAttempts}{' '}
            <span className="font-sans">
              {stats.totalAttempts === 1 ? copy.subtitleSingular : copy.subtitlePlural}
            </span>
            {stats.totalAttempts > 0 && (
              <>
                {' · '}
                {stats.totalCorrect}{' '}
                <span className="font-sans">{copy.correctSuffix}</span>
              </>
            )}
          </p>
        </div>

        {/* Mode Filter Segmented Control + Two-Step Clear */}
        <div className="flex flex-wrap items-center gap-3">
          <div
            role="tablist"
            aria-label={copy.title}
            className="inline-flex items-center p-1 bg-white border border-[#E6DFD0] rounded-xl"
          >
            {(
              [
                { id: 'all', label: copy.filterAll },
                { id: 'standard', label: copy.filterStandard },
                { id: 'kids', label: copy.filterKids },
              ] as const
            ).map((tab) => {
              const active = modeFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setModeFilter(tab.id);
                    setShowAllRows(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-ink text-gold-light'
                      : 'text-text-sec hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-white border border-[#E6DFD0] hover:border-gold-main text-xs font-semibold text-ink whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-gold-dark" />
            <span>{copy.exportBtn}</span>
          </button>

          {hasAnyAttempts && (
            <div className="flex items-center gap-1.5">
              {confirmReset ? (
                <>
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="px-3 py-2 rounded-xl bg-red-urge text-white text-xs font-semibold whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    {copy.confirmReset}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3 py-2 rounded-xl bg-white border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-ink whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copy.cancel}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-[#E6DFD0] text-xs font-semibold text-text-sec hover:text-red-urge hover:border-red-urge/30 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{copy.resetBtn}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* EMPTY STATE */}
      {!hasFilteredAttempts ? (
        <div className="bg-white border border-[#E6DFD0] rounded-2xl px-6 py-14 sm:py-16 text-center max-w-2xl mx-auto">
          <div className="w-12 h-12 rounded-xl bg-cream-main border border-[#E6DFD0] flex items-center justify-center mx-auto mb-4 text-emerald-main">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h3 className="text-xl font-serif font-bold text-ink">
            {hasAnyAttempts ? copy.emptyFilteredTitle : copy.emptyTitle}
          </h3>
          <p className="text-sm text-text-sec mt-2 max-w-md mx-auto leading-relaxed">
            {hasAnyAttempts ? copy.emptyFilteredBody : copy.emptyBody}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
            {hasAnyAttempts ? (
              <button
                type="button"
                onClick={() => setModeFilter('all')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ink text-gold-light text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{copy.showAllFilter}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onStartQuiz('standard')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{copy.startStandardCta}</span>
                  <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={() => onStartQuiz('kids')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white border border-[#E6DFD0] hover:border-gold-main text-ink text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>{copy.startKidsCta}</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* 4-COLUMN KPI SUMMARY STRIP (Single Flat Surface) */}
          <section
            aria-label="Key Performance Metrics"
            className="bg-white border border-[#E6DFD0] rounded-2xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EDE7DA]"
          >
            {/* 1. Correct Answers */}
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-text-sec">{copy.kpiCorrectLabel}</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold tabular-nums text-emerald-main tracking-tight">
                  {stats.totalCorrect}
                </span>
                <span className="text-xs font-mono tabular-nums text-text-sec">
                  / {stats.totalQuestions}
                </span>
              </div>
              <p className="text-xs text-text-sec mt-1.5">
                {stats.totalQuestions} {copy.kpiQuestionsSuffix}
              </p>
            </div>

            {/* 2. Overall Accuracy */}
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-text-sec">{copy.kpiAccuracyLabel}</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold tabular-nums text-ink tracking-tight">
                  {stats.averageAccuracy}%
                </span>
              </div>
              <p className="text-xs text-text-sec mt-1.5 font-mono tabular-nums">
                {stats.totalIncorrect}{' '}
                <span className="font-sans">{copy.kpiIncorrectSuffix}</span>
              </p>
            </div>

            {/* 3. Improvement Trend */}
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-text-sec">{copy.kpiTrendLabel}</p>
              {stats.improvementDelta === null ? (
                <>
                  <div className="mt-2 flex items-center gap-1.5 text-text-sec">
                    <Minus className="w-5 h-5" />
                    <span className="text-2xl font-mono font-bold tabular-nums">—</span>
                  </div>
                  <p className="text-xs text-text-sec mt-1.5">{copy.kpiTrendNeedMore}</p>
                </>
              ) : (
                <>
                  <div
                    className={`mt-2 flex items-center gap-1.5 ${
                      stats.improvementDelta > 0
                        ? 'text-emerald-main'
                        : stats.improvementDelta < 0
                          ? 'text-red-urge'
                          : 'text-ink'
                    }`}
                  >
                    {stats.improvementDelta > 0 ? (
                      <TrendingUp className="w-5 h-5 shrink-0" />
                    ) : stats.improvementDelta < 0 ? (
                      <TrendingDown className="w-5 h-5 shrink-0" />
                    ) : (
                      <Minus className="w-5 h-5 shrink-0" />
                    )}
                    <span className="text-3xl font-mono font-bold tabular-nums tracking-tight">
                      {stats.improvementDelta > 0 ? `+${stats.improvementDelta}%` : `${stats.improvementDelta}%`}
                    </span>
                  </div>
                  <p className="text-xs text-text-sec mt-1.5">
                    {stats.improvementDelta === 0
                      ? copy.kpiTrendSteady
                      : `${copy.kpiTrendWindowHint} (${stats.earlierWindowAvg}% → ${stats.recentWindowAvg}%)`}
                  </p>
                </>
              )}
            </div>

            {/* 4. Completed Quizzes & Best */}
            <div className="p-5 sm:p-6">
              <p className="text-xs font-medium text-text-sec">{copy.kpiAttemptsLabel}</p>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="text-3xl font-mono font-bold tabular-nums text-ink tracking-tight">
                  {stats.totalAttempts}
                </span>
              </div>
              <p className="text-xs text-text-sec mt-1.5">
                {copy.kpiBestPrefix}:{' '}
                <span className="font-mono font-semibold tabular-nums text-gold-dark">
                  {stats.bestAccuracy}%
                </span>
              </p>
            </div>
          </section>

          {/* 2-COLUMN RECHARTS VISUALIZATION GRID */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* CHART 1: IMPROVEMENT TREND OVER TIME */}
            <div className="bg-white border border-[#E6DFD0] rounded-2xl p-5 sm:p-6 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 mb-5">
                <div>
                  <h3 className="text-base font-serif font-bold text-ink">
                    {copy.trendChartTitle}
                  </h3>
                  <p className="text-xs text-text-sec mt-0.5">{copy.trendChartSubtitle}</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-text-sec shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-emerald-main inline-block" />
                    {copy.legendAccuracy}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-0.5 bg-gold-main inline-block" />
                    {copy.legendMovingAvg}
                  </span>
                </div>
              </div>

              <div dir="ltr" className="w-full h-[270px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart
                    data={stats.trendSeries}
                    margin={{ top: 10, right: 12, left: -16, bottom: 4 }}
                  >
                    <defs>
                      <linearGradient id="quizAccuracyFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#1B4332" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#1B4332" stopOpacity={0.01} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#EFE9DC"
                    />
                    <XAxis
                      dataKey="attemptLabel"
                      tick={{ fill: '#7C6F5B', fontSize: 11 }}
                      axisLine={{ stroke: '#E6DFD0' }}
                      tickLine={false}
                    />
                    <YAxis
                      domain={[0, 100]}
                      ticks={[0, 25, 50, 75, 100]}
                      tickFormatter={(val: number) => `${val}%`}
                      tick={{ fill: '#7C6F5B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<TrendTooltip copy={copy} isAr={isAr} />}
                      cursor={{ stroke: '#C9A84C', strokeWidth: 1, strokeDasharray: '4 4' }}
                    />
                    <ReferenceLine
                      y={stats.averageAccuracy}
                      stroke="#7C6F5B"
                      strokeDasharray="4 4"
                      strokeOpacity={0.6}
                    />
                    <Area
                      type="monotone"
                      dataKey="accuracy"
                      name={copy.legendAccuracy}
                      stroke="#1B4332"
                      strokeWidth={2.25}
                      fill="url(#quizAccuracyFill)"
                      dot={{ r: 3.5, fill: '#1B4332', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                      activeDot={{ r: 5.5, fill: '#1B4332', stroke: '#C9A84C', strokeWidth: 2 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="movingAverage"
                      name={copy.legendMovingAvg}
                      stroke="#C9A84C"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                      dot={false}
                      activeDot={{ r: 4, fill: '#C9A84C' }}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* CHART 2: CORRECT ANSWERS BAR CHART (BY SESSION OR CATEGORY) */}
            <div className="bg-white border border-[#E6DFD0] rounded-2xl p-5 sm:p-6 flex flex-col">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-5">
                <div>
                  <h3 className="text-base font-serif font-bold text-ink">
                    {copy.answersChartTitle}
                  </h3>
                  <p className="text-xs text-text-sec mt-0.5">{copy.answersChartSubtitle}</p>
                </div>

                {/* Chart View Switcher */}
                <div className="inline-flex items-center p-0.5 bg-cream-main border border-[#E6DFD0] rounded-lg shrink-0 self-start">
                  <button
                    type="button"
                    onClick={() => setBarView('sessions')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      barView === 'sessions'
                        ? 'bg-white text-ink shadow-xs'
                        : 'text-text-sec hover:text-ink'
                    }`}
                  >
                    {copy.viewBySession}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBarView('categories')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      barView === 'categories'
                        ? 'bg-white text-ink shadow-xs'
                        : 'text-text-sec hover:text-ink'
                    }`}
                  >
                    {copy.viewByCategory}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-4 text-[11px] text-text-sec mb-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-main inline-block" />
                  {copy.legendCorrect}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#E2D6BE] inline-block" />
                  {copy.legendIncorrect}
                </span>
              </div>

              <div dir="ltr" className="w-full h-[242px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={barView === 'sessions' ? recentSessionBars : stats.categoryBreakdown}
                    margin={{ top: 6, right: 10, left: -18, bottom: 4 }}
                    barCategoryGap="26%"
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#EFE9DC"
                    />
                    <XAxis
                      dataKey={barView === 'sessions' ? 'attemptLabel' : 'label'}
                      tick={{ fill: '#7C6F5B', fontSize: 11 }}
                      axisLine={{ stroke: '#E6DFD0' }}
                      tickLine={false}
                      interval={0}
                      tickFormatter={(value: string) =>
                        value.length > 14 ? `${value.slice(0, 12)}…` : value
                      }
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: '#7C6F5B', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={
                        <AnswersBarTooltip view={barView} copy={copy} isAr={isAr} />
                      }
                      cursor={{ fill: 'rgba(201, 168, 76, 0.08)' }}
                    />
                    <Bar
                      dataKey="correctAnswers"
                      name={copy.legendCorrect}
                      stackId="answers"
                      fill="#1B4332"
                      radius={[0, 0, 4, 4]}
                      maxBarSize={42}
                    />
                    <Bar
                      dataKey="incorrectAnswers"
                      name={copy.legendIncorrect}
                      stackId="answers"
                      fill="#E2D6BE"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={42}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* RECENT QUIZ SESSIONS TABLE */}
          <section className="bg-white border border-[#E6DFD0] rounded-2xl overflow-hidden">
            <div className="px-5 sm:px-6 py-4 border-b border-[#EDE7DA] flex items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-serif font-bold text-ink">
                  {copy.historyTitle}
                </h3>
                <p className="text-xs text-text-sec mt-0.5">{copy.historySubtitle}</p>
              </div>
              {reversedHistory.length > 8 && (
                <button
                  type="button"
                  onClick={() => setShowAllRows((prev) => !prev)}
                  className="text-xs font-semibold text-emerald-main hover:text-emerald-med whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {showAllRows
                    ? copy.showLess
                    : `${copy.showMore} (${reversedHistory.length})`}
                </button>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-[#EDE7DA] bg-cream-main/50 text-[11px] font-semibold uppercase tracking-wider text-text-sec">
                    <th className={`py-3 px-5 sm:px-6 ${isAr ? 'text-right' : 'text-left'}`}>
                      {copy.colQuiz}
                    </th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colCorrect}</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colAccuracy}</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colTrend}</th>
                    <th className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">{copy.colDate}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F2ECE0]">
                  {visibleHistory.map((row) => {
                    const isPositive = row.deltaFromPrev !== null && row.deltaFromPrev > 0;
                    const isNegative = row.deltaFromPrev !== null && row.deltaFromPrev < 0;

                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-cream-main/40 transition-colors"
                      >
                        <td className="py-3 px-5 sm:px-6">
                          <div className="font-medium text-ink leading-snug">
                            {row.quizName}
                          </div>
                          <div className="text-xs text-text-sec mt-0.5">
                            {row.categoryLabel} ·{' '}
                            {row.mode === 'kids' ? copy.modeKids : copy.modeStandard}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-semibold text-ink">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-main" />
                            {row.correctAnswers}/{row.totalQuestions}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-ink">
                          {row.accuracy}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                          {row.deltaFromPrev === null ? (
                            <span className="text-text-sec font-sans">{copy.firstAttempt}</span>
                          ) : (
                            <span
                              className={`inline-flex items-center gap-0.5 font-semibold ${
                                isPositive
                                  ? 'text-emerald-main'
                                  : isNegative
                                    ? 'text-red-urge'
                                    : 'text-text-sec'
                              }`}
                            >
                              {isPositive ? (
                                <TrendingUp className="w-3.5 h-3.5" />
                              ) : isNegative ? (
                                <TrendingDown className="w-3.5 h-3.5" />
                              ) : (
                                <Minus className="w-3.5 h-3.5" />
                              )}
                              {isPositive ? `+${row.deltaFromPrev}%` : `${row.deltaFromPrev}%`}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-5 sm:px-6 text-right font-mono text-xs tabular-nums text-text-sec whitespace-nowrap">
                          {row.shortDate}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      <ExportStatsModal
        isOpen={showExportModal}
        onClose={() => setShowExportModal(false)}
        lang={lang}
      />
    </div>
  );
}
