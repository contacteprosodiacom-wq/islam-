import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Award, HelpCircle, ArrowLeft, RotateCcw, CheckCircle2, AlertCircle, BookOpen, ChevronRight, Sparkles, BarChart3, Trophy, Users } from 'lucide-react';
import { Language, Quiz as QuizType } from '../types';
import { translations } from '../data/translations';
import { useContentStore } from '../lib/content-store';
import QuizProgressBar from '../components/QuizProgressBar';
import QuizConfetti from '../components/QuizConfetti';
import KidsQuizSystem from '../components/KidsQuizSystem';
import QuizStatisticsDashboard from '../components/QuizStatisticsDashboard';
import QuizLeaderboard from '../components/QuizLeaderboard';
import FriendlyChallengeArena from '../components/FriendlyChallengeArena';
import QuizHowToPlayModal from '../components/QuizHowToPlayModal';
import {
  recordQuizAttempt,
  loadQuizAttempts,
  QUIZ_STATS_STORAGE_KEY,
  QUIZ_STATS_UPDATED_EVENT,
} from '../lib/quiz-stats-storage';

interface QuizProps {
  lang: Language;
  preselectedQuizId?: string | null;
  preselectedChallengeCode?: string | null;
}

export default function Quiz({ lang, preselectedQuizId, preselectedChallengeCode }: QuizProps) {
  const { quizzes: quizList } = useContentStore();
  const t = translations[lang];
  const isAr = lang === 'ar';

  // Mode state: 'standard', 'kids', 'challenge', 'stats', or 'leaderboard'
  const [quizMode, setQuizMode] = useState<'standard' | 'kids' | 'challenge' | 'stats' | 'leaderboard'>(() => {
    if (preselectedChallengeCode || preselectedQuizId === 'challenge') return 'challenge';
    if (preselectedQuizId === 'kids') return 'kids';
    if (preselectedQuizId === 'stats') return 'stats';
    if (preselectedQuizId === 'leaderboard') return 'leaderboard';
    return 'standard';
  });

  // Track total completed quiz attempts for tab summary
  const [attemptCount, setAttemptCount] = useState<number>(() => loadQuizAttempts().length);

  useEffect(() => {
    const syncCount = () => setAttemptCount(loadQuizAttempts().length);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === QUIZ_STATS_STORAGE_KEY || event.key === null) {
        syncCount();
      }
    };
    window.addEventListener(QUIZ_STATS_UPDATED_EVENT, syncCount);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(QUIZ_STATS_UPDATED_EVENT, syncCount);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  // Game state
  const [activeQuiz, setActiveQuiz] = useState<QuizType | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptIdx, setSelectedOptIdx] = useState<number | null>(null);
  const [hasValidated, setHasValidated] = useState(false);
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);

  // Filter state
  const [activeTab, setActiveTab] = useState<string>('all');

  // How to Play tutorial overlay (strictly user-triggered, never auto-opens)
  const [showHowToPlay, setShowHowToPlay] = useState(false);

  // Handle deep linking from Home preview or Challenge Invite URL
  useEffect(() => {
    if (preselectedChallengeCode || preselectedQuizId === 'challenge') {
      setQuizMode('challenge');
      setActiveQuiz(null);
      return;
    }
    if (preselectedQuizId === 'kids') {
      setQuizMode('kids');
      setActiveQuiz(null);
      return;
    }
    if (preselectedQuizId === 'stats') {
      setQuizMode('stats');
      setActiveQuiz(null);
      return;
    }
    if (preselectedQuizId === 'leaderboard') {
      setQuizMode('leaderboard');
      setActiveQuiz(null);
      return;
    }
    if (preselectedQuizId && quizList && quizList.length > 0) {
      const match = quizList.find(q => q.id === preselectedQuizId);
      if (match) {
        setQuizMode('standard');
        startQuiz(match);
      }
    }
  }, [preselectedQuizId, preselectedChallengeCode, quizList]);

  const startQuiz = (quiz: QuizType) => {
    if (!quiz || !quiz.questions || quiz.questions.length === 0) {
      return;
    }
    setActiveQuiz(quiz);
    setCurrentIdx(0);
    setSelectedOptIdx(null);
    setHasValidated(false);
    setScore(0);
    setShowResults(false);
  };

  const currentQuestion = activeQuiz?.questions?.[currentIdx];

  const handleSelectOption = (index: number) => {
    if (hasValidated || !currentQuestion) return;
    setSelectedOptIdx(index);
    setHasValidated(true);

    if (index === currentQuestion.correctAnswerIndex) {
      setScore(prev => prev + 1);
    }
  };

  const handleNext = () => {
    setSelectedOptIdx(null);
    setHasValidated(false);

    if (activeQuiz && currentIdx < activeQuiz.questions.length - 1) {
      setCurrentIdx(prev => prev + 1);
    } else {
      if (activeQuiz) {
        recordQuizAttempt({
          quizId: activeQuiz.id,
          quizTitle: activeQuiz.title,
          category: activeQuiz.category,
          mode: 'standard',
          correctAnswers: score,
          totalQuestions: activeQuiz.questions.length,
          difficulty: activeQuiz.difficulty,
        });
      }
      setShowResults(true);
    }
  };

  const restartActiveQuiz = () => {
    setCurrentIdx(0);
    setSelectedOptIdx(null);
    setHasValidated(false);
    setScore(0);
    setShowResults(false);
  };

  const exitQuizGame = () => {
    setActiveQuiz(null);
  };

  // Filter quizzes by categories
  const filteredQuizList = quizList.filter(q => {
    if (activeTab === 'all') return true;
    return q.category === activeTab;
  });

  const categories = [
    { id: 'all', label: t.filterAll },
    { id: 'piliers', label: lang === 'fr' ? 'Piliers de l\'Islam' : lang === 'en' ? 'Pillars of Islam' : 'أركان الإسلام' },
    { id: 'prophetes', label: lang === 'fr' ? 'Sira & Prophètes' : lang === 'en' ? 'Prophets & Sira' : 'سير الأنبياء والسيرة' },
  ];

  return (
    <div className={`islamic-pattern min-h-screen pb-20 ${isAr ? 'text-right' : 'text-left'}`}>
      
      {/* HEADER SECTION */}
      {!activeQuiz && (
        <section className="bg-ink py-16 text-white border-b border-gold-main/20 relative">
          <div className="absolute inset-0 bg-gold-main/2 opacity-5 select-none font-amiri text-8xl text-center">
            مسابقة دينية
          </div>
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
            <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-2">
              <HelpCircle className="w-6 h-6 text-gold-light" />
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white tracking-tight">
              {t.quizSectionTitle}
            </h1>
            <p className="text-xs sm:text-sm text-text-sec max-w-xl mx-auto leading-relaxed">
              {t.quizSectionSubtitle}
            </p>
            <div className="pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => setShowHowToPlay(true)}
                className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-main/40 text-gold-light text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar' ? 'كيف تلعب' : lang === 'en' ? 'How to Play' : 'Comment jouer'}
                </span>
              </button>
            </div>
          </div>
        </section>
      )}

      <div className={`${!activeQuiz && (quizMode === 'stats' || quizMode === 'leaderboard' || quizMode === 'challenge') ? 'max-w-6xl' : 'max-w-4xl'} mx-auto px-4 sm:px-6 lg:px-8 py-8 transition-all`}>
        
        {/* MODE SELECTOR (Standard vs Kids Academy vs Friendly Challenge vs Statistics vs Leaderboard) */}
        {!activeQuiz && (
          <div className="flex justify-center mb-8">
            <div className={`inline-flex flex-wrap justify-center p-1.5 bg-white border border-gray-100 rounded-2xl shadow-sm gap-1.5 sm:gap-2 ${isAr ? 'flex-row-reverse' : ''}`}>
              <button
                type="button"
                onClick={() => setQuizMode('standard')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  quizMode === 'standard'
                    ? 'bg-ink text-gold-main shadow-sm'
                    : 'text-text-sec hover:text-ink'
                }`}
              >
                <span>📖</span>
                <span>{lang === 'ar' ? 'مسابقات عامة للعائلة' : lang === 'en' ? 'Family & General Quiz' : 'Quiz Général & Famille'}</span>
              </button>

              <button
                type="button"
                onClick={() => setQuizMode('kids')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  quizMode === 'kids'
                    ? 'bg-gradient-to-r from-emerald-main to-emerald-med text-white shadow-sm ring-2 ring-emerald-main/20'
                    : 'text-emerald-med hover:text-emerald-main font-semibold'
                }`}
              >
                <span>🌟</span>
                <span>{lang === 'ar' ? 'واحة الأطفال والبراعم' : lang === 'en' ? 'Kids Academy' : 'Espace Enfants'}</span>
              </button>

              <button
                type="button"
                onClick={() => setQuizMode('challenge')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  quizMode === 'challenge'
                    ? 'bg-emerald-main text-white shadow-sm'
                    : 'text-text-sec hover:text-ink'
                }`}
              >
                <Users className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar' ? 'تحدي الأصدقاء' : lang === 'en' ? 'Friendly Challenge' : 'Défi Amical'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setQuizMode('stats')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  quizMode === 'stats'
                    ? 'bg-ink text-gold-light shadow-sm'
                    : 'text-text-sec hover:text-ink'
                }`}
              >
                <BarChart3 className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar' ? 'إحصائياتي' : lang === 'en' ? 'Quiz Statistics' : 'Statistiques'}
                  {attemptCount > 0 ? ` · ${attemptCount}` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setQuizMode('leaderboard')}
                className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                  quizMode === 'leaderboard'
                    ? 'bg-ink text-gold-light shadow-sm'
                    : 'text-text-sec hover:text-ink'
                }`}
              >
                <Trophy className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar' ? 'لوحة المتصدرين' : lang === 'en' ? 'Global Leaderboard' : 'Classement Global'}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* ACTIVE GAME FRAMEPLAY PANEL */}
        {activeQuiz ? (
          <div>
            
            {/* Upper game header */}
            <div className="flex flex-wrap justify-between items-center gap-2 mb-6">
              <button
                type="button"
                onClick={exitQuizGame}
                className={`min-h-[44px] py-2 px-3.5 bg-white border border-gray-100 hover:border-gold-main/30 rounded-xl text-xs sm:text-sm font-bold text-emerald-med flex items-center gap-1.5 shadow-sm cursor-pointer ${
                  isAr ? 'flex-row-reverse' : ''
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>{lang === 'fr' ? 'Quitter' : lang === 'en' ? 'Exit' : 'الخروج والقائمة'}</span>
              </button>

              <div className={`flex items-center gap-2 ${isAr ? 'flex-row-reverse' : ''}`}>
                <span className="text-xs font-serif font-bold text-ink uppercase bg-gold-main/15 px-3 py-1.5 rounded-lg">
                  {activeQuiz.title[lang]}
                </span>
                <button
                  type="button"
                  onClick={() => setShowHowToPlay(true)}
                  aria-label={lang === 'ar' ? 'كيف تلعب' : lang === 'en' ? 'How to Play' : 'Comment jouer'}
                  className="min-h-[44px] py-2 px-3 bg-white border border-gray-100 hover:border-gold-main/40 rounded-xl text-xs font-bold text-ink flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <HelpCircle className="w-4 h-4 text-gold-dark shrink-0" />
                  <span className="hidden sm:inline">
                    {lang === 'ar' ? 'كيف تلعب' : lang === 'en' ? 'How to Play' : 'Comment jouer'}
                  </span>
                </button>
              </div>
            </div>

            {showResults ? (
              /* RESULTS SCORE CARD VIEW WITH CELEBRATORY CSS CONFETTI */
              <>
                {/* CSS Confetti Effect on completion */}
                <QuizConfetti />

                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 15 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: 'spring', damping: 25, stiffness: 200 }}
                  className="relative bg-white rounded-3xl border border-gold-main/30 shadow-2xl p-8 sm:p-12 text-center space-y-6 overflow-hidden z-10"
                >
                  {/* Decorative glowing background nuances */}
                  <div className="absolute top-0 right-1/2 translate-x-1/2 -translate-y-1/2 w-64 h-64 bg-gold-main/15 rounded-full blur-3xl pointer-events-none" />
                  
                  {/* Floating Trophy / Badge with Sparkles */}
                  <div className="relative inline-block">
                    <motion.div 
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ type: 'spring', delay: 0.15 }}
                      className="w-24 h-24 bg-gradient-to-br from-gold-main/20 via-emerald-950/30 to-gold-main/30 rounded-full flex items-center justify-center mx-auto border-2 border-gold-main shadow-lg"
                    >
                      <Award className="w-12 h-12 text-gold-dark animate-pulse" />
                    </motion.div>
                    <span className="absolute -top-1 -right-1 text-gold-main animate-bounce">
                      <Sparkles className="w-6 h-6 fill-current" />
                    </span>
                  </div>

                  {/* Congratulatory Headlines */}
                  <div className="space-y-2">
                    <span className="inline-block px-3 py-1 rounded-full bg-emerald-main/10 text-emerald-med border border-emerald-main/20 text-xs font-mono font-bold uppercase tracking-wider">
                      {lang === 'ar' ? '🎉 تم إكمال الاختبار بنجاح' : lang === 'en' ? '🎉 Quiz Completed Successfully' : '🎉 Félicitations ! Quiz Complété'}
                    </span>
                    <h2 className="text-2xl sm:text-4xl font-serif font-bold text-ink tracking-tight">
                      {score === activeQuiz.questions.length
                        ? (lang === 'ar' ? 'ما شاء الله ! علامة كاملة' : lang === 'en' ? 'Māshā’Allāh! Perfect Score' : 'Māshā’Allāh ! Score Parfait')
                        : score >= Math.ceil(activeQuiz.questions.length * 0.7)
                          ? (lang === 'ar' ? 'إنجاز ممتاز ومبارك !' : lang === 'en' ? 'Excellent Work!' : 'Excellent travail !')
                          : (lang === 'ar' ? 'جهد طيب، استمر في التعلم !' : lang === 'en' ? 'Good effort, keep learning!' : 'Bel effort, continuez à apprendre !')}
                    </h2>
                    <p className="text-sm text-text-sec font-sans max-w-lg mx-auto">
                      {score === activeQuiz.questions.length
                        ? (lang === 'ar' ? 'أحسنت صنعاً، لقد أجبت على جميع الأسئلة بصورة صحيحة. بارك الله في علمك.' : lang === 'en' ? 'Brilliant! You mastered every question in this quiz with full accuracy.' : 'Magnifique ! Vous avez répondu avec brio à l’ensemble des questions de ce quiz.')
                        : (lang === 'ar' ? 'طلب العلم مسيرة مباركة لا تنتهي. راجع تفاصيل الأسئلة لتعزيز معلوماتك.' : lang === 'en' ? 'Seeking knowledge is a continuous noble journey. Keep refining your understanding.' : 'Chaque question est une occasion d’enrichir votre savoir et votre compréhension de l’Islam.')}
                    </p>
                  </div>

                  {/* Summary Metric Badges */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-md mx-auto pt-2">
                    <div className="bg-cream-main/60 border border-gray-100 p-3.5 rounded-2xl">
                      <p className="text-xs text-text-sec font-sans">{lang === 'ar' ? 'الدرجة' : 'Score'}</p>
                      <p className="text-2xl font-mono font-bold text-emerald-main mt-0.5">
                        {score} <span className="text-sm text-text-sec font-normal">/ {activeQuiz.questions.length}</span>
                      </p>
                    </div>

                    <div className="bg-cream-main/60 border border-gray-100 p-3.5 rounded-2xl">
                      <p className="text-xs text-text-sec font-sans">{lang === 'ar' ? 'النسبة' : 'Précision'}</p>
                      <p className="text-2xl font-mono font-bold text-gold-dark mt-0.5">
                        {Math.round((score / activeQuiz.questions.length) * 100)}%
                      </p>
                    </div>

                    <div className="col-span-2 sm:col-span-1 bg-cream-main/60 border border-gray-100 p-3.5 rounded-2xl">
                      <p className="text-xs text-text-sec font-sans">{lang === 'ar' ? 'الأسئلة' : 'Total'}</p>
                      <p className="text-2xl font-mono font-bold text-ink mt-0.5">
                        {activeQuiz.questions.length} <span className="text-xs text-text-sec font-normal">Q</span>
                      </p>
                    </div>
                  </div>

                  {/* Prophetic Wisdom Quote */}
                  <div className="max-w-md mx-auto bg-cream-main/40 border border-gold-main/20 rounded-2xl p-4 text-xs text-text-sec leading-relaxed italic shadow-inner">
                    🌿 {lang === 'fr' 
                        ? '« Celui qui emprunte un chemin par lequel il recherche une science, Allah lui facilite un chemin vers le Paradis » — Hadith authentique' 
                        : lang === 'en' 
                          ? '“Whoever takes a path in search of knowledge, Allah will make a path to Paradise easy for him” — Authentic Hadith' 
                          : '« مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ »'}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center pt-2">
                    <button
                      type="button"
                      onClick={restartActiveQuiz}
                      className="px-6 py-3 bg-gradient-to-r from-gold-main to-gold-light hover:from-gold-light hover:to-gold-main text-ink font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer shadow-md transition-all active:scale-95"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>{t.quizRestart}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuiz(null);
                        setShowResults(false);
                        setQuizMode('stats');
                      }}
                      className="px-6 py-3 bg-emerald-main hover:bg-emerald-med text-white font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                    >
                      <BarChart3 className="w-4 h-4" />
                      <span>{lang === 'fr' ? 'Voir mes statistiques' : lang === 'en' ? 'View Statistics' : 'عرض إحصائياتي'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveQuiz(null);
                        setShowResults(false);
                        setQuizMode('leaderboard');
                      }}
                      className="px-6 py-3 bg-ink hover:opacity-90 text-gold-light font-bold text-sm rounded-xl flex items-center justify-center gap-2 cursor-pointer transition-all active:scale-95"
                    >
                      <Trophy className="w-4 h-4" />
                      <span>{lang === 'fr' ? 'Voir le classement' : lang === 'en' ? 'Global Leaderboard' : 'لوحة المتصدرين'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={exitQuizGame}
                      className="px-6 py-3 border border-gray-200 hover:bg-cream-main text-ink font-bold text-sm rounded-xl cursor-pointer transition-all active:scale-95"
                    >
                      <span>{lang === 'fr' ? 'Retourner aux quiz' : lang === 'en' ? 'Back to list' : 'الرجوع ومسابقات أخرى'}</span>
                    </button>
                  </div>

                </motion.div>
              </>
            ) : (
              /* ACTIVE QUESTION FRAME */
              <div className="bg-white rounded-3xl border border-gray-100 shadow-xl p-6 sm:p-8 space-y-6">
                
                {/* Visual Progress Bar with remaining questions counter */}
                <QuizProgressBar
                  currentIdx={currentIdx}
                  totalQuestions={activeQuiz.questions.length}
                  hasValidated={hasValidated}
                  lang={lang}
                />

                {/* Main Question Label */}
                {currentQuestion && (
                  <div className="bg-cream-main/20 p-5 rounded-2xl border border-gray-50/50">
                    <h3 className="text-base sm:text-lg font-serif font-bold text-ink leading-relaxed">
                      {currentQuestion.question[lang] || currentQuestion.question['fr'] || ''}
                    </h3>
                  </div>
                )}

                {/* 4 Choices list buttons */}
                {currentQuestion && (
                  <div className="grid grid-cols-1 gap-3">
                    {(currentQuestion.options[lang] || currentQuestion.options['fr'] || []).map((opt, oIdx) => {
                      const isSelected = selectedOptIdx === oIdx;
                      const isCorrect = oIdx === currentQuestion.correctAnswerIndex;
                      
                      // Style indicators
                      let layoutStyle = 'bg-white border-gray-100 text-ink hover:border-gold-main/40';
                      let markerBg = 'bg-cream-main text-text-sec';

                      if (hasValidated) {
                        if (isCorrect) {
                          layoutStyle = 'bg-emerald-main/10 border-emerald-med text-emerald-main font-bold';
                          markerBg = 'bg-emerald-main text-white';
                        } else if (isSelected) {
                          layoutStyle = 'bg-red-urge/10 border-red-urge text-red-urge';
                          markerBg = 'bg-red-urge text-white';
                        } else {
                          layoutStyle = 'bg-white border-gray-50 opacity-55 text-gray-400';
                        }
                      } else if (isSelected) {
                        layoutStyle = 'bg-gold-main border-gold-main text-ink';
                        markerBg = 'bg-ink text-gold-main';
                      }

                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => handleSelectOption(oIdx)}
                          disabled={hasValidated}
                          className={`w-full p-4 rounded-xl border transition-all focus:outline-none flex items-center justify-between gap-4 ${
                            isAr ? 'text-right flex-row-reverse' : 'text-left'
                          } text-xs sm:text-sm ${layoutStyle}`}
                        >
                          <span className={`w-6 h-6 rounded-lg text-[10px] font-bold font-mono flex items-center justify-center flex-shrink-0 ${markerBg}`}>
                            {String.fromCharCode(65 + oIdx)}
                          </span>
                          <span className="flex-grow">{opt}</span>
                          {hasValidated && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-main flex-shrink-0" />}
                          {hasValidated && !isCorrect && isSelected && <AlertCircle className="w-4 h-4 text-red-urge flex-shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* TAFSIR / HADITH EXPLANATION CARD (SHOWS ONLY AFTER SELECTION) */}
                <AnimatePresence>
                  {hasValidated && currentQuestion && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-cream-main/50 border border-gold-main/20 p-5 rounded-2xl space-y-3"
                    >
                      <div className="flex items-center gap-2 text-xs font-serif font-bold text-gold-dark">
                        <BookOpen className="w-4 h-4" />
                        <span>{t.quizExplanation}</span>
                      </div>
                      <p className="text-xs sm:text-sm text-text-sec leading-relaxed font-sans">
                        {currentQuestion.explanation[lang] || currentQuestion.explanation['fr'] || ''}
                      </p>

                      <div className="pt-2 flex justify-end">
                        <button
                          onClick={handleNext}
                          className="px-5 py-2.5 bg-emerald-main hover:bg-emerald-med text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                          <span>{t.quizNext}</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

              </div>
            )}

          </div>
        ) : quizMode === 'kids' ? (
          /* KIDS ISLAMIC ACADEMY INTERACTIVE MODULES & BADGES */
          <KidsQuizSystem lang={lang} />
        ) : quizMode === 'challenge' ? (
          /* REAL-TIME FRIENDLY CHALLENGE ARENA (FIRESTORE) */
          <FriendlyChallengeArena
            lang={lang}
            quizList={quizList}
            initialChallengeCode={preselectedChallengeCode}
          />
        ) : quizMode === 'stats' ? (
          /* QUIZ STATISTICS & IMPROVEMENT TRENDS DASHBOARD */
          <QuizStatisticsDashboard
            lang={lang}
            onStartQuiz={(targetMode) => setQuizMode(targetMode ?? 'standard')}
          />
        ) : quizMode === 'leaderboard' ? (
          /* GLOBAL LEADERBOARD RANKINGS */
          <QuizLeaderboard
            lang={lang}
            onStartQuiz={(targetMode) => setQuizMode(targetMode ?? 'standard')}
          />
        ) : (
          /* STANDARD QUIZ DISCOVERING LIST GRID */
          <div className="space-y-8">
            
            {/* Categories filter tabs */}
            <div className={`flex flex-wrap gap-2 justify-center sm:justify-start ${isAr ? 'flex-row-reverse' : ''}`}>
              {categories.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm ${
                    activeTab === tab.id
                      ? 'bg-gold-main text-ink font-bold shadow-md'
                      : 'bg-white border border-gray-100 text-text-sec hover:border-gold-main/30'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Quizzes 4x mesh grid cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {filteredQuizList.map((quiz) => (
                <div
                  key={quiz.id}
                  onClick={() => startQuiz(quiz)}
                  className="bg-white border border-gray-100 hover:border-gold-main/40 hover:shadow-xl rounded-2xl p-6 flex flex-col justify-between group transition-all cursor-pointer"
                >
                  <div className="space-y-3">
                    <div className="flex justify-between items-center text-[10px] font-mono tracking-wider font-bold">
                      <span className="text-gold-dark bg-gold-main/15 px-2.5 py-0.5 rounded-lg">
                        {quiz.questionsCount} QUESTIONS
                      </span>
                      <span className="text-gray-400 capitalize">
                        {quiz.difficulty === 'debutant' ? t.difficultyEasy : t.difficultyMedium}
                      </span>
                    </div>

                    <h3 className="text-base sm:text-lg font-serif font-bold text-ink group-hover:text-emerald-med transition-colors">
                      {quiz.title[lang]}
                    </h3>
                    <p className="text-xs sm:text-sm text-text-sec leading-relaxed font-sans line-clamp-3">
                      {quiz.description[lang]}
                    </p>
                  </div>

                  <div className="border-t border-gray-50 pt-4 mt-6 flex justify-between items-center">
                    <span className="text-[10px] text-gray-400 font-sans uppercase">
                      Cat : {quiz.category}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        startQuiz(quiz);
                      }}
                      className="px-4.5 py-2.5 bg-emerald-main hover:bg-emerald-med text-white rounded-xl text-xs font-bold transition-all"
                    >
                      {t.startQuiz} →
                    </button>
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

      </div>

      <QuizHowToPlayModal
        isOpen={showHowToPlay}
        onClose={() => setShowHowToPlay(false)}
        lang={lang}
        onJumpToMode={(mode) => {
          setShowHowToPlay(false);
          setActiveQuiz(null);
          setShowResults(false);
          setQuizMode(mode);
        }}
      />

    </div>
  );
}
