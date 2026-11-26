import React, { useMemo } from 'react';
import { Language } from '../types';
import { islamicGlossaryData, GlossaryTerm } from '../data/islamic-glossary';

interface PatternEntry {
  normalized: string;
  isArabic: boolean;
  term: GlossaryTerm;
}

const ARABIC_DIACRITICS_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;
const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;
const LATIN_WORD_CHAR_REGEX = /[A-Za-zÀ-ÖØ-öø-ÿ0-9]/;

function normalizeLatinChar(ch: string): string {
  return ch
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`ʾʿ]/g, "'");
}

function normalizeLatinString(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘`ʾʿ]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeArabicString(str: string): string {
  return str
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[إأآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

// Build once from the local database (longest patterns first so compound terms match first)
const COMPILED_PATTERNS: PatternEntry[] = (() => {
  const seen = new Set<string>();
  const list: PatternEntry[] = [];

  const register = (raw: string, term: GlossaryTerm) => {
    const trimmed = raw.trim();
    if (!trimmed || trimmed.length < 3) return;
    const isArabic = ARABIC_CHAR_REGEX.test(trimmed);
    const normalized = isArabic ? normalizeArabicString(trimmed) : normalizeLatinString(trimmed);
    if (!normalized || normalized.length < 3) return;
    const dedupeKey = `${isArabic ? 'ar' : 'la'}:${normalized}`;
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    list.push({ normalized, isArabic, term });
  };

  for (const term of islamicGlossaryData) {
    register(term.termAr, term);
    register(term.transliteration, term);
    if (Array.isArray(term.aliases)) {
      for (const alias of term.aliases) {
        register(alias, term);
      }
    }
  }

  // Longest patterns first so "Sadaqa Jariya" matches before "Sadaqa"
  list.sort((a, b) => b.normalized.length - a.normalized.length);
  return list;
})();

interface IndexedString {
  norm: string;
  /** origIndex[i] is the index in the original string corresponding to norm[i] */
  origStart: number[];
  /** origEnd[i] is the exclusive end index in the original string for norm[i] (including trailing diacritics) */
  origEnd: number[];
}

function buildArabicIndex(text: string): IndexedString {
  let norm = '';
  const origStart: number[] = [];
  const origEnd: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (ARABIC_DIACRITICS_REGEX.test(ch)) {
      if (origEnd.length > 0) {
        origEnd[origEnd.length - 1] = i + 1;
      }
      continue;
    }
    const mapped =
      ch === 'إ' || ch === 'أ' || ch === 'آ' || ch === 'ٱ'
        ? 'ا'
        : ch === 'ى'
          ? 'ي'
          : ch;
    norm += mapped;
    origStart.push(i);
    origEnd.push(i + 1);
  }
  return { norm, origStart, origEnd };
}

function buildLatinIndex(text: string): IndexedString {
  let norm = '';
  const origStart: number[] = [];
  const origEnd: number[] = [];

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    const mapped = normalizeLatinChar(ch);
    if (!mapped) {
      if (origEnd.length > 0) {
        origEnd[origEnd.length - 1] = i + 1;
      }
      continue;
    }
    for (let k = 0; k < mapped.length; k += 1) {
      norm += mapped[k];
      origStart.push(i);
      origEnd.push(i + 1);
    }
  }
  return { norm, origStart, origEnd };
}

interface TextSegment {
  type: 'text' | 'term';
  value: string;
  term?: GlossaryTerm;
}

interface RawMatch {
  start: number;
  end: number;
  term: GlossaryTerm;
}

