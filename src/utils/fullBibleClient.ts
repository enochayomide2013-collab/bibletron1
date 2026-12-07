import { BIBLE_BOOKS, BOOK_MAP } from '../data/bibleBooks.ts';
import type { BibleVerse, TranslationId } from '../types/bibletron.ts';
import { safeParseResponseJson } from './safeJson.ts';

type CompactBibleData = Record<string, [number, string][][]>;

const clientBibleCache = new Map<TranslationId, CompactBibleData>();

const SEARCH_STOP_WORDS = new Set([
  'where', 'does', 'did', 'do', 'what', 'how', 'when', 'why', 'who', 'which', 'whom',
  'talk', 'talks', 'talking', 'speak', 'speaks', 'spoke', 'say', 'says', 'said',
  'teach', 'teaches', 'taught', 'bible', 'scripture', 'verse', 'verses', 'chapter',
  'find', 'search', 'show', 'tell', 'mean', 'about', 'the', 'and', 'for', 'with',
  'from', 'that', 'this', 'those', 'these', 'into', 'upon', 'have', 'has', 'had',
  'are', 'was', 'were', 'will', 'would', 'can', 'could', 'should', 'jesus', 'god',
]);

function normalizeTranslation(t: TranslationId): TranslationId {
  return t === 'WEB' || t === 'BBE' || t === 'ASV' ? t : 'KJV';
}

function findBookByQuery(rawBook: string) {
  const clean = rawBook.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!clean) return undefined;
  if (clean === 'psalm' || clean === 'ps' || clean === 'psa') return BOOK_MAP.PSA;
  if (clean === 'song of songs' || clean === 'song' || clean === 'sos') return BOOK_MAP.SNG;
  return (
    BIBLE_BOOKS.find((b) => b.name.toLowerCase() === clean) ||
    BIBLE_BOOKS.find((b) => b.bookId.toLowerCase() === clean) ||
    BIBLE_BOOKS.find((b) => b.name.toLowerCase().startsWith(clean))
  );
}

export async function loadClientBibleTranslation(
  translation: TranslationId
): Promise<CompactBibleData | null> {
  const validTrans = normalizeTranslation(translation);
  if (clientBibleCache.has(validTrans)) {
    return clientBibleCache.get(validTrans)!;
  }

  try {
    const resp = await fetch(`/bibles/${validTrans}.json`);
    if (!resp.ok) return null;
    const data = await safeParseResponseJson<CompactBibleData>(resp);
    if (data && typeof data === 'object' && data.GEN) {
      clientBibleCache.set(validTrans, data);
      return data;
    }
  } catch {
    // ignore fetch error
  }
  return null;
}

export async function fetchClientFullBibleChapter(
  bookId: string,
  chapter: number,
  translation: TranslationId
): Promise<BibleVerse[] | null> {
  const upperId = bookId.toUpperCase();
  const book = BOOK_MAP[upperId];
  if (!book || chapter < 1 || chapter > book.chapterCount) return null;

  const corpus = await loadClientBibleTranslation(translation);
  if (!corpus || !Array.isArray(corpus[upperId])) return null;

  const chapVerses = corpus[upperId][chapter - 1];
  if (!Array.isArray(chapVerses) || chapVerses.length === 0) return null;

  return chapVerses.map(([verseNum, text]) => ({
    translationId: normalizeTranslation(translation),
    bookId: upperId,
    bookName: book.name,
    chapter,
    verse: verseNum,
    text,
    reference: `${book.name} ${chapter}:${verseNum}`,
  }));
}

