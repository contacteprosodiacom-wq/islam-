import React, { createContext, useContext, useState, useEffect, useRef, ReactNode, useCallback } from 'react';
import { Surah, Reciter, Language } from '../types';
import { all114Surahs } from '../data/all-114-surahs';
import { reciters as defaultReciters } from '../data/reciters';
import { useContentStore } from './content-store';

const mp3QuranServers: Record<string, string> = {
  'ali-djabir': 'https://server11.mp3quran.net/a_jbr',
  'al-afasy': 'https://server8.mp3quran.net/afs',
  'al-sudais': 'https://server11.mp3quran.net/sds',
  'al-husary': 'https://server13.mp3quran.net/husr',
  'al-minshawi': 'https://server10.mp3quran.net/minsh',
  'al-ghamdi': 'https://server7.mp3quran.net/s_gmd',
  'al-muaiqly': 'https://server12.mp3quran.net/maher'
};

const backupSurahServers: Record<string, string[]> = {
  'ali-djabir': [
    'https://download.quranicaudio.com/quran/ali_jaber'
  ],
  'al-afasy': [
    'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee',
    'https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy'
  ],
  'al-sudais': [
    'https://download.quranicaudio.com/quran/abdurrahmaan_as-sudays'
  ],
  'al-husary': [
    'https://download.quranicaudio.com/quran/mahmood_khaleel_al-husaree'
  ],
  'al-minshawi': [
    'https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee'
  ],
  'al-ghamdi': [
    'https://download.quranicaudio.com/quran/sa3d_al-ghaamidi/complete',
    'https://server6.mp3quran.net/ghamdi'
  ],
  'al-muaiqly': [
    'https://download.quranicaudio.com/quran/maher_almu3aiqly/year1440'
  ]
};

export interface FavoriteAyah {
  surahNumber: number;
  ayahNumber: number;
  surahName?: string;
  text?: string;
  translationFr?: string;
  translationEn?: string;
  addedAt?: number;
}

export interface ListeningHistoryItem {
  surahNumber: number;
  surahName: string;
  surahNameArabic: string;
  frenchName: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  reciterId: string;
  reciterName: string;
  reciterLocalName?: string;
  timestamp: number;
  lastPosition?: number;
  duration?: number;
}

export interface QuranAudioContextType {
  // Current playback track info
  currentSurah: Surah;
  currentReciter: Reciter;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  bufferedTime: number;
  volume: number;
  isMuted: boolean;
  isLooping: boolean;
  playbackRate: number;
  isPlayerVisible: boolean;
  isMinimized: boolean;
  audioNotice: string | null;

  // Favorites (persisted via localStorage)
  favoriteSurahs: number[];
  favoriteAyahs: FavoriteAyah[];
  toggleFavoriteSurah: (surahNumber: number) => void;
  isFavoriteSurah: (surahNumber: number) => boolean;
  clearFavoriteSurahs: () => void;
  toggleFavoriteAyah: (ayah: {
    surahNumber: number;
    ayahNumber: number;
    surahName?: string;
    text?: string;
    translationFr?: string;
    translationEn?: string;
  }) => void;
  isFavoriteAyah: (surahNumber: number, ayahNumber: number) => boolean;
  clearAllFavorites: () => void;

  // Listening History (persisted via localStorage, max 5 surahs)
  listeningHistory: ListeningHistoryItem[];
  addToHistory: (surah: Surah, reciter?: Reciter, initialPosition?: number) => void;
  clearHistory: () => void;
  removeFromHistory: (surahNumber: number) => void;

  // Controls
  playSurah: (surah: Surah, reciter?: Reciter, startAtSeconds?: number) => void;
  togglePlay: () => void;
  pause: () => void;
  resume: () => void;
  nextSurah: () => void;
  prevSurah: () => void;
  seekTo: (seconds: number) => void;
  skipBy: (deltaSeconds: number) => void;
  setVolume: (val: number) => void;
  toggleMute: () => void;
  toggleLoop: () => void;
  setPlaybackRate: (rate: number) => void;
  setReciter: (reciter: Reciter) => void;
  closePlayer: () => void;
  toggleMinimize: () => void;
  openPlayer: () => void;
  formatTime: (secs: number) => string;
}

