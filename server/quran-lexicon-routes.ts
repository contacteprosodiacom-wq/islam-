import { Router, Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface QuranLexiconEntry {
  word: string;
  transliteration: string;
  translation: string;
  root: string;
  grammar: string;
  literalMeaning: string;
  contextualDefinition: string;
  linguisticNuance: string;
  audioUrl?: string | null;
}

interface QuranComWord {
  position: number;
  char_type_name?: string;
  text_uthmani?: string;
  audio_url?: string | null;
  translation?: { text?: string };
  transliteration?: { text?: string };
}

type SupportedLang = 'fr' | 'en' | 'ar';

const MAX_CACHE_ENTRIES = 500;
const lexiconCache = new Map<string, QuranLexiconEntry>();

const MAX_WBW_CACHE_ENTRIES = 300;
const wbwVerseCache = new Map<string, QuranComWord[]>();

// Simple sliding-window IP rate limiter for uncached lexicon queries
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 45;
const ipHits = new Map<string, { count: number; resetAt: number }>();

let sharedAiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  if (!sharedAiClient) {
    sharedAiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 12_000,
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedAiClient;
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  if (ipHits.size > 1000) {
    for (const [key, val] of ipHits.entries()) {
      if (now > val.resetAt) {
        ipHits.delete(key);
      }
    }
  }
  const record = ipHits.get(ip);
  if (!record || now > record.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (record.count >= RATE_LIMIT_MAX_REQUESTS) {
    return false;
  }
  record.count += 1;
  return true;
}

function setCacheEntry(key: string, entry: QuranLexiconEntry) {
  if (lexiconCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = lexiconCache.keys().next().value;
    if (oldestKey) {
      lexiconCache.delete(oldestKey);
    }
  }
  lexiconCache.set(key, entry);
}

function isValidLang(value: unknown): value is SupportedLang {
  return value === 'fr' || value === 'en' || value === 'ar';
}

function sanitizeShortText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim().slice(0, maxLen);
}

function stripArabicDiacritics(value: string): string {
  return value
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .trim();
}

async function fetchQuranComWords(
  surahNumber: number,
  ayahNumber: number,
  lang: SupportedLang
): Promise<QuranComWord[]> {
  const key = `${lang}:${surahNumber}:${ayahNumber}`;
  const cached = wbwVerseCache.get(key);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const url = `https://api.quran.com/api/v4/verses/by_key/${surahNumber}:${ayahNumber}?words=true&language=${lang}&word_fields=text_uthmani`;
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as { verse?: { words?: QuranComWord[] } };
    const words = Array.isArray(data?.verse?.words)
      ? data.verse.words.filter((w) => w.char_type_name === 'word')
      : [];
    if (wbwVerseCache.size >= MAX_WBW_CACHE_ENTRIES) {
      const oldest = wbwVerseCache.keys().next().value;
      if (oldest) wbwVerseCache.delete(oldest);
    }
    wbwVerseCache.set(key, words);
    return words;
  } catch {
    return [];
  }
}

function matchQuranComWord(
  words: QuranComWord[],
  targetWord: string,
  wordIndex?: number
): QuranComWord | null {
  if (!words.length) return null;
  const targetNorm = stripArabicDiacritics(targetWord);

  if (
    typeof wordIndex === 'number' &&
    Number.isInteger(wordIndex) &&
    wordIndex >= 0 &&
    wordIndex < words.length
  ) {
    const byPos = words[wordIndex];
    if (byPos?.text_uthmani && stripArabicDiacritics(byPos.text_uthmani) === targetNorm) {
      return byPos;
    }
  }

  const exactMatch = words.find(
    (w) => w.text_uthmani && stripArabicDiacritics(w.text_uthmani) === targetNorm
  );
  if (exactMatch) return exactMatch;

  if (
    typeof wordIndex === 'number' &&
    Number.isInteger(wordIndex) &&
    wordIndex >= 0 &&
    wordIndex < words.length
  ) {
    return words[wordIndex];
  }
  return null;
}

