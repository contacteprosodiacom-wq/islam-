import { useState, useEffect, useMemo, FormEvent } from 'react';
import {
  Trophy,
  Medal,
  Crown,
  Search,
  Flame,
  ArrowRight,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { Language } from '../types';
import {
  QuizAttemptRecord,
  QUIZ_STATS_STORAGE_KEY,
  QUIZ_STATS_UPDATED_EVENT,
  loadQuizAttempts,
} from '../lib/quiz-stats-storage';
import {
  LeaderboardTimeframe,
  LeaderboardScope,
  LeaderboardUserProfile,
  buildGlobalLeaderboard,
  loadLeaderboardProfile,
  saveLeaderboardProfile,
} from '../lib/quiz-leaderboard';

interface QuizLeaderboardProps {
  lang: Language;
  onStartQuiz: (mode?: 'standard' | 'kids') => void;
}

const COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    timeframeAll: string;
    timeframeMonth: string;
    timeframeWeek: string;
    scopeAll: string;
    scopeStandard: string;
    scopeKids: string;
    searchPlaceholder: string;
    yourStandingLabel: string;
    rankOf: string;
    youTag: string;
    editProfile: string;
    namePlaceholder: string;
    cityPlaceholder: string;
    save: string;
    cancel: string;
    ptsUnit: string;
    quizzesUnit: string;
    daysUnit: string;
    topRankBanner: string;
    ptsBehind: string;
    toReach: string;
    playToClimb: string;
    startFirstQuiz: string;
    colRank: string;
    colLearner: string;
    colPoints: string;
    colCorrect: string;
    colAccuracy: string;
    colQuizzes: string;
    colStreak: string;
    noMatchesTitle: string;
    noMatchesSub: string;
    clearSearch: string;
    scoringFormula: string;
  }