const QuranAudioContext = createContext<QuranAudioContextType | undefined>(undefined);

export const QuranAudioProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { reciters, surahAudios } = useContentStore();

  const [currentSurah, setCurrentSurah] = useState<Surah>(all114Surahs[0]); // Al-Fatihah
  const [currentReciter, setCurrentReciter] = useState<Reciter>(() => {
    return reciters.find(r => r.id === 'ali-djabir') || defaultReciters[0];
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedTime, setBufferedTime] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [playbackRate, setPlaybackRateState] = useState(1);
  const [isPlayerVisible, setIsPlayerVisible] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  // Favorites persisted via localStorage
  const STORAGE_KEY_SURAHS = 'quran_favorite_surahs_v1';
  const STORAGE_KEY_AYAHS = 'quran_favorite_ayahs_v1';

  const sanitizeFavoriteSurahs = (value: unknown): number[] | null => {
    if (!Array.isArray(value)) return null;
    const valid = value.filter(
      (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 114
    );
    return Array.from(new Set(valid));
  };

  const [favoriteSurahs, setFavoriteSurahs] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SURAHS);
      if (raw !== null) {
        const parsed = sanitizeFavoriteSurahs(JSON.parse(raw));
        if (parsed !== null) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse favorite surahs from localStorage:', e);
    }
    return [1, 36, 67, 112]; // Default beloved Surahs (Al-Fatihah, Ya-Sin, Al-Mulk, Al-Ikhlas)
  });

  const [favoriteAyahs, setFavoriteAyahs] = useState<FavoriteAyah[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_AYAHS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse favorite ayahs from localStorage:', e);
    }
    return [
      {
        surahNumber: 2,
        ayahNumber: 255,
        surahName: 'Al-Baqarah',
        text: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
        translationFr: 'Allah ! Point de divinité à part Lui, le Vivant, Celui qui subsiste par Lui-même "al-Qayyum".',
        translationEn: 'Allah - there is no deity except Him, the Ever-Living, the Sustainer of all existence.'
      }
    ];
  });

  // Persist favorite changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SURAHS, JSON.stringify(favoriteSurahs));
    } catch (e) {
      console.warn('Failed to save favorite surahs to localStorage:', e);
    }
  }, [favoriteSurahs]);

  // Keep favorite surahs & listening history synchronized across browser tabs
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.newValue === null) return;
      if (event.key === STORAGE_KEY_SURAHS) {
        try {
          const parsed = sanitizeFavoriteSurahs(JSON.parse(event.newValue));
          if (parsed !== null) {
            setFavoriteSurahs(parsed);
          }
        } catch (e) {
          console.warn('Failed to sync favorite surahs from storage event:', e);
        }
      } else if (event.key === STORAGE_KEY_HISTORY) {
        try {
          const parsed = sanitizeListeningHistory(JSON.parse(event.newValue));
          if (parsed !== null) {
            setListeningHistory(parsed);
          }
        } catch (e) {
          console.warn('Failed to sync listening history from storage event:', e);
        }
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_AYAHS, JSON.stringify(favoriteAyahs));
    } catch (e) {
      console.warn('Failed to save favorite ayahs to localStorage:', e);
    }
  }, [favoriteAyahs]);

  const toggleFavoriteSurah = useCallback((surahNumber: number) => {
    setFavoriteSurahs(prev => {
      if (prev.includes(surahNumber)) {
        return prev.filter(n => n !== surahNumber);
      } else {
        return [...prev, surahNumber];
      }
    });
  }, []);

  const isFavoriteSurah = useCallback((surahNumber: number) => {
    return favoriteSurahs.includes(surahNumber);
  }, [favoriteSurahs]);

  const toggleFavoriteAyah = useCallback((ayah: {
    surahNumber: number;
    ayahNumber: number;
    surahName?: string;
    text?: string;
    translationFr?: string;
    translationEn?: string;
  }) => {
    setFavoriteAyahs(prev => {
      const exists = prev.some(
        a => a.surahNumber === ayah.surahNumber && a.ayahNumber === ayah.ayahNumber
      );
      if (exists) {
        return prev.filter(
          a => !(a.surahNumber === ayah.surahNumber && a.ayahNumber === ayah.ayahNumber)
        );
      } else {
        return [
          ...prev,
          {
            ...ayah,
            addedAt: Date.now()
          }
        ];
      }
    });
  }, []);

  const isFavoriteAyah = useCallback((surahNumber: number, ayahNumber: number) => {
    return favoriteAyahs.some(
      a => a.surahNumber === surahNumber && a.ayahNumber === ayahNumber
    );
  }, [favoriteAyahs]);

  const clearFavoriteSurahs = useCallback(() => {
    setFavoriteSurahs([]);
  }, []);

  const clearAllFavorites = useCallback(() => {
    setFavoriteSurahs([]);
    setFavoriteAyahs([]);
  }, []);

  // Listening History persisted via localStorage (last 5 listened surahs)
  const STORAGE_KEY_HISTORY = 'quran_listening_history_v1';
  const MAX_HISTORY_ITEMS = 5;

  const sanitizeListeningHistory = (value: unknown): ListeningHistoryItem[] | null => {
    if (!Array.isArray(value)) return null;
    const seen = new Set<number>();
    const sanitized: ListeningHistoryItem[] = [];

    for (const rawItem of value) {
      if (!rawItem || typeof rawItem !== 'object') continue;
      const item = rawItem as Partial<ListeningHistoryItem>;
      if (
        typeof item.surahNumber !== 'number' ||
        !Number.isInteger(item.surahNumber) ||
        item.surahNumber < 1 ||
        item.surahNumber > 114 ||
        seen.has(item.surahNumber)
      ) {
        continue;
      }

      const catalogSurah = all114Surahs.find((s) => s.number === item.surahNumber);
      const surahName =
        typeof item.surahName === 'string' && item.surahName.trim()
          ? item.surahName
          : catalogSurah?.englishName || `Surah ${item.surahNumber}`;
      const surahNameArabic =
        typeof item.surahNameArabic === 'string' && item.surahNameArabic.trim()
          ? item.surahNameArabic
          : catalogSurah?.name || '';
      const frenchName =
        typeof item.frenchName === 'string' && item.frenchName.trim()
          ? item.frenchName
          : catalogSurah?.frenchName || surahName;
      const numberOfAyahs =
        typeof item.numberOfAyahs === 'number' && item.numberOfAyahs > 0
          ? item.numberOfAyahs
          : catalogSurah?.numberOfAyahs || 7;
      const revelationType: 'Meccan' | 'Medinan' =
        item.revelationType === 'Medinan' || item.revelationType === 'Meccan'
          ? item.revelationType
          : catalogSurah?.revelationType || 'Meccan';
      const reciterId =
        typeof item.reciterId === 'string' && item.reciterId.trim()
          ? item.reciterId
          : 'ali-djabir';
      const reciterName =
        typeof item.reciterName === 'string' && item.reciterName.trim()
          ? item.reciterName
          : 'Cheikh Ali Djabir';
      const timestamp =
        typeof item.timestamp === 'number' && Number.isFinite(item.timestamp)
          ? item.timestamp
          : Date.now();
      const lastPosition =
        typeof item.lastPosition === 'number' &&
        Number.isFinite(item.lastPosition) &&
        item.lastPosition >= 0
          ? Math.floor(item.lastPosition)
          : undefined;
      const itemDuration =
        typeof item.duration === 'number' &&
        Number.isFinite(item.duration) &&
        item.duration > 0
          ? Math.floor(item.duration)
          : undefined;

      seen.add(item.surahNumber);
      sanitized.push({
        surahNumber: item.surahNumber,
        surahName,
        surahNameArabic,
        frenchName,
        numberOfAyahs,
        revelationType,
        reciterId,
        reciterName,
        reciterLocalName:
          typeof item.reciterLocalName === 'string' ? item.reciterLocalName : undefined,
        timestamp,
        ...(lastPosition !== undefined ? { lastPosition } : {}),
        ...(itemDuration !== undefined ? { duration: itemDuration } : {})
      });

      if (sanitized.length >= MAX_HISTORY_ITEMS) break;
    }

    return sanitized;
  };

  const defaultListeningHistory: ListeningHistoryItem[] = [
    {
      surahNumber: 1,
      surahName: 'Al-Fatihah',
      surahNameArabic: 'الفاتحة',
      frenchName: "L'Ouverture",
      numberOfAyahs: 7,
      revelationType: 'Meccan',
      reciterId: 'ali-djabir',
      reciterName: 'Cheikh Ali Djabir',
      reciterLocalName: 'علي جابر',
      timestamp: Date.now() - 1000 * 60 * 15,
    },
    {
      surahNumber: 36,
      surahName: 'Ya-Sin',
      surahNameArabic: 'يس',
      frenchName: 'Ya-Sin',
      numberOfAyahs: 83,
      revelationType: 'Meccan',
      reciterId: 'al-afasy',
      reciterName: 'Mishary Rashid Al-Afasy',
      reciterLocalName: 'مشاري راشد العفاسي',
      timestamp: Date.now() - 1000 * 60 * 60 * 2,
    },
    {
      surahNumber: 67,
      surahName: 'Al-Mulk',
      surahNameArabic: 'الملك',
      frenchName: 'La Royauté',
      numberOfAyahs: 30,
      revelationType: 'Meccan',
      reciterId: 'al-ghamdi',
      reciterName: 'Saad Al-Ghamdi',
      reciterLocalName: 'سعد الغامدي',
      timestamp: Date.now() - 1000 * 60 * 60 * 8,
    },
    {
      surahNumber: 18,
      surahName: 'Al-Kahf',
      surahNameArabic: 'الكهف',
      frenchName: 'La Caverne',
      numberOfAyahs: 110,
      revelationType: 'Meccan',
      reciterId: 'al-muaiqly',
      reciterName: 'Maher Al-Muaiqly',
      reciterLocalName: 'ماهر المعيقلي',
      timestamp: Date.now() - 1000 * 60 * 60 * 24,
    },
    {
      surahNumber: 55,
      surahName: 'Ar-Rahman',
      surahNameArabic: 'الرحمن',
      frenchName: 'Le Tout Miséricordieux',
      numberOfAyahs: 78,
      revelationType: 'Medinan',
      reciterId: 'al-sudais',
      reciterName: 'Abdur-Rahman As-Sudais',
      reciterLocalName: 'عبد الرحمن السديس',
      timestamp: Date.now() - 1000 * 60 * 60 * 36,
    }
  ];

  const [listeningHistory, setListeningHistory] = useState<ListeningHistoryItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
      if (raw !== null) {
        const parsed = sanitizeListeningHistory(JSON.parse(raw));
        if (parsed !== null) return parsed;
      }
    } catch (e) {
      console.warn('Failed to parse listening history from localStorage:', e);
    }
    return defaultListeningHistory;
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_HISTORY,
        JSON.stringify(listeningHistory.slice(0, MAX_HISTORY_ITEMS))
      );
    } catch (e) {
      console.warn('Failed to save listening history to localStorage:', e);
    }
  }, [listeningHistory]);

  const updateHistoryProgress = useCallback(
    (surahNumber: number, position: number, trackDuration?: number) => {
      if (!Number.isFinite(position) || position < 0) return;
      const flooredPos = Math.floor(position);
      const flooredDur =
        typeof trackDuration === 'number' && Number.isFinite(trackDuration) && trackDuration > 0
          ? Math.floor(trackDuration)
          : undefined;

      setListeningHistory((prev) => {
        const idx = prev.findIndex((item) => item.surahNumber === surahNumber);
        if (idx === -1) return prev;
        const current = prev[idx];
        const nextDur = flooredDur ?? current.duration;
        if (current.lastPosition === flooredPos && current.duration === nextDur) {
          return prev;
        }
        const updated = [...prev];
        updated[idx] = {
          ...current,
          lastPosition: flooredPos,
          ...(nextDur !== undefined ? { duration: nextDur } : {})
        };
        return updated;
      });
    },
    []
  );

  const addToHistory = useCallback(
    (surah: Surah, reciter?: Reciter, initialPosition?: number) => {
      const targetReciter = reciter || currentReciter;
      setListeningHistory((prev) => {
        const existing = prev.find((item) => item.surahNumber === surah.number);
        const filtered = prev.filter((item) => item.surahNumber !== surah.number);
        const resolvedPosition =
          typeof initialPosition === 'number' && Number.isFinite(initialPosition) && initialPosition >= 0
            ? Math.floor(initialPosition)
            : 0;
        const newItem: ListeningHistoryItem = {
          surahNumber: surah.number,
          surahName: surah.englishName,
          surahNameArabic: surah.name,
          frenchName: surah.frenchName || surah.englishName,
          numberOfAyahs: surah.numberOfAyahs,
          revelationType: surah.revelationType,
          reciterId: targetReciter.id,
          reciterName: targetReciter.name,
          reciterLocalName: targetReciter.localName,
          timestamp: Date.now(),
          lastPosition: resolvedPosition,
          ...(existing?.reciterId === targetReciter.id && existing.duration
            ? { duration: existing.duration }
            : {})
        };
        return [newItem, ...filtered].slice(0, MAX_HISTORY_ITEMS);
      });
    },
    [currentReciter]
  );

  const clearHistory = useCallback(() => {
    setListeningHistory([]);
  }, []);

  const removeFromHistory = useCallback((surahNumber: number) => {
    setListeningHistory(prev => prev.filter(item => item.surahNumber !== surahNumber));
  }, []);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioErrorCountRef = useRef(0);
  const lastErrorTimestampRef = useRef(0);
  const currentSurahRef = useRef<Surah>(currentSurah);
  const currentReciterRef = useRef<Reciter>(currentReciter);
  const pendingSeekRef = useRef<number | null>(null);
  const lastProgressSavedSecRef = useRef<number>(-1);

  useEffect(() => {
    currentSurahRef.current = currentSurah;
  }, [currentSurah]);

  useEffect(() => {
    currentReciterRef.current = currentReciter;
  }, [currentReciter]);

  // Helper format time mm:ss or h:mm:ss for long Surahs
  const formatTime = useCallback((seconds: number) => {
    if (!Number.isFinite(seconds) || seconds < 0) return '00:00';
    const totalSeconds = Math.floor(seconds);
    const hours = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    const formattedMins = mins < 10 ? `0${mins}` : `${mins}`;
    const formattedSecs = secs < 10 ? `0${secs}` : `${secs}`;
    if (hours > 0) {
      return `${hours}:${formattedMins}:${formattedSecs}`;
    }
    return `${formattedMins}:${formattedSecs}`;
  }, []);

  // Compute Audio URL for Surah
  const computeAudioUrl = useCallback((surahNum: number, reciterId: string) => {
    let customUrl = surahAudios[reciterId]?.[surahNum];
    if (customUrl && typeof customUrl === 'string') {
      customUrl = customUrl
        .replace('server11.mp3quran.net/a_jabr', 'server11.mp3quran.net/a_jbr')
        .replace('server11.mp3quran.net/minsh', 'server10.mp3quran.net/minsh')
        .replace('server7.mp3quran.net/ghamdi', 'server7.mp3quran.net/s_gmd');
      return customUrl.replace(/^http:/i, 'https:');
    }
    const server = mp3QuranServers[reciterId] || 'https://server11.mp3quran.net/a_jbr';
    const paddedNumber = String(surahNum).padStart(3, '0');
    return `${server}/${paddedNumber}.mp3`.replace(/^http:/i, 'https:');
  }, [surahAudios]);

  // Audio element initialization (single persistent instance)
  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audioRef.current = audio;

    const updateBuffered = () => {
      if (!audio.buffered || audio.buffered.length === 0) {
        setBufferedTime(0);
        return;
      }
      const cur = audio.currentTime || 0;
      let end = 0;
      for (let i = 0; i < audio.buffered.length; i += 1) {
        const start = audio.buffered.start(i);
        const rangeEnd = audio.buffered.end(i);
        if (cur >= start && cur <= rangeEnd) {
          end = rangeEnd;
          break;
        }
        if (rangeEnd > end) {
          end = rangeEnd;
        }
      }
      setBufferedTime(Number.isFinite(end) ? end : 0);
    };

    const applyPendingSeekIfReady = () => {
      if (pendingSeekRef.current === null) return;
      const trackDur = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (trackDur <= 0) return;
      const target = Math.max(0, Math.min(Math.max(0, trackDur - 1), pendingSeekRef.current));
      pendingSeekRef.current = null;
      audio.currentTime = target;
      setCurrentTime(target);
      lastProgressSavedSecRef.current = Math.floor(target);
    };

    const onTimeUpdate = () => {
      const cur = audio.currentTime;
      setCurrentTime(cur);
      updateBuffered();
      const floored = Math.floor(cur);
      if (floored > 0 && Math.abs(floored - lastProgressSavedSecRef.current) >= 5) {
        lastProgressSavedSecRef.current = floored;
        const trackDur = Number.isFinite(audio.duration) ? audio.duration : 0;
        updateHistoryProgress(currentSurahRef.current.number, cur, trackDur);
      }
    };

    const onDurationChange = () => {
      const nextDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(nextDuration);
      updateBuffered();
      setIsLoading(false);
      applyPendingSeekIfReady();
      if (nextDuration > 0) {
        updateHistoryProgress(
          currentSurahRef.current.number,
          audio.currentTime || 0,
          nextDuration
        );
      }
    };

    const onLoadedMetadata = () => {
      const nextDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
      setDuration(nextDuration);
      updateBuffered();
      setIsLoading(false);
      applyPendingSeekIfReady();
      if (nextDuration > 0) {
        updateHistoryProgress(
          currentSurahRef.current.number,
          audio.currentTime || 0,
          nextDuration
        );
      }
    };

    const onProgress = () => {
      updateBuffered();
    };

    const onWaiting = () => {
      setIsLoading(true);
    };

    const onPlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      applyPendingSeekIfReady();
    };

    const onPause = () => {
      setIsPlaying(false);
      const cur = audio.currentTime;
      const trackDur = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (Number.isFinite(cur) && cur > 0) {
        lastProgressSavedSecRef.current = Math.floor(cur);
        updateHistoryProgress(currentSurahRef.current.number, cur, trackDur);
      }
    };

    const onEnded = () => {
      const trackDur = Number.isFinite(audio.duration) ? audio.duration : 0;
      updateHistoryProgress(currentSurahRef.current.number, 0, trackDur);
      if (audio.loop) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
        return;
      }
      // Auto-play next Surah
      nextSurahInternal();
    };

    const onError = () => {
      setIsLoading(false);
      handleAudioError();
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('progress', onProgress);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('playing', onPlaying);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('progress', onProgress);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('playing', onPlaying);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, []);

  // Handle errors with server fallbacks
  const handleAudioError = () => {
    if (!audioRef.current) return;
    const now = Date.now();
    if (now - lastErrorTimestampRef.current < 600) return;
    lastErrorTimestampRef.current = now;

    const paddedNumber = String(currentSurah.number).padStart(3, '0');
    const backups = backupSurahServers[currentReciter.id] || [];
    const count = audioErrorCountRef.current;

    if (count < backups.length) {
      const backupBase = backups[count];
      const fallbackUrl = backupBase.includes('islamic.network')
        ? `${backupBase}/${currentSurah.number}.mp3`
        : `${backupBase}/${paddedNumber}.mp3`;

      audioErrorCountRef.current += 1;
      setAudioNotice('Connexion au serveur audio alternatif...');
      setTimeout(() => setAudioNotice(null), 3000);

      audioRef.current.src = fallbackUrl;
      audioRef.current.load();
      audioRef.current.play().catch(() => {});
    } else if (count === backups.length && currentReciter.id !== 'al-afasy') {
      const universalFallback = `https://server8.mp3quran.net/afs/${paddedNumber}.mp3`;
      audioErrorCountRef.current += 1;
      setAudioNotice('Bascule vers le flux audio haute disponibilité...');
      setTimeout(() => setAudioNotice(null), 3500);

      audioRef.current.src = universalFallback;
      audioRef.current.load();
      audioRef.current.play().catch(() => {});
    } else {
      setIsPlaying(false);
      audioErrorCountRef.current = 0;
      setAudioNotice('Impossible de lire cet enregistrement. Réessayez ou choisissez un autre récitateur.');
      setTimeout(() => setAudioNotice(null), 5000);
    }
  };

  // Play a specific Surah (optionally resuming at startAtSeconds)
  const playSurah = (surah: Surah, reciter?: Reciter, startAtSeconds?: number) => {
    const targetReciter = reciter || currentReciter;

    // Persist outgoing Surah progress before switching tracks
    if (audioRef.current && audioRef.current.src && currentSurahRef.current.number !== surah.number) {
      const prevTime = audioRef.current.currentTime;
      const prevDur = Number.isFinite(audioRef.current.duration) ? audioRef.current.duration : 0;
      if (Number.isFinite(prevTime) && prevTime > 1) {
        updateHistoryProgress(currentSurahRef.current.number, prevTime, prevDur);
      }
    }

    const validStart =
      typeof startAtSeconds === 'number' && Number.isFinite(startAtSeconds) && startAtSeconds > 0
        ? Math.floor(startAtSeconds)
        : 0;

    setCurrentSurah(surah);
    currentSurahRef.current = surah;
    if (reciter) {
      setCurrentReciter(reciter);
      currentReciterRef.current = reciter;
    }

    // Persist to listening history (max 5 most recent surahs in localStorage)
    addToHistory(surah, targetReciter, validStart);

    setIsPlayerVisible(true);
    setIsMinimized(false);
    setIsLoading(true);
    setCurrentTime(validStart);
    setDuration(0);
    setBufferedTime(0);
    audioErrorCountRef.current = 0;
    pendingSeekRef.current = validStart > 0 ? validStart : null;
    lastProgressSavedSecRef.current = validStart;

    const url = computeAudioUrl(surah.number, targetReciter.id);
    if (audioRef.current) {
      audioRef.current.src = url;
      audioRef.current.playbackRate = playbackRate;
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.muted = isMuted;
      audioRef.current.loop = isLooping;
      audioRef.current.load();

      const playPromise = audioRef.current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            setIsLoading(false);
          })
          .catch((err) => {
            setIsLoading(false);
            if (err.name === 'NotAllowedError') {
              setIsPlaying(false);
              setAudioNotice('Cliquez sur Lecture pour lancer la récitation.');
              setTimeout(() => setAudioNotice(null), 3500);
            } else if (err.name !== 'AbortError') {
              handleAudioError();
            }
          });
      }
    }
  };

  // Toggle Play / Pause
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      setIsPlayerVisible(true);
      if (!audioRef.current.src) {
        playSurah(currentSurah, currentReciter);
      } else {
        const promise = audioRef.current.play();
        if (promise !== undefined) {
          promise
            .then(() => setIsPlaying(true))
            .catch(() => handleAudioError());
        }
      }
    }
  };

  const pause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const resume = () => {
    if (audioRef.current) {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const nextSurahInternal = () => {
    const nextIndex = currentSurah.number < 114 ? currentSurah.number : 0;
    const next = all114Surahs[nextIndex];
    if (next) {
      playSurah(next, currentReciter);
    }
  };

  const nextSurah = () => {
    nextSurahInternal();
  };

  const prevSurah = () => {
    const prevIndex = currentSurah.number > 1 ? currentSurah.number - 2 : 113;
    const prev = all114Surahs[prevIndex];
    if (prev) {
      playSurah(prev, currentReciter);
    }
  };

  const seekTo = (seconds: number) => {
    if (!audioRef.current || !Number.isFinite(seconds)) return;
    const maxDuration =
      Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
        ? audioRef.current.duration
        : duration;
    const clamped =
      maxDuration > 0
        ? Math.max(0, Math.min(maxDuration, seconds))
        : Math.max(0, seconds);
    audioRef.current.currentTime = clamped;
    setCurrentTime(clamped);
    lastProgressSavedSecRef.current = Math.floor(clamped);
    updateHistoryProgress(currentSurahRef.current.number, clamped, maxDuration);
  };

  const skipBy = (deltaSeconds: number) => {
    if (!audioRef.current) return;
    const base = Number.isFinite(audioRef.current.currentTime)
      ? audioRef.current.currentTime
      : currentTime;
    seekTo(base + deltaSeconds);
  };

  const setVolume = (val: number) => {
    const clamped = Math.max(0, Math.min(1, val));
    setVolumeState(clamped);
    if (audioRef.current) {
      audioRef.current.volume = clamped;
      if (clamped > 0 && isMuted) {
        setIsMuted(false);
        audioRef.current.muted = false;
      }
    }
  };

  const toggleMute = () => {
    if (audioRef.current) {
      const next = !isMuted;
      setIsMuted(next);
      audioRef.current.muted = next;
    }
  };

  const toggleLoop = () => {
    const next = !isLooping;
    setIsLooping(next);
    if (audioRef.current) {
      audioRef.current.loop = next;
    }
  };

  const setPlaybackRate = (rate: number) => {
    setPlaybackRateState(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  const setReciter = (reciter: Reciter) => {
    setCurrentReciter(reciter);
    if (isPlaying || isPlayerVisible) {
      playSurah(currentSurah, reciter);
    }
  };

  const closePlayer = () => {
    pause();
    setIsPlayerVisible(false);
  };

  const toggleMinimize = () => {
    setIsMinimized(prev => !prev);
  };

  const openPlayer = () => {
    setIsPlayerVisible(true);
    setIsMinimized(false);
  };

  return (
    <QuranAudioContext.Provider
      value={{
        currentSurah,
        currentReciter,
        isPlaying,
        isLoading,
        currentTime,
        duration,
        bufferedTime,
        volume,
        isMuted,
        isLooping,
        playbackRate,
        isPlayerVisible,
        isMinimized,
        audioNotice,

        // Favorites
        favoriteSurahs,
        favoriteAyahs,
        toggleFavoriteSurah,
        isFavoriteSurah,
        clearFavoriteSurahs,
        toggleFavoriteAyah,
        isFavoriteAyah,
        clearAllFavorites,

        // Listening History
        listeningHistory,
        addToHistory,
        clearHistory,
        removeFromHistory,

        playSurah,
        togglePlay,
        pause,
        resume,
        nextSurah,
        prevSurah,
        seekTo,
        skipBy,
        setVolume,
        toggleMute,
        toggleLoop,
        setPlaybackRate,
        setReciter,
        closePlayer,
        toggleMinimize,
        openPlayer,
        formatTime
      }}
    >
      {children}
    </QuranAudioContext.Provider>
  );
};

export const useQuranAudio = () => {
  const context = useContext(QuranAudioContext);
  if (!context) {
    throw new Error('useQuranAudio must be used within a QuranAudioProvider');
  }
  return context;
};