function findLexiconMatches(text: string): RawMatch[] {
  if (!text) return [];
  const hasArabic = ARABIC_CHAR_REGEX.test(text);
  const latinIndex = buildLatinIndex(text);
  const arabicIndex = hasArabic ? buildArabicIndex(text) : null;

  const candidates: RawMatch[] = [];

  for (const pattern of COMPILED_PATTERNS) {
    if (pattern.isArabic) {
      if (!arabicIndex) continue;
      let searchFrom = 0;
      while (searchFrom < arabicIndex.norm.length) {
        const pos = arabicIndex.norm.indexOf(pattern.normalized, searchFrom);
        if (pos === -1) break;
        const endPos = pos + pattern.normalized.length;

        // Check Arabic word boundaries (allow leading single-letter Arabic prepositions و ب ل ك ف)
        const prevChar = pos > 0 ? arabicIndex.norm[pos - 1] : '';
        const nextChar = endPos < arabicIndex.norm.length ? arabicIndex.norm[endPos] : '';
        const prevIsArabicLetter = /[\u0621-\u064A]/.test(prevChar);
        const nextIsArabicLetter = /[\u0621-\u064A]/.test(nextChar);

        const prevBeforePrev = pos > 1 ? arabicIndex.norm[pos - 2] : '';
        const allowedPrefix =
          prevIsArabicLetter &&
          /^[وبلكف]$/.test(prevChar) &&
          !/[\u0621-\u064A]/.test(prevBeforePrev);

        if ((!prevIsArabicLetter || allowedPrefix) && !nextIsArabicLetter) {
          const origStart = arabicIndex.origStart[pos];
          const origEnd = arabicIndex.origEnd[endPos - 1];
          candidates.push({ start: origStart, end: origEnd, term: pattern.term });
        }
        searchFrom = endPos;
      }
    } else {
      let searchFrom = 0;
      while (searchFrom < latinIndex.norm.length) {
        const pos = latinIndex.norm.indexOf(pattern.normalized, searchFrom);
        if (pos === -1) break;
        const endPos = pos + pattern.normalized.length;

        const prevChar = pos > 0 ? latinIndex.norm[pos - 1] : '';
        const nextChar = endPos < latinIndex.norm.length ? latinIndex.norm[endPos] : '';
        const prevIsWord = prevChar ? LATIN_WORD_CHAR_REGEX.test(prevChar) : false;
        const nextIsWord = nextChar ? LATIN_WORD_CHAR_REGEX.test(nextChar) : false;

        if (!prevIsWord && !nextIsWord) {
          const origStart = latinIndex.origStart[pos];
          const origEnd = latinIndex.origEnd[endPos - 1];
          candidates.push({ start: origStart, end: origEnd, term: pattern.term });
        }
        searchFrom = endPos;
      }
    }
  }

  // Sort by earliest start, then longest span first, and resolve non-overlapping matches
  candidates.sort((a, b) => a.start - b.start || (b.end - b.start) - (a.end - a.start));

  const resolved: RawMatch[] = [];
  let cursor = 0;
  for (const match of candidates) {
    if (match.start >= cursor) {
      resolved.push(match);
      cursor = match.end;
    }
  }
  return resolved;
}

export function extractLexiconTermsFromText(text: string): GlossaryTerm[] {
  const matches = findLexiconMatches(text);
  const seen = new Set<string>();
  const uniqueTerms: GlossaryTerm[] = [];
  for (const match of matches) {
    if (!seen.has(match.term.id)) {
      seen.add(match.term.id);
      uniqueTerms.push(match.term);
    }
  }
  return uniqueTerms;
}

interface LexiconAnnotatedTextProps {
  text: string;
  lang: Language;
  enabled?: boolean;
  onSelectTerm: (term: GlossaryTerm, matchedText: string) => void;
}

export default function LexiconAnnotatedText({
  text,
  lang,
  enabled = true,
  onSelectTerm,
}: LexiconAnnotatedTextProps) {
  const segments = useMemo<TextSegment[]>(() => {
    if (!enabled || !text) {
      return [{ type: 'text', value: text }];
    }
    const matches = findLexiconMatches(text);
    if (matches.length === 0) {
      return [{ type: 'text', value: text }];
    }

    const result: TextSegment[] = [];
    let cursor = 0;
    for (const match of matches) {
      if (match.start > cursor) {
        result.push({ type: 'text', value: text.slice(cursor, match.start) });
      }
      result.push({
        type: 'term',
        value: text.slice(match.start, match.end),
        term: match.term,
      });
      cursor = match.end;
    }
    if (cursor < text.length) {
      result.push({ type: 'text', value: text.slice(cursor) });
    }
    return result;
  }, [text, enabled]);

  const tooltip =
    lang === 'ar'
      ? 'انقر لفتح تعريف المصطلح في المعجم'
      : lang === 'en'
        ? 'Click to open term in Lexicon'
        : 'Cliquer pour ouvrir la définition dans le Lexique';

  return (
    <>
      {segments.map((seg, idx) => {
        if (seg.type === 'term' && seg.term) {
          const matchedTerm = seg.term;
          return (
            <button
              key={`${matchedTerm.id}-${idx}`}
              type="button"
              onClick={() => onSelectTerm(matchedTerm, seg.value)}
              title={`${matchedTerm.termAr} (${matchedTerm.transliteration}) — ${tooltip}`}
              className="inline font-semibold text-emerald-main hover:text-gold-dark bg-gold-main/10 hover:bg-gold-main/25 border-b-2 border-dotted border-gold-dark/70 rounded px-1 py-0.5 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-main"
            >
              {seg.value}
            </button>
          );
        }
        return <React.Fragment key={idx}>{seg.value}</React.Fragment>;
      })}
    </>
  );
}