export async function searchClientFullBible(
  query: string,
  translation: TranslationId,
  limit = 25
): Promise<BibleVerse[]> {
  const cleanQuery = query.trim();
  const qLower = cleanQuery.toLowerCase();
  if (!qLower) return [];

  const validTrans = normalizeTranslation(translation);
  const corpus = await loadClientBibleTranslation(validTrans);
  if (!corpus) return [];

  // 1. Direct reference match (supports multi-word books & verse ranges e.g. "Song of Solomon 2:1", "Genesis 1:1-3")
  const refMatch = cleanQuery.match(/^(\d?\s?[A-Za-z][A-Za-z\s]{1,24}?)\s+(\d+)(?::(\d+)(?:\s*-\s*(\d+))?)?$/);
  if (refMatch) {
    const chap = Math.max(1, Number(refMatch[2]));
    const verseStart = refMatch[3] ? Number(refMatch[3]) : undefined;
    const verseEnd = refMatch[4] ? Number(refMatch[4]) : verseStart;
    const matchedBook = findBookByQuery(refMatch[1]);
    if (matchedBook && chap <= matchedBook.chapterCount) {
      const chapVerses = corpus[matchedBook.bookId]?.[chap - 1];
      if (Array.isArray(chapVerses)) {
        const mapped = chapVerses.map(([vNum, text]) => ({
          translationId: validTrans,
          bookId: matchedBook.bookId,
          bookName: matchedBook.name,
          chapter: chap,
          verse: vNum,
          text,
          reference: `${matchedBook.name} ${chap}:${vNum}`,
        }));
        const filtered = verseStart
          ? mapped.filter((v) => v.verse >= verseStart && v.verse <= (verseEnd || verseStart))
          : mapped;
        if (filtered.length > 0) return filtered.slice(0, limit);
      }
    }
  }

  // 2. Standalone book name match (e.g. "Obadiah" or "Ruth")
  const bookOnly = findBookByQuery(cleanQuery);
  if (bookOnly && qLower.length >= 3) {
    const chapVerses = corpus[bookOnly.bookId]?.[0];
    if (Array.isArray(chapVerses)) {
      return chapVerses.slice(0, limit).map(([vNum, text]) => ({
        translationId: validTrans,
        bookId: bookOnly.bookId,
        bookName: bookOnly.name,
        chapter: 1,
        verse: vNum,
        text,
        reference: `${bookOnly.name} 1:${vNum}`,
      }));
    }
  }

  // 3. Phrase + natural-language keyword scoring across all 66 books
  const rawTokens = qLower
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 3);
  const meaningfulTokens = rawTokens.filter((t) => !SEARCH_STOP_WORDS.has(t));
  const keywords = meaningfulTokens.length > 0 ? meaningfulTokens : rawTokens;
  const expandedKeywords = keywords.map((k) => (k === 'forgiveness' ? 'forgiv' : k));

  const exactHits: BibleVerse[] = [];
  const scoredHits: { score: number; verse: BibleVerse }[] = [];

  for (const book of BIBLE_BOOKS) {
    const chapters = corpus[book.bookId];
    if (!chapters) continue;
    for (let cIdx = 0; cIdx < chapters.length; cIdx++) {
      const verses = chapters[cIdx];
      for (let vIdx = 0; vIdx < verses.length; vIdx++) {
        const [verseNum, text] = verses[vIdx];
        const lower = text.toLowerCase();
        if (lower.includes(qLower)) {
          exactHits.push({
            translationId: validTrans,
            bookId: book.bookId,
            bookName: book.name,
            chapter: cIdx + 1,
            verse: verseNum,
            text,
            reference: `${book.name} ${cIdx + 1}:${verseNum}`,
          });
          if (exactHits.length >= limit) return exactHits;
        } else if (expandedKeywords.length > 0) {
          let matchScore = 0;
          for (const kw of expandedKeywords) {
            if (lower.includes(kw)) matchScore += 1;
          }
          if (matchScore > 0) {
            const isGospelBoost =
              qLower.includes('jesus') && ['MAT', 'MRK', 'LUK', 'JHN'].includes(book.bookId) ? 1.5 : 0;
            scoredHits.push({
              score: matchScore + isGospelBoost,
              verse: {
                translationId: validTrans,
                bookId: book.bookId,
                bookName: book.name,
                chapter: cIdx + 1,
                verse: verseNum,
                text,
                reference: `${book.name} ${cIdx + 1}:${verseNum}`,
              },
            });
          }
        }
      }
    }
  }

  scoredHits.sort((a, b) => b.score - a.score);
  return [...exactHits, ...scoredHits.map((s) => s.verse)].slice(0, limit);
}