> = {
  en: {
    title: 'Global Leaderboard',
    subtitle:
      'Friendly community rankings · Complete quizzes to earn points and climb the board.',
    timeframeAll: 'All Time',
    timeframeMonth: 'This Month',
    timeframeWeek: 'This Week',
    scopeAll: 'All Modes',
    scopeStandard: 'General',
    scopeKids: 'Kids Academy',
    searchPlaceholder: 'Search learner or city…',
    yourStandingLabel: 'Your Current Standing',
    rankOf: 'of',
    youTag: 'You',
    editProfile: 'Edit display name',
    namePlaceholder: 'Display name',
    cityPlaceholder: 'City (optional)',
    save: 'Save',
    cancel: 'Cancel',
    ptsUnit: 'pts',
    quizzesUnit: 'quizzes',
    daysUnit: 'd',
    topRankBanner: 'You hold the #1 spot on the leaderboard!',
    ptsBehind: 'pts needed to overtake',
    toReach: 'for',
    playToClimb: 'Play a Quiz to Climb',
    startFirstQuiz: 'Take Your First Quiz',
    colRank: 'Rank',
    colLearner: 'Learner',
    colPoints: 'Points',
    colCorrect: 'Correct',
    colAccuracy: 'Accuracy',
    colQuizzes: 'Quizzes',
    colStreak: 'Streak',
    noMatchesTitle: 'No learners match your search',
    noMatchesSub: 'Try another name or clear the search filter.',
    clearSearch: 'Clear search',
    scoringFormula: 'Scoring: 100 pts per correct answer · +25 pts per completed quiz · +150 pts perfect bonus',
  },
  fr: {
    title: 'Classement Global',
    subtitle:
      'Classement communautaire amical · Complétez des quiz pour gagner des points et grimper.',
    timeframeAll: 'Général',
    timeframeMonth: 'Ce mois',
    timeframeWeek: 'Cette semaine',
    scopeAll: 'Tous',
    scopeStandard: 'Général',
    scopeKids: 'Enfants',
    searchPlaceholder: 'Rechercher un participant ou une ville…',
    yourStandingLabel: 'Votre Position Actuelle',
    rankOf: 'sur',
    youTag: 'Vous',
    editProfile: 'Modifier le pseudo',
    namePlaceholder: 'Votre prénom ou pseudo',
    cityPlaceholder: 'Ville (optionnel)',
    save: 'Enregistrer',
    cancel: 'Annuler',
    ptsUnit: 'pts',
    quizzesUnit: 'quiz',
    daysUnit: 'j',
    topRankBanner: 'Māshā’Allāh ! Vous occupez la 1re place du classement.',
    ptsBehind: 'pts pour dépasser',
    toReach: 'et atteindre',
    playToClimb: 'Faire un quiz pour grimper',
    startFirstQuiz: 'Faire mon premier quiz',
    colRank: 'Rang',
    colLearner: 'Participant',
    colPoints: 'Points',
    colCorrect: 'Correctes',
    colAccuracy: 'Précision',
    colQuizzes: 'Quiz',
    colStreak: 'Série',
    noMatchesTitle: 'Aucun participant trouvé',
    noMatchesSub: 'Essayez un autre nom ou effacez le filtre de recherche.',
    clearSearch: 'Effacer la recherche',
    scoringFormula: 'Barème : 100 pts par bonne réponse · +25 pts par quiz terminé · +150 pts bonus score parfait',
  },
  ar: {
    title: 'لوحة المتصدرين العالمية',
    subtitle:
      'تنافس أخوي في طلب العلم · أكمل المسابقات لاكتساب النقاط والارتقاء في الترتيب.',
    timeframeAll: 'الكل',
    timeframeMonth: 'هذا الشهر',
    timeframeWeek: 'هذا الأسبوع',
    scopeAll: 'جميع الأقسام',
    scopeStandard: 'عامة',
    scopeKids: 'واحة الأطفال',
    searchPlaceholder: 'ابحث بالاسم أو المدينة…',
    yourStandingLabel: 'ترتيبك الحالي',
    rankOf: 'من',
    youTag: 'أنت',
    editProfile: 'تعديل الاسم',
    namePlaceholder: 'الاسم الظاهر',
    cityPlaceholder: 'المدينة (اختياري)',
    save: 'حفظ',
    cancel: 'إلغاء',
    ptsUnit: 'نقطة',
    quizzesUnit: 'مسابقة',
    daysUnit: 'يوم',
    topRankBanner: 'ما شاء الله! أنت تتصدر المركز الأول حالياً.',
    ptsBehind: 'نقطة لتجاوز',
    toReach: 'والوصول إلى',
    playToClimb: 'العب مسابقة للارتقاء',
    startFirstQuiz: 'ابدأ أول مسابقة',
    colRank: 'الترتيب',
    colLearner: 'المتسابق',
    colPoints: 'النقاط',
    colCorrect: 'الصحيحة',
    colAccuracy: 'الدقة',
    colQuizzes: 'المسابقات',
    colStreak: 'الاستمرارية',
    noMatchesTitle: 'لا توجد نتائج مطابقة للبحث',
    noMatchesSub: 'جرّب اسماً آخر أو امسح نص البحث.',
    clearSearch: 'مسح البحث',
    scoringFormula: 'نظام النقاط: 100 نقطة لكل إجابة صحيحة · +25 نقطة لإكمال المسابقة · +150 نقطة للعلامة الكاملة',
  },
};

