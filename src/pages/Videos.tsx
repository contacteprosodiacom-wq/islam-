import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, Video as VideoIcon, ArrowRight, ExternalLink, X, Clock, Heart } from 'lucide-react';
import { Language, Route, Video } from '../types';
import { translations } from '../data/translations';
import { videos } from '../data/videos';
import { useMediaFavorites } from '../lib/media-favorites';
import PersonalFavoritesPanel from '../components/PersonalFavoritesPanel';

interface VideosProps {
  lang: Language;
  preselectedVideoId?: string | null;
  onNavigate?: (route: Route, params?: Record<string, string>) => void;
}

export default function Videos({ lang, preselectedVideoId, onNavigate }: VideosProps) {
  const t = translations[lang];
  const isAr = lang === 'ar';

  const {
    videoIds: favoriteVideoIds,
    totalCount: totalFavoritesCount,
    isVideoFavorite,
    toggleVideo,
  } = useMediaFavorites();

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [selectedVideo, setSelectedVideo] = useState<Video | null>(null);
  const [showFavoritesPanel, setShowFavoritesPanel] = useState(false);

  // Support deep linking from Personal Favorites panel on other pages
  useEffect(() => {
    if (!preselectedVideoId) return;
    const match = videos.find((v) => v.id === preselectedVideoId);
    if (match) {
      setSelectedVideo(match);
    }
  }, [preselectedVideoId]);

  // Close video overlay on Escape key
  useEffect(() => {
    if (!selectedVideo) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSelectedVideo(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedVideo]);

  // Filter video list
  const filteredVideos = videos.filter((v) => {
    if (activeCategory === 'all') return true;
    if (activeCategory === 'favorites') return isVideoFavorite(v.id);
    return v.category === activeCategory;
  });

  const favTabLabel =
    lang === 'ar'
      ? `المفضلة · ${favoriteVideoIds.length}`
      : lang === 'en'
        ? `Favorites · ${favoriteVideoIds.length}`
        : `Mes Favoris · ${favoriteVideoIds.length}`;

  const personalSpaceLabel =
    lang === 'ar'
      ? `مساحة المفضلة · ${totalFavoritesCount}`
      : lang === 'en'
        ? `My Favorites Space · ${totalFavoritesCount}`
        : `Mon espace Favoris · ${totalFavoritesCount}`;

  const categories = [
    { id: 'all', label: t.filterAll },
    { id: 'favorites', label: favTabLabel },
    { id: 'geopolitique', label: t.filterGeopolitics },
    { id: 'education', label: t.filterEducation },
    { id: 'histoires', label: t.filterStories },
    { id: 'analyse', label: t.filterAnalysis },
    { id: 'ramadan', label: t.filterRamadan },
  ];

  return (
    <div className={`islamic-pattern min-h-screen pb-20 ${isAr ? 'text-right' : 'text-left'}`}>
      {/* HEADER HERO */}
      <section className="bg-ink py-16 text-white border-b border-gold-main/20 relative">
        <div className="absolute inset-0 bg-gold-main/2 opacity-5 select-none font-amiri text-8xl text-center">
          دروس مرئية
        </div>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10 space-y-4">
          <div className="w-12 h-12 bg-white/10 rounded-full flex items-center justify-center mx-auto mb-2">
            <VideoIcon className="w-6 h-6 text-gold-light" />
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-white tracking-tight">
            {t.videosTitle}
          </h1>
          <p className="text-xs sm:text-sm text-text-sec max-w-xl mx-auto leading-relaxed">
            {t.videosSubtitle}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <a
              href="https://youtube.com"
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center gap-1.5 px-5 py-2.5 bg-red-urge text-white rounded-xl text-xs font-bold font-sans shadow hover:opacity-90 whitespace-nowrap shrink-0"
            >
              <span>{t.viewChannelCta}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setShowFavoritesPanel(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-gold-main/40 text-gold-light text-xs font-bold font-sans transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Heart className="w-4 h-4 text-gold-main fill-gold-main shrink-0" />
              <span className="tabular-nums">{personalSpaceLabel}</span>
            </button>
          </div>
        </div>
      </section>

      {/* CATEGORIES BUTTON FILTER ROW */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div
          className={`flex flex-wrap gap-2 justify-center sm:justify-start ${
            isAr ? 'flex-row-reverse' : ''
          }`}
        >
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all shadow-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeCategory === cat.id
                  ? 'bg-gold-main text-ink font-bold shadow-md'
                  : 'bg-white border border-gray-100 text-text-sec hover:border-gold-main/30 hover:bg-cream-main/20'
              }`}
            >
              {cat.id === 'favorites' && (
                <Heart
                  className={`w-3.5 h-3.5 shrink-0 ${
                    activeCategory === 'favorites'
                      ? 'text-ink fill-ink'
                      : 'text-gold-dark fill-gold-dark/20'
                  }`}
                />
              )}
              <span className="tabular-nums">{cat.label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* CORE VIDEOS GRID DISPLAY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
        {filteredVideos.length === 0 ? (
          <div className="bg-white border border-[#E6DFD0] rounded-2xl p-10 text-center max-w-lg mx-auto space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF7F0] border border-[#E6DFD0] flex items-center justify-center mx-auto text-gold-dark">
              <Heart className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-serif font-bold text-ink">
              {lang === 'ar'
                ? 'لا توجد فيديوهات في المفضلة بعد'
                : lang === 'en'
                  ? 'No favorite videos saved yet'
                  : 'Aucune vidéo dans vos favoris'}
            </h3>
            <p className="text-sm text-text-sec leading-relaxed">
              {lang === 'ar'
                ? 'اضغط على أيقونة القلب على أي فيديو لحفظه في مساحتك الشخصية المحلية.'
                : lang === 'en'
                  ? 'Tap the heart icon on any video card to save it to your local personal space.'
                  : 'Cliquez sur le cœur d’une vidéo pour la sauvegarder dans votre espace personnel local.'}
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('all')}
              className="min-h-[44px] mt-1 px-5 py-2.5 rounded-xl bg-emerald-main hover:bg-emerald-med text-white text-xs font-bold transition-colors cursor-pointer"
            >
              {lang === 'ar'
                ? 'عرض جميع الفيديوهات'
                : lang === 'en'
                  ? 'Show all videos'
                  : 'Voir toutes les vidéos'}
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredVideos.map((vid) => {
              const saved = isVideoFavorite(vid.id);
              const favActionLabel = saved
                ? lang === 'ar'
                  ? 'إزالة من المفضلة'
                  : lang === 'en'
                    ? 'Remove from favorites'
                    : 'Retirer des favoris'
                : lang === 'ar'
                  ? 'إضافة إلى المفضلة'
                  : lang === 'en'
                    ? 'Save to favorites'
                    : 'Ajouter aux favoris';

              return (
                <div
                  key={vid.id}
                  onClick={() => setSelectedVideo(vid)}
                  className="bg-white rounded-2xl overflow-hidden border border-gray-100 hover:border-gold-main/40 hover:shadow-xl cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    {/* Thumbnail cover */}
                    <div className="relative h-48 bg-emerald-main flex items-center justify-center overflow-hidden">
                      <div className="absolute inset-0 bg-ink/30 z-10 transition-opacity group-hover:opacity-20"></div>
                      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(201,168,76,0.1)_1px,transparent_0)] bg-[size:16px_16px]"></div>

                      {/* Favorite Toggle Button */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleVideo(vid.id);
                        }}
                        aria-pressed={saved}
                        aria-label={`${favActionLabel}: ${vid.title[lang]}`}
                        title={favActionLabel}
                        className={`absolute top-3 ${
                          isAr ? 'left-3' : 'right-3'
                        } z-30 w-10 h-10 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                          saved
                            ? 'bg-gold-main text-ink border-gold-light shadow-md'
                            : 'bg-ink/65 hover:bg-ink/85 text-white border-white/15'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${saved ? 'fill-ink' : ''}`} />
                      </button>

                      {/* Central gold play icon */}
                      <div className="w-14 h-14 rounded-full bg-gold-main/90 group-hover:bg-gold-light group-hover:scale-110 text-ink flex items-center justify-center shadow-lg transition-transform z-20">
                        <Play className="w-6 h-6 fill-ink pl-0.5" />
                      </div>

                      {/* Category label bottom left */}
                      <span className="absolute bottom-3 left-3 bg-ink/70 text-gold-light text-[10px] uppercase tracking-wider font-mono font-bold px-2.5 py-1 rounded-md z-20">
                        {vid.category}
                      </span>

                      {/* Duration bottom right */}
                      <span className="absolute bottom-3 right-3 bg-black/75 text-white text-[10px] font-mono tabular-nums px-2 py-0.5 rounded flex items-center gap-1 z-20">
                        <Clock className="w-3 h-3" />
                        {vid.duration}
                      </span>
                    </div>

                    <div className="p-5 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-gray-400">
                        <span className="uppercase">{vid.date}</span>
                        {saved && (
                          <span className="text-gold-dark font-sans font-semibold">
                            {lang === 'ar'
                              ? 'في المفضلة'
                              : lang === 'en'
                                ? 'Saved'
                                : 'Enregistrée'}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-serif sm:text-base font-bold text-ink group-hover:text-emerald-med line-clamp-2 transition-colors">
                        {vid.title[lang]}
                      </h3>
                    </div>
                  </div>

                  {/* Action footer */}
                  <div className="p-5 pt-0 mt-2 flex items-center justify-between text-xs text-gold-dark font-bold font-sans">
                    <span>
                      {lang === 'fr'
                        ? 'Lancer la vidéo'
                        : lang === 'en'
                          ? 'Launch video'
                          : 'تشغيل المقطع'}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* THE EMBED VIDEOS OVERLAY CINEMATIC DIALOG */}
      <AnimatePresence>
        {selectedVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedVideo(null)}
            className="fixed inset-0 bg-black/95 z-[70] flex flex-col items-center justify-center p-4 gap-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl flex items-center justify-between gap-3 text-white"
            >
              <p className="text-sm sm:text-base font-serif font-bold text-gold-light truncate">
                {selectedVideo.title[lang]}
              </p>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => toggleVideo(selectedVideo.id)}
                  aria-pressed={isVideoFavorite(selectedVideo.id)}
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
                    isVideoFavorite(selectedVideo.id)
                      ? 'bg-gold-main text-ink border-gold-light'
                      : 'bg-white/10 hover:bg-white/20 text-white border-white/15'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      isVideoFavorite(selectedVideo.id) ? 'fill-ink' : ''
                    }`}
                  />
                  <span>
                    {isVideoFavorite(selectedVideo.id)
                      ? lang === 'ar'
                        ? 'في المفضلة'
                        : lang === 'en'
                          ? 'Saved'
                          : 'Enregistrée'
                      : lang === 'ar'
                        ? 'حفظ'
                        : lang === 'en'
                          ? 'Save'
                          : 'Favori'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedVideo(null)}
                  className="w-11 h-11 bg-white/15 hover:bg-white/30 text-white rounded-xl flex items-center justify-center transition-colors cursor-pointer"
                  aria-label={lang === 'ar' ? 'إغلاق' : lang === 'en' ? 'Close' : 'Fermer'}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl aspect-video rounded-2xl overflow-hidden shadow-2xl relative border border-white/10"
            >
              <iframe
                src={`https://www.youtube.com/embed/${selectedVideo.youtubeId}?autoplay=1`}
                title={selectedVideo.title[lang]}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer"
                className="w-full h-full border-0"
              ></iframe>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PERSONAL LOCAL FAVORITES SPACE */}
      <PersonalFavoritesPanel
        isOpen={showFavoritesPanel}
        onClose={() => setShowFavoritesPanel(false)}
        lang={lang}
        initialTab="videos"
        onOpenVideo={(vid) => setSelectedVideo(vid)}
        onNavigate={onNavigate}
      />
    </div>
  );
}