function buildLanguageInstruction(lang: SupportedLang): string {
  if (lang === 'ar') {
    return 'Write all explanations, translation, grammar, literalMeaning, contextualDefinition, and linguisticNuance in clear, classical-friendly Modern Standard Arabic.';
  }
  if (lang === 'en') {
    return 'Write translation, grammar, literalMeaning, contextualDefinition, and linguisticNuance in clear, respectful English.';
  }
  return 'Write translation, grammar, literalMeaning, contextualDefinition, and linguisticNuance in clear, respectful French.';
}

export function createQuranLexiconRouter(): Router {
  const router = Router();

  router.post('/lexicon', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const word = sanitizeShortText(body.word, 60);
      const surahName = sanitizeShortText(body.surahName, 80);
      const verseArabic = sanitizeShortText(body.verseArabic, 2000);
      const verseTranslation = sanitizeShortText(body.verseTranslation, 2000);
      const surahNumber = Number(body.surahNumber);
      const ayahNumber = Number(body.ayahNumber);
      const wordIndex = typeof body.wordIndex === 'number' ? body.wordIndex : undefined;
      const lang: SupportedLang = isValidLang(body.lang) ? body.lang : 'fr';

      if (!word || !/[\u0621-\u064A\u0671-\u06D3]/.test(word)) {
        res.status(400).json({
          error:
            lang === 'ar'
              ? 'يرجى تحديد كلمة عربية صالحة.'
              : lang === 'en'
                ? 'Please select a valid Arabic word.'
                : 'Veuillez sélectionner un mot arabe valide.',
        });
        return;
      }

      if (
        !Number.isInteger(surahNumber) ||
        surahNumber < 1 ||
        surahNumber > 114 ||
        !Number.isInteger(ayahNumber) ||
        ayahNumber < 1 ||
        ayahNumber > 286
      ) {
        res.status(400).json({
          error:
            lang === 'ar'
              ? 'مرجع السورة أو الآية غير صالح.'
              : lang === 'en'
                ? 'Invalid Surah or Ayah reference.'
                : 'Référence de sourate ou de verset invalide.',
        });
        return;
      }

      const cacheKey = `${lang}:${surahNumber}:${ayahNumber}:${word}`;
      const cached = lexiconCache.get(cacheKey);
      if (cached) {
        res.json({ entry: cached, cached: true });
        return;
      }

      const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
      if (!checkRateLimit(clientIp)) {
        res.status(429).json({
          error:
            lang === 'ar'
              ? 'تم تجاوز عدد الطلبات المسموح به مؤقتاً. يرجى الانتظار قليلاً.'
              : lang === 'en'
                ? 'Too many lexicon lookups. Please wait a moment and try again.'
                : 'Trop de recherches rapides dans le lexique. Patientez quelques secondes.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            lang === 'ar'
              ? 'خدمة المعجم غير مفعّلة حالياً على الخادم.'
              : lang === 'en'
                ? 'Lexicon service is not configured on the server.'
                : 'Le service de lexique n’est pas configuré sur le serveur.',
        });
        return;
      }

      // Fetch authentic Quran.com word-by-word metadata & audio in parallel
      const wbwPromise = fetchQuranComWords(surahNumber, ayahNumber, lang);

      const prompt = [
        `Analyze the following Quranic Arabic word in its exact verse context:`,
        `- Selected Arabic word: ${word}`,
        `- Surah: ${surahNumber}${surahName ? ` (${surahName})` : ''}`,
        `- Ayah: ${ayahNumber}`,
        verseArabic ? `- Full Arabic verse: ${verseArabic}` : '',
        verseTranslation ? `- Reference verse translation: ${verseTranslation}` : '',
        `Provide an accurate, scholarly, concise Quranic lexicographical entry grounded in classical Arabic tafsir and lexicography (such as Mufradat al-Raghib al-Isfahani and Lisan al-Arab).`,
      ]
        .filter(Boolean)
        .join('\n');

      const systemInstruction =
        `You are a specialist in Quranic Arabic lexicography and morphology (Sarf & Nahw). ` +
        `${buildLanguageInstruction(lang)} ` +
        `Be faithful to classical Quranic scholarship, accurate, concise, and clear for learners. ` +
        `Return strictly valid JSON matching the schema. Keep contextualDefinition to 2-3 clear sentences and linguisticNuance to 1-2 sentences.`;

      const responseSchema = {
        type: Type.OBJECT,
        properties: {
          word: {
            type: Type.STRING,
            description: 'The vocalized Quranic Arabic word being analyzed.',
          },
          transliteration: {
            type: Type.STRING,
            description: 'Clean phonetic Latin transliteration (e.g. Ar-Rahmân).',
          },
          translation: {
            type: Type.STRING,
            description: 'Concise, accurate translation of the word in this exact verse.',
          },
          root: {
            type: Type.STRING,
            description:
              'Spaced Arabic triliteral/quadriliteral root (e.g. ر ح م) or "—" for indeclinable particles/pronouns.',
          },
          grammar: {
            type: Type.STRING,
            description:
              'Concise grammatical category and form (e.g. Nom défini, Verbe accompli 3e pers., Particule).',
          },
          literalMeaning: {
            type: Type.STRING,
            description: 'Core literal or etymological sense of the root/word.',
          },
          contextualDefinition: {
            type: Type.STRING,
            description:
              'Clear 2-3 sentence explanation of the word meaning specifically within this verse context.',
          },
          linguisticNuance: {
            type: Type.STRING,
            description:
              'Brief 1-2 sentence Quranic linguistic, morphological, or rhetorical insight.',
          },
        },
        required: [
          'word',
          'transliteration',
          'translation',
          'root',
          'grammar',
          'literalMeaning',
          'contextualDefinition',
          'linguisticNuance',
        ],
      };

      let response;
      try {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: prompt,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema,
          },
        });
      } catch (primaryErr: any) {
        const primaryStatus = typeof primaryErr?.status === 'number' ? primaryErr.status : 0;
        console.warn(
          `Primary lexicon model unavailable (status ${primaryStatus}), trying gemini-3.1-flash-lite`
        );
        if (primaryStatus === 503 || primaryStatus === 500 || primaryStatus === 504 || primaryStatus === 404) {
          response = await ai.models.generateContent({
            model: 'gemini-3.1-flash-lite',
            contents: prompt,
            config: {
              thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
              systemInstruction,
              responseMimeType: 'application/json',
              responseSchema,
            },
          });
        } else {
          throw primaryErr;
        }
      }

      const wbwWords = await wbwPromise;
      const matchedWbw = matchQuranComWord(wbwWords, word, wordIndex);
      const audioUrl = matchedWbw?.audio_url
        ? `https://audio.qurancdn.com/${matchedWbw.audio_url.replace(/^\/+/, '')}`
        : null;

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error:
            lang === 'ar'
              ? 'تعذر استخراج تعريف الكلمة حالياً. يرجى المحاولة مرة أخرى.'
              : lang === 'en'
                ? 'Could not retrieve the word definition right now. Please try again.'
                : 'Impossible de récupérer la définition pour le moment. Veuillez réessayer.',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as Partial<QuranLexiconEntry>;
      const entry: QuranLexiconEntry = {
        word: sanitizeShortText(parsed.word, 80) || word,
        transliteration:
          sanitizeShortText(parsed.transliteration, 120) ||
          sanitizeShortText(matchedWbw?.transliteration?.text, 120) ||
          '—',
        translation:
          sanitizeShortText(parsed.translation, 200) ||
          sanitizeShortText(matchedWbw?.translation?.text, 200) ||
          '—',
        root: sanitizeShortText(parsed.root, 40) || '—',
        grammar: sanitizeShortText(parsed.grammar, 140) || '—',
        literalMeaning: sanitizeShortText(parsed.literalMeaning, 400) || '—',
        contextualDefinition: sanitizeShortText(parsed.contextualDefinition, 1000) || '—',
        linguisticNuance: sanitizeShortText(parsed.linguisticNuance, 600) || '',
        audioUrl,
      };

      setCacheEntry(cacheKey, entry);
      res.json({ entry, cached: false });
    } catch (err: any) {
      const status = typeof err?.status === 'number' ? err.status : 502;
      console.error('Quran lexicon lookup failed:', status, err instanceof Error ? err.message : err);

      if (status === 429) {
        res.status(429).json({
          error: 'Le service de lexique est momentanément saturé. Veuillez réessayer dans un instant.',
        });
        return;
      }

      res.status(status >= 400 && status < 600 ? status : 502).json({
        error: 'Impossible de charger la définition contextuelle de ce mot. Veuillez réessayer.',
      });
    }
  });

  return router;
}