export default function QuizLeaderboard({ lang, onStartQuiz }: QuizLeaderboardProps) {
  const isAr = lang === 'ar';
  const copy = COPY[lang];

  const [userAttempts, setUserAttempts] = useState<QuizAttemptRecord[]>(() =>
    loadQuizAttempts()
  );
  const [timeframe, setTimeframe] = useState<LeaderboardTimeframe>('all');
  const [scope, setScope] = useState<LeaderboardScope>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Editable local display profile
  const [profile, setProfile] = useState<LeaderboardUserProfile>(() =>
    loadLeaderboardProfile()
  );
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftCity, setDraftCity] = useState(profile.city);

  useEffect(() => {
    const sync = () => setUserAttempts(loadQuizAttempts());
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

  const leaderboard = useMemo(
    () => buildGlobalLeaderboard(userAttempts, timeframe, scope, profile, lang),
    [userAttempts, timeframe, scope, profile, lang]
  );

  const topThree = leaderboard.entries.slice(0, 3);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return leaderboard.entries;
    return leaderboard.entries.filter(
      (entry) =>
        entry.name.toLowerCase().includes(q) ||
        entry.city.toLowerCase().includes(q) ||
        entry.specialty.toLowerCase().includes(q)
    );
  }, [leaderboard.entries, searchQuery]);

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    const updated: LeaderboardUserProfile = {
      displayName: draftName.trim().slice(0, 40),
      city: draftCity.trim().slice(0, 32),
    };
    setProfile(updated);
    saveLeaderboardProfile(updated);
    setIsEditingProfile(false);
  };

  const formatNumber = (n: number) =>
    n.toLocaleString(lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'en-US' : 'en-US');

  return (
    <div className="space-y-6 font-sans" dir={isAr ? 'rtl' : 'ltr'}>
      {/* TOP HEADER & FILTERS */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-3 border-b border-[#E6DFD0]">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-ink tracking-tight">
            {copy.title}
          </h2>
          <p className="text-xs sm:text-sm text-text-sec mt-1">{copy.subtitle}</p>
        </div>

        {/* Timeframe + Scope Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="tablist"
            aria-label="Timeframe"
            className="inline-flex items-center p-1 bg-white border border-[#E6DFD0] rounded-xl"
          >
            {(
              [
                { id: 'all', label: copy.timeframeAll },
                { id: 'month', label: copy.timeframeMonth },
                { id: 'week', label: copy.timeframeWeek },
              ] as const
            ).map((tab) => {
              const active = timeframe === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTimeframe(tab.id)}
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

          <div
            role="tablist"
            aria-label="Quiz mode"
            className="inline-flex items-center p-1 bg-white border border-[#E6DFD0] rounded-xl"
          >
            {(
              [
                { id: 'all', label: copy.scopeAll },
                { id: 'standard', label: copy.scopeStandard },
                { id: 'kids', label: copy.scopeKids },
              ] as const
            ).map((tab) => {
              const active = scope === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScope(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-main text-white'
                      : 'text-text-sec hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* TOP 3 PODIUM SHOWCASE */}
      <section aria-label="Top 3 Performers" className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
        {topThree.map((entry) => {
          const isFirst = entry.rank === 1;
          const isSecond = entry.rank === 2;

          return (
            <div
              key={entry.id}
              className={`rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-4 border transition-colors ${
                isFirst
                  ? 'bg-ink text-white border-gold-main/40'
                  : 'bg-white text-ink border-[#E6DFD0]'
              }`}
            >
              {/* Rank Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {isFirst ? (
                    <Crown className="w-5 h-5 text-gold-main shrink-0" />
                  ) : isSecond ? (
                    <Medal className="w-5 h-5 text-text-sec shrink-0" />
                  ) : (
                    <Trophy className="w-4 h-4 text-gold-dark shrink-0" />
                  )}
                  <span
                    className={`text-xs font-mono font-bold tabular-nums ${
                      isFirst ? 'text-gold-light' : 'text-text-sec'
                    }`}
                  >
                    #{entry.rank}
                  </span>
                </div>
                <span
                  className={`text-xs font-mono tabular-nums inline-flex items-center gap-1 ${
                    isFirst ? 'text-white/75' : 'text-text-sec'
                  }`}
                >
                  <Flame
                    className={`w-3.5 h-3.5 ${
                      isFirst ? 'text-gold-main' : 'text-gold-dark'
                    }`}
                  />
                  {entry.streakDays}
                  {copy.daysUnit}
                </span>
              </div>

              {/* Learner Identity */}
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center font-serif font-bold text-sm shrink-0 ${
                    isFirst
                      ? 'bg-gold-main text-ink'
                      : entry.isCurrentUser
                        ? 'bg-emerald-main text-white'
                        : 'bg-cream-main text-ink border border-[#E6DFD0]'
                  }`}
                >
                  {entry.initials}
                </div>
                <div className="min-w-0">
                  <p
                    className={`font-serif font-bold text-base truncate ${
                      isFirst ? 'text-white' : 'text-ink'
                    }`}
                  >
                    {entry.name}
                    {entry.isCurrentUser && (
                      <span
                        className={`text-xs font-sans font-semibold ms-1.5 ${
                          isFirst ? 'text-gold-light' : 'text-emerald-main'
                        }`}
                      >
                        ({copy.youTag})
                      </span>
                    )}
                  </p>
                  <p
                    className={`text-xs truncate mt-0.5 ${
                      isFirst ? 'text-white/65' : 'text-text-sec'
                    }`}
                  >
                    {entry.city} · {entry.specialty}
                  </p>
                </div>
              </div>

              {/* Score & Accuracy Footer */}
              <div
                className={`pt-4 border-t flex items-baseline justify-between gap-2 ${
                  isFirst ? 'border-white/12' : 'border-[#F0EAE0]'
                }`}
              >
                <div>
                  <span
                    className={`text-2xl font-mono font-bold tabular-nums tracking-tight ${
                      isFirst ? 'text-gold-light' : 'text-ink'
                    }`}
                  >
                    {formatNumber(entry.points)}
                  </span>
                  <span
                    className={`text-xs ms-1 ${
                      isFirst ? 'text-white/65' : 'text-text-sec'
                    }`}
                  >
                    {copy.ptsUnit}
                  </span>
                </div>

                <div
                  className={`text-xs font-mono tabular-nums ${
                    isFirst ? 'text-white/80' : 'text-text-sec'
                  }`}
                >
                  <span
                    className={`font-semibold ${
                      isFirst ? 'text-emerald-300' : 'text-emerald-main'
                    }`}
                  >
                    {entry.accuracy}%
                  </span>
                  {' · '}
                  {entry.quizzesCompleted}{' '}
                  <span className="font-sans">{copy.quizzesUnit}</span>
                </div>
              </div>
            </div>
          );
        })}
      </section>

      {/* YOUR STANDING & PROFILE CUSTOMIZATION STRIP */}
      <section
        aria-label={copy.yourStandingLabel}
        className="bg-white border border-[#E6DFD0] rounded-2xl p-5 sm:p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Rank & Name */}
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-xl bg-emerald-main text-white font-mono font-bold tabular-nums text-lg flex items-center justify-center shrink-0">
              #{leaderboard.currentUserEntry.rank}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-xs font-medium text-text-sec">
                  {copy.yourStandingLabel}
                </span>
                <span className="text-xs text-text-sec" aria-hidden="true">
                  ·
                </span>
                <span className="text-xs font-mono tabular-nums text-text-sec">
                  #{leaderboard.currentUserEntry.rank} {copy.rankOf}{' '}
                  {leaderboard.entries.length}
                </span>
              </div>

              {isEditingProfile ? (
                <form
                  onSubmit={handleSaveProfile}
                  className="flex flex-wrap items-center gap-2 pt-1"
                >
                  <input
                    type="text"
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    placeholder={copy.namePlaceholder}
                    maxLength={40}
                    className="h-9 px-3 rounded-lg bg-cream-main/60 border border-[#D8CEBC] text-xs text-ink focus:outline-none focus:border-emerald-main"
                  />
                  <input
                    type="text"
                    value={draftCity}
                    onChange={(e) => setDraftCity(e.target.value)}
                    placeholder={copy.cityPlaceholder}
                    maxLength={32}
                    className="h-9 px-3 rounded-lg bg-cream-main/60 border border-[#D8CEBC] text-xs text-ink focus:outline-none focus:border-emerald-main"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-lg bg-emerald-main text-white text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{copy.save}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.displayName);
                      setDraftCity(profile.city);
                      setIsEditingProfile(false);
                    }}
                    className="h-9 px-2.5 rounded-lg border border-[#E6DFD0] text-xs font-medium text-text-sec hover:text-ink inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>{copy.cancel}</span>
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-base font-serif font-bold text-ink">
                    {leaderboard.currentUserEntry.name}
                  </p>
                  <span className="text-xs text-text-sec">
                    {leaderboard.currentUserEntry.city}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setDraftName(profile.displayName);
                      setDraftCity(profile.city);
                      setIsEditingProfile(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-med hover:text-ink transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>{copy.editProfile}</span>
                  </button>
                </div>
              )}

              {/* Friendly competition nudge */}
              <p className="text-xs text-text-sec">
                {leaderboard.nextRankEntry ? (
                  <>
                    <span className="font-mono font-semibold tabular-nums text-emerald-main">
                      {formatNumber(leaderboard.pointsToNextRank)}
                    </span>{' '}
                    {copy.ptsBehind}{' '}
                    <span className="font-medium text-ink">
                      {leaderboard.nextRankEntry.name}
                    </span>{' '}
                    {copy.toReach}{' '}
                    <span className="font-mono font-semibold tabular-nums text-ink">
                      #{leaderboard.nextRankEntry.rank}
                    </span>
                  </>
                ) : (
                  <span className="text-emerald-main font-medium">
                    {copy.topRankBanner}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Right: User Score + Play CTA */}
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="flex items-center gap-5 font-mono tabular-nums">
              <div>
                <p className="text-[11px] font-sans text-text-sec">{copy.colPoints}</p>
                <p className="text-lg font-bold text-ink">
                  {formatNumber(leaderboard.currentUserEntry.points)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-text-sec">{copy.colAccuracy}</p>
                <p className="text-lg font-bold text-emerald-main">
                  {leaderboard.currentUserEntry.accuracy}%
                </p>
              </div>
              <div>
                <p className="text-[11px] font-sans text-text-sec">{copy.colQuizzes}</p>
                <p className="text-lg font-bold text-ink">
                  {leaderboard.currentUserEntry.quizzesCompleted}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onStartQuiz(scope === 'kids' ? 'kids' : 'standard')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <span>
                {leaderboard.currentUserEntry.quizzesCompleted === 0
                  ? copy.startFirstQuiz
                  : copy.playToClimb}
              </span>
              <ArrowRight className={`w-4 h-4 ${isAr ? 'rotate-180' : ''}`} />
            </button>
          </div>
        </div>
      </section>

      {/* FULL RANKINGS TABLE */}
      <section className="bg-white border border-[#E6DFD0] rounded-2xl overflow-hidden">
        {/* Table Toolbar: Search + Scoring Info */}
        <div className="px-5 sm:px-6 py-4 border-b border-[#EDE7DA] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className={`w-4 h-4 text-text-sec absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isAr ? 'right-3' : 'left-3'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={copy.searchPlaceholder}
              className={`w-full h-10 rounded-xl bg-cream-main/50 border border-[#E6DFD0] text-xs sm:text-sm text-ink placeholder:text-text-sec/70 focus:outline-none focus:border-emerald-main ${
                isAr ? 'pr-9 pl-3' : 'pl-9 pr-3'
              }`}
            />
          </div>

          <p className="text-[11px] text-text-sec">{copy.scoringFormula}</p>
        </div>

        {filteredEntries.length === 0 ? (
          <div className="py-12 px-6 text-center space-y-2">
            <p className="text-base font-serif font-semibold text-ink">
              {copy.noMatchesTitle}
            </p>
            <p className="text-xs text-text-sec">{copy.noMatchesSub}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-xl border border-[#E6DFD0] text-xs font-semibold text-ink hover:border-gold-main cursor-pointer"
              >
                {copy.clearSearch}
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#EDE7DA] bg-cream-main/50 text-[11px] font-semibold uppercase tracking-wider text-text-sec">
                  <th className={`py-3 px-5 sm:px-6 w-16 ${isAr ? 'text-right' : 'text-left'}`}>
                    {copy.colRank}
                  </th>
                  <th className={`py-3 px-4 ${isAr ? 'text-right' : 'text-left'}`}>
                    {copy.colLearner}
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colPoints}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colCorrect}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colAccuracy}</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">{copy.colQuizzes}</th>
                  <th className="py-3 px-5 sm:px-6 text-right whitespace-nowrap">
                    {copy.colStreak}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F2ECE0]">
                {filteredEntries.map((entry) => (
                  <tr
                    key={entry.id}
                    className={`transition-colors ${
                      entry.isCurrentUser
                        ? 'bg-emerald-main/[0.06] hover:bg-emerald-main/[0.09]'
                        : 'hover:bg-cream-main/40'
                    }`}
                  >
                    <td className="py-3 px-5 sm:px-6 font-mono font-bold tabular-nums whitespace-nowrap">
                      <span
                        className={
                          entry.rank === 1
                            ? 'text-gold-dark'
                            : entry.rank <= 3
                              ? 'text-emerald-main'
                              : 'text-text-sec'
                        }
                      >
                        #{entry.rank}
                      </span>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3 min-w-[180px]">
                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-serif font-bold shrink-0 ${
                            entry.isCurrentUser
                              ? 'bg-emerald-main text-white'
                              : entry.rank === 1
                                ? 'bg-ink text-gold-light'
                                : 'bg-cream-main text-ink border border-[#E6DFD0]'
                          }`}
                        >
                          {entry.initials}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-ink leading-snug truncate">
                            {entry.name}
                            {entry.isCurrentUser && (
                              <span className="text-xs font-semibold text-emerald-main ms-1.5">
                                ({copy.youTag})
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-text-sec truncate">
                            {entry.city} · {entry.specialty}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-bold tabular-nums whitespace-nowrap text-ink">
                      {formatNumber(entry.points)}
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-text-sec">
                      {entry.correctAnswers}/{entry.totalQuestions}
                    </td>

                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap text-emerald-main">
                      {entry.accuracy}%
                    </td>

                    <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap text-ink">
                      {entry.quizzesCompleted}
                    </td>

                    <td className="py-3 px-5 sm:px-6 text-right font-mono tabular-nums whitespace-nowrap text-text-sec">
                      {entry.streakDays}
                      {copy.daysUnit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
