import { BIBLE_BOOKS, BOOK_MAP } from '../data/bibleBooks.ts';
import {
  BIBLE_WORLD_LOCATIONS,
  BIBLICAL_CHARACTERS,
  BIBLICAL_EVENTS,
  DISCOVERY_MISSIONS,
} from '../data/bibleWorldData.ts';
import {
  ACADEMY_COURSES,
  QUIZ_QUESTION_BANK,
  TIMELINE_PERIODS,
} from '../data/ecosystemData.ts';
import { getAllBuiltinChapterKeys, getBuiltinChapter } from '../data/scriptureCorpus.ts';
import {
  AIConversation,
  AIMessage,
  AIMode,
  BibleBook,
  BibleVerse,
  BiblicalCharacter,
  BiblicalEvent,
  BiblicalLocation,
  ScriptureReference,
  TimelinePeriod,
  TranslationId,
} from '../types/bibletron.ts';
import { safeJsonParse } from './safeJson.ts';

const DOWNLOADED_CHAPTERS_KEY = 'bibletron_downloaded_chapters_v1';
const OFFLINE_AI_CONVS_KEY = 'bibletron_offline_ai_convs_v1';

let corpusMutationVersion = 1;

export interface DownloadedChapterRecord {
  key: string; // e.g. JHN:3
  bookId: string;
  bookName: string;
  chapter: number;
  translation: TranslationId;
  verses: BibleVerse[];
  downloadedAt: string;
  source: 'device-pack' | 'downloaded';
}

function safeReadDownloadedMap(): Record<string, DownloadedChapterRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DOWNLOADED_CHAPTERS_KEY);
    if (!raw) return {};
    const parsed = safeJsonParse<Record<string, DownloadedChapterRecord>>(raw, {});
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDownloadedChapter(
  bookId: string,
  bookName: string,
  chapter: number,
  translation: TranslationId,
  verses: BibleVerse[],
  source: 'device-pack' | 'downloaded' = 'downloaded'
): void {
  if (typeof window === 'undefined' || !verses.length) return;
  try {
    const map = safeReadDownloadedMap();
    const key = `${bookId.toUpperCase()}:${chapter}`;
    map[key] = {
      key,
      bookId: bookId.toUpperCase(),
      bookName,
      chapter,
      translation,
      verses,
      downloadedAt: new Date().toISOString(),
      source,
    };
    window.localStorage.setItem(DOWNLOADED_CHAPTERS_KEY, JSON.stringify(map));
    corpusMutationVersion += 1;
  } catch {
    // ignore storage quota failure
  }
}

export function getDownloadedChapter(
  bookId: string,
  chapter: number,
  translation: TranslationId
): DownloadedChapterRecord | null {
  const upper = bookId.toUpperCase();
  const key = `${upper}:${chapter}`;
  const map = safeReadDownloadedMap();
  if (map[key] && map[key].verses?.length > 0 && map[key].translation === translation) {
    return map[key];
  }
  const book = BOOK_MAP[upper];
  if (!book) return null;
  const builtin = getBuiltinChapter(upper, book.name, chapter, translation);
  if (builtin) {
    return {
      key,
      bookId: upper,
      bookName: book.name,
      chapter,
      translation,
      verses: builtin,
      downloadedAt: 'Built-in Device Pack',
      source: 'device-pack',
    };
  }
  if (map[key] && map[key].verses?.length > 0) {
    return map[key];
  }
  return null;
}

export function listDownloadedChapters(translation: TranslationId): DownloadedChapterRecord[] {
  const map = safeReadDownloadedMap();
  const combined = new Map<string, DownloadedChapterRecord>();

  for (const item of getAllBuiltinChapterKeys()) {
    const book = BOOK_MAP[item.bookId];
    if (!book) continue;
    const key = `${item.bookId}:${item.chapter}`;
    const builtin = getBuiltinChapter(item.bookId, book.name, item.chapter, translation);
    if (builtin) {
      combined.set(key, {
        key,
        bookId: item.bookId,
        bookName: book.name,
        chapter: item.chapter,
        translation,
        verses: builtin,
        downloadedAt: 'Device Pack',
        source: 'device-pack',
      });
    }
  }

  for (const [key, rec] of Object.entries(map)) {
    if (rec && rec.verses?.length > 0) {
      combined.set(key, rec);
    }
  }

  return Array.from(combined.values()).sort((a, b) => {
    const orderA = BOOK_MAP[a.bookId]?.bookNumber || 999;
    const orderB = BOOK_MAP[b.bookId]?.bookNumber || 999;
    if (orderA !== orderB) return orderA - orderB;
    return a.chapter - b.chapter;
  });
}

export function loadOfflineAIConversations(): AIConversation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OFFLINE_AI_CONVS_KEY);
    if (!raw) return [];
    const parsed = safeJsonParse<AIConversation[]>(raw, []);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOfflineAIConversations(list: AIConversation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_AI_CONVS_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // ignore storage error
  }
}

// ============================================================================
// 1. COMPREHENSIVE 66-BOOK ALIASES & MULTI-REFERENCE PARSER
// ============================================================================

const BOOK_ALIASES: Record<string, string> = {
  // Old Testament
  genesis: 'GEN', gen: 'GEN', ge: 'GEN', gn: 'GEN',
  exodus: 'EXO', exod: 'EXO', exo: 'EXO', ex: 'EXO',
  leviticus: 'LEV', lev: 'LEV', le: 'LEV', lv: 'LEV',
  numbers: 'NUM', num: 'NUM', nu: 'NUM', nm: 'NUM',
  deuteronomy: 'DEU', deut: 'DEU', deu: 'DEU', dt: 'DEU',
  joshua: 'JOS', josh: 'JOS', jos: 'JOS',
  judges: 'JDG', judg: 'JDG', jdg: 'JDG', jg: 'JDG',
  ruth: 'RUT', rth: 'RUT', ru: 'RUT',
  '1 samuel': '1SA', '1samuel': '1SA', '1 sam': '1SA', '1sam': '1SA', '1 sa': '1SA', '1sa': '1SA', 'i samuel': '1SA',
  '2 samuel': '2SA', '2samuel': '2SA', '2 sam': '2SA', '2sam': '2SA', '2 sa': '2SA', '2sa': '2SA', 'ii samuel': '2SA',
  '1 kings': '1KI', '1kings': '1KI', '1 kgs': '1KI', '1kgs': '1KI', '1 ki': '1KI', '1ki': '1KI', 'i kings': '1KI',
  '2 kings': '2KI', '2kings': '2KI', '2 kgs': '2KI', '2kgs': '2KI', '2 ki': '2KI', '2ki': '2KI', 'ii kings': '2KI',
  '1 chronicles': '1CH', '1chronicles': '1CH', '1 chr': '1CH', '1chr': '1CH', '1 ch': '1CH', '1ch': '1CH',
  '2 chronicles': '2CH', '2chronicles': '2CH', '2 chr': '2CH', '2chr': '2CH', '2 ch': '2CH', '2ch': '2CH',
  ezra: 'EZR', ezr: 'EZR',
  nehemiah: 'NEH', neh: 'NEH', ne: 'NEH',
  esther: 'EST', esth: 'EST', est: 'EST',
  job: 'JOB', jb: 'JOB',
  psalms: 'PSA', psalm: 'PSA', psa: 'PSA', psm: 'PSA', ps: 'PSA',
  proverbs: 'PRO', prov: 'PRO', pro: 'PRO', prv: 'PRO', pr: 'PRO',
  ecclesiastes: 'ECC', eccl: 'ECC', ecc: 'ECC', qoheleth: 'ECC',
  'song of solomon': 'SNG', 'song of songs': 'SNG', song: 'SNG', sos: 'SNG', sng: 'SNG', canticles: 'SNG',
  isaiah: 'ISA', isa: 'ISA', is: 'ISA',
  jeremiah: 'JER', jer: 'JER', je: 'JER', jr: 'JER',
  lamentations: 'LAM', lam: 'LAM', la: 'LAM',
  ezekiel: 'EZK', ezek: 'EZK', ezk: 'EZK', ez: 'EZK',
  daniel: 'DAN', dan: 'DAN', da: 'DAN', dn: 'DAN',
  hosea: 'HOS', hos: 'HOS', ho: 'HOS',
  joel: 'JOL', jol: 'JOL', jl: 'JOL',
  amos: 'AMO', amo: 'AMO', am: 'AMO',
  obadiah: 'OBA', obad: 'OBA', oba: 'OBA', ob: 'OBA',
  jonah: 'JON', jon: 'JON', jnh: 'JON',
  micah: 'MIC', mic: 'MIC', mi: 'MIC',
  nahum: 'NAM', nah: 'NAM', nam: 'NAM', na: 'NAM',
  habakkuk: 'HAB', hab: 'HAB', hb: 'HAB',
  zephaniah: 'ZEP', zeph: 'ZEP', zep: 'ZEP',
  haggai: 'HAG', hag: 'HAG', hg: 'HAG',
  zechariah: 'ZEC', zech: 'ZEC', zec: 'ZEC',
  malachi: 'MAL', mal: 'MAL',
  // New Testament
  matthew: 'MAT', matt: 'MAT', mat: 'MAT', mt: 'MAT',
  mark: 'MRK', mrk: 'MRK', mk: 'MRK',
  luke: 'LUK', luk: 'LUK', lk: 'LUK',
  john: 'JHN', jhn: 'JHN', jn: 'JHN',
  acts: 'ACT', act: 'ACT', ac: 'ACT',
  romans: 'ROM', rom: 'ROM', ro: 'ROM', rm: 'ROM',
  '1 corinthians': '1CO', '1corinthians': '1CO', '1 cor': '1CO', '1cor': '1CO', '1 co': '1CO', '1co': '1CO',
  '2 corinthians': '2CO', '2corinthians': '2CO', '2 cor': '2CO', '2cor': '2CO', '2 co': '2CO', '2co': '2CO',
  galatians: 'GAL', gal: 'GAL', ga: 'GAL',
  ephesians: 'EPH', eph: 'EPH',
  philippians: 'PHP', phil: 'PHP', php: 'PHP', pp: 'PHP',
  colossians: 'COL', col: 'COL',
  '1 thessalonians': '1TH', '1thessalonians': '1TH', '1 thess': '1TH', '1thess': '1TH', '1 th': '1TH', '1th': '1TH',
  '2 thessalonians': '2TH', '2thessalonians': '2TH', '2 thess': '2TH', '2thess': '2TH', '2 th': '2TH', '2th': '2TH',
  '1 timothy': '1TI', '1timothy': '1TI', '1 tim': '1TI', '1tim': '1TI', '1 ti': '1TI', '1ti': '1TI',
  '2 timothy': '2TI', '2timothy': '2TI', '2 tim': '2TI', '2tim': '2TI', '2 ti': '2TI', '2ti': '2TI',
  titus: 'TIT', tit: 'TIT', ti: 'TIT',
  philemon: 'PHM', philem: 'PHM', phlm: 'PHM', phm: 'PHM',
  hebrews: 'HEB', heb: 'HEB',
  james: 'JAS', jas: 'JAS', jm: 'JAS',
  '1 peter': '1PE', '1peter': '1PE', '1 pet': '1PE', '1pet': '1PE', '1 pe': '1PE', '1pe': '1PE', '1pt': '1PE',
  '2 peter': '2PE', '2peter': '2PE', '2 pet': '2PE', '2pet': '2PE', '2 pe': '2PE', '2pe': '2PE', '2pt': '2PE',
  '1 john': '1JN', '1john': '1JN', '1 jn': '1JN', '1jn': '1JN', '1 jhn': '1JN',
  '2 john': '2JN', '2john': '2JN', '2 jn': '2JN', '2jn': '2JN', '2 jhn': '2JN',
  '3 john': '3JN', '3john': '3JN', '3 jn': '3JN', '3jn': '3JN', '3 jhn': '3JN',
  jude: 'JUD', jud: 'JUD',
  revelation: 'REV', revelations: 'REV', rev: 'REV', re: 'REV', apocalypse: 'REV',
};

const SORTED_ALIAS_KEYS = Object.keys(BOOK_ALIASES).sort((a, b) => b.length - a.length);
const ALIAS_PATTERN = SORTED_ALIAS_KEYS.map((k) =>
  k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')
).join('|');
const REF_REGEX = new RegExp(
  `\\b(${ALIAS_PATTERN})\\.?\\s*(?:(?:ch\\.?|chapter)\\s*)?(\\d+)?(?:\\s*[:.]\\s*(\\d+)(?:\\s*[-–]\\s*(\\d+))?)?(?:\\s*[-–]\\s*(\\d+))?(?=\\b|$)`,
  'gi'
);

// Ambiguous short words like "is" (Isaiah), "am" (Amos), "in", "re" (Revelation), "he", "so" should only match when followed by a chapter number
const AMBIGUOUS_WITHOUT_NUMBER = new Set([
  'is', 'am', 're', 'in', 'or', 'no', 'so', 'go', 'do', 'me', 'be', 'hi', 'ho', 'la', 'ne', 'pr', 'ac', 'ro', 'ga', 'ex', 'ti', 'it', 'job', 'song', 'acts', 'mark', 'judge',
]);

export interface ParsedScriptureMention {
  book: BibleBook;
  chapter?: number;
  verseStart?: number;
  verseEnd?: number;
  explicitChapter: boolean;
  label: string;
}

export function extractAllReferences(
  question: string,
  attached?: { bookId: string; chapter: number; verses: number[]; passageText: string } | null
): ParsedScriptureMention[] {
  const mentions: ParsedScriptureMention[] = [];
  const seenKeys = new Set<string>();

  if (attached?.bookId && BOOK_MAP[attached.bookId]) {
    const book = BOOK_MAP[attached.bookId];
    const ch = Math.min(book.chapterCount, Math.max(1, attached.chapter || 1));
    const vStart = attached.verses?.[0];
    const vEnd = attached.verses && attached.verses.length > 1 ? attached.verses[attached.verses.length - 1] : undefined;
    const label = vStart
      ? `${book.name} ${ch}:${vStart}${vEnd && vEnd > vStart ? `–${vEnd}` : ''}`
      : `${book.name} ${ch}`;
    mentions.push({ book, chapter: ch, verseStart: vStart, verseEnd: vEnd, explicitChapter: true, label });
    seenKeys.add(`${book.bookId}:${ch}:${vStart || ''}`);
  }

  REF_REGEX.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = REF_REGEX.exec(question)) !== null) {
    const rawAlias = match[1].toLowerCase().replace(/\s+/g, ' ').trim();
    const bookId = BOOK_ALIASES[rawAlias];
    if (!bookId || !BOOK_MAP[bookId]) continue;

    const book = BOOK_MAP[bookId];
    const hasChapNum = Boolean(match[2]);

    if (AMBIGUOUS_WITHOUT_NUMBER.has(rawAlias) && !hasChapNum) {
      // Allow "Job", "Song of Solomon", "Acts", "Mark" only if explicitly capitalized or preceded by "book of"
      const origToken = match[1];
      const prefixSlice = question.slice(Math.max(0, match.index - 12), match.index).toLowerCase();
      const isBookPhrase = /book of\s*$/.test(prefixSlice) || /^[A-Z]/.test(origToken);
      if (!isBookPhrase || rawAlias.length <= 2) continue;
    }

    const chapter = hasChapNum ? Math.min(book.chapterCount, Math.max(1, Number(match[2]))) : undefined;
    const verseStart = match[3] ? Math.max(1, Number(match[3])) : undefined;
    const verseEnd = match[4] ? Math.max(verseStart || 1, Number(match[4])) : undefined;

    const key = `${book.bookId}:${chapter || ''}:${verseStart || ''}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);

    const label = chapter
      ? verseStart
        ? `${book.name} ${chapter}:${verseStart}${verseEnd && verseEnd > verseStart ? `–${verseEnd}` : ''}`
        : `${book.name} ${chapter}`
      : book.name;

    mentions.push({
      book,
      chapter,
      verseStart,
      verseEnd,
      explicitChapter: hasChapNum,
      label,
    });
  }

  return mentions;
}

// ============================================================================
// 2. FAST INVERTED INDEX & STEMMING TOKENIZER ACROSS ALL 66 BOOKS + STUDY DATA
// ============================================================================

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'where', 'why', 'how',
  'what', 'which', 'who', 'whom', 'whose', 'this', 'that', 'these', 'those', 'is', 'are', 'was',
  'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would',
  'should', 'could', 'can', 'may', 'might', 'must', 'to', 'of', 'in', 'on', 'at', 'by', 'for',
  'with', 'about', 'from', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
  'between', 'among', 'under', 'over', 'out', 'up', 'down', 'off', 'me', 'my', 'your', 'our',
  'their', 'his', 'her', 'its', 'we', 'you', 'they', 'it', 'tell', 'explain', 'interpret',
  'compare', 'research', 'apply', 'study', 'deep', 'verse', 'verses', 'chapter', 'chapters',
  'book', 'books', 'bible', 'biblical', 'scripture', 'scriptures', 'mean', 'meaning', 'teach',
  'teaches', 'say', 'says', 'said', 'summarise', 'summarize', 'summary', 'give', 'show', 'find',
  'please', 'help', 'understand', 'question', 'questions', 'passages', 'passage', 'versus', 'vs',
]);

function stemToken(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith('ies') && word.length > 4) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ing') && word.length > 5) return word.slice(0, -3);
  if (word.endsWith('ed') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('es') && word.length > 4) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss') && word.length > 3) return word.slice(0, -1);
  return word;
}

function tokenizeQuery(text: string): string[] {
  const raw = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  const set = new Set<string>();
  for (const w of raw) {
    set.add(w);
    set.add(stemToken(w));
  }
  return Array.from(set);
}

interface TopicalStudyEntry {
  id: string;
  keywords: string[];
  title: string;
  explanation: string;
  context: string;
  deeper: string;
  perspectives: string[];
  application: string;
  references: ScriptureReference[];
  questions: string[];
}

const OFFLINE_TOPICS: TopicalStudyEntry[] = [
  {
    id: 'topic_salvation',
    keywords: ['salvation', 'saved', 'save', 'grace', 'justification', 'justified', 'eternal life', 'born again', 'believe', 'nicodemus', 'gospel', 'cross', 'redemption'],
    title: 'God’s Grace, Faith & Salvation in Christ',
    explanation:
      'Scripture presents salvation as God’s gracious gift received through faith in Jesus Christ rather than earned by human boasting (John 3:16–17; Romans 5:1, 8; Ephesians 2:8–9), leading believers into renewed living and good works (Ephesians 2:10).',
    context:
      'In John 3, Jesus speaks with Nicodemus, a teacher of Israel, explaining spiritual rebirth from above. Paul develops justification by faith in Romans 3–8 and Ephesians 2.',
    deeper:
      'Notice the harmony between grace as the root (Ephesians 2:8–9) and transformed good works as the fruit (Ephesians 2:10; James 2:17).',
    perspectives: [
      'Protestant traditions highlight justification by faith alone (sola fide) evidenced by good works.',
      'Catholic and Orthodox traditions emphasize faith working through love and ongoing participation in God’s transforming grace.',
    ],
    application:
      'Read John 3:16–17 beside Ephesians 2:8–10 and thank God both for undeserved grace and for meaningful good work prepared today.',
    references: [
      { bookId: 'JHN', bookName: 'John', chapter: 3, verseStart: 16, label: 'John 3:16' },
      { bookId: 'EPH', bookName: 'Ephesians', chapter: 2, verseStart: 8, verseEnd: 10, label: 'Ephesians 2:8–10' },
      { bookId: 'ROM', bookName: 'Romans', chapter: 5, verseStart: 1, label: 'Romans 5:1' },
    ],
    questions: [
      'How do Ephesians 2:8–9 and 2:10 balance grace and good works together?',
      'Why does John 3:17 contrast condemnation with rescue?',
      'What peace follows justification in Romans 5:1?',
    ],
  },
  {
    id: 'topic_peace',
    keywords: ['peace', 'anxious', 'anxiety', 'worry', 'worries', 'fear', 'afraid', 'comfort', 'shepherd', 'rest', 'calm', 'stress', 'trouble', 'troubled'],
    title: 'Peace, Trust & Stillness in Trouble',
    explanation:
      'Biblical peace (Hebrew shalom, Greek eirene) is wholeness and steady confidence rooted in God’s nearness—whether walking through dark valleys (Psalm 23:4), bringing worries in thankful prayer (Philippians 4:6–7; 1 Peter 5:7), or receiving Christ’s rest (Matthew 11:28–29; John 14:27).',
    context:
      'David framed Psalm 23 with shepherd care; Isaiah comforted exiles in Isaiah 26:3 and 41:10; Paul wrote Philippians 4 from Roman custody.',
    deeper:
      'Philippians 4:6–8 pairs thankful prayer with intentional thought life—dwelling on what is true, honorable, and lovely as peace guards the heart.',
    perspectives: [
      'Pastoral traditions distinguish supernatural inner peace (John 14:27) from outward ease of circumstances.',
      'Wisdom and devotional traditions encourage reciting Psalms (23, 46, 91) alongside honest lament and practical care.',
    ],
    application:
      'Practice 1 Peter 5:7 and Philippians 4:6 today: name one specific anxiety in prayer, pair it with gratitude, and read Psalm 46:1 slowly.',
    references: [
      { bookId: 'PSA', bookName: 'Psalms', chapter: 23, verseStart: 1, verseEnd: 4, label: 'Psalms 23:1–4' },
      { bookId: 'PHP', bookName: 'Philippians', chapter: 4, verseStart: 6, verseEnd: 7, label: 'Philippians 4:6–7' },
      { bookId: 'ISA', bookName: 'Isaiah', chapter: 41, verseStart: 10, label: 'Isaiah 41:10' },
      { bookId: 'JHN', bookName: 'John', chapter: 14, verseStart: 27, label: 'John 14:27' },
    ],
    questions: [
      'Why does Psalm 23:4 highlight God’s presence inside the valley rather than skipping the valley?',
      'What role does thanksgiving play in Philippians 4:6–7?',
      'How does Jesus describe rest for the weary in Matthew 11:28–29?',
    ],
  },
  {
    id: 'topic_love',
    keywords: ['love', 'charity', 'neighbor', 'patient', 'kind', 'agape', 'chesed', 'relationship', 'friend', 'marriage'],
    title: 'Biblical Love (Hesed & Agape)',
    explanation:
      'Across both Testaments, biblical love unites God’s steadfast covenant faithfulness (Hebrew hesed) with self-giving care for others (agape)—summarized by Jesus as loving God wholeheartedly and loving one’s neighbor as oneself (Matthew 22:37–39; 1 Corinthians 13:4–7; 1 John 4:7–10).',
    context:
      'Deuteronomy 6:4–5 establishes wholehearted love for God; Paul corrects factions in Corinth with 1 Corinthians 13’s hymn on love.',
    deeper:
      '1 Corinthians 13 describes love using concrete actions—patience, kindness, refusing envy, bearing and enduring—showing that love is chosen faithfulness, not merely fleeting feeling.',
    perspectives: [
      'Ethics across Christian traditions treat Matthew 22:37–39 as the interpretive lens for the rest of Scripture’s commands.',
      'Reformed, Wesleyan, and Catholic scholars alike note that human love flows as a response to God loving first (1 John 4:10, 19).',
    ],
    application:
      'Pick one phrase from 1 Corinthians 13:4–7 ("patient," "kind," or "keeps no record of wrongs") and practice it intentionally in a conversation today.',
    references: [
      { bookId: '1CO', bookName: '1 Corinthians', chapter: 13, verseStart: 4, verseEnd: 13, label: '1 Corinthians 13:4–13' },
      { bookId: '1JN', bookName: '1 John', chapter: 4, verseStart: 7, verseEnd: 10, label: '1 John 4:7–10' },
      { bookId: 'MAT', bookName: 'Matthew', chapter: 22, verseStart: 37, verseEnd: 39, label: 'Matthew 22:37–39' },
    ],
    questions: [
      'How does 1 John 4:9–10 anchor human love in God’s own action?',
      'Why does Paul declare love greater than knowledge and miraculous gifts in 1 Corinthians 13?',
    ],
  },
  {
    id: 'topic_wisdom',
    keywords: ['wisdom', 'wise', 'guidance', 'decision', 'decisions', 'proverbs', 'discernment', 'direction', 'path', 'counsel', 'understanding'],
    title: 'Biblical Wisdom & Everyday Discernment',
    explanation:
      'Biblical wisdom is skillful, reverent living anchored in trust toward God rather than leaning solely on limited self-reliance (Proverbs 3:5–6), asking God freely for insight (James 1:5), and practicing what Scripture teaches (James 1:22).',
    context:
      'Israel’s Wisdom Literature (Job, Proverbs, Ecclesiastes) dialogues about real-world choices, while James translates Proverbs into church life.',
    deeper:
      'Proverbs gives general patterns of flourishing ("gentle answers turn away wrath," Prov 15:1; "iron sharpens iron," Prov 27:17), complemented by Job and Ecclesiastes acknowledging life’s mysteries.',
    perspectives: [
      'Most interpreters read Proverbs as wise principles for faithful living rather than mechanical guarantees.',
      'James 1:5 promises generous spiritual discernment when sought with single-minded trust.',
    ],
    application:
      'Before your next big choice, write what Proverbs 3:5–6 asks ("acknowledge him in all your ways") and invite wise accountability (Proverbs 27:17).',
    references: [
      { bookId: 'PRO', bookName: 'Proverbs', chapter: 3, verseStart: 5, verseEnd: 6, label: 'Proverbs 3:5–6' },
      { bookId: 'JAS', bookName: 'James', chapter: 1, verseStart: 5, label: 'James 1:5' },
      { bookId: 'PRO', bookName: 'Proverbs', chapter: 15, verseStart: 1, label: 'Proverbs 15:1' },
    ],
    questions: [
      'Why does Proverbs 3:5 contrast trusting God with leaning on one’s own understanding?',
      'How does Job balance simplistic readings of Proverbs?',
    ],
  },
  {
    id: 'topic_creation',
    keywords: ['creation', 'created', 'beginning', 'genesis', 'image of god', 'word', 'logos', 'light', 'darkness'],
    title: 'Creation, Image of God & The Eternal Word',
    explanation:
      'Genesis 1 proclaims that one sovereign Creator purposefully ordered heaven and earth and crowned humanity in his own image (Genesis 1:1, 26–27, 31). John 1:1–14 intentionally echoes "In the beginning" to reveal Jesus as the eternal Word (Logos) through whom creation and new creation come.',
    context:
      'Genesis 1 contrasts surrounding ancient Near Eastern myths of warring deities with one good Creator who brings order by his spoken word and Spirit.',
    deeper:
      'Human dignity and stewardship flow directly from Genesis 1:26–27 ("in the image of God"), regardless of background or status.',
    perspectives: [
      'Bible-believing scholars hold varied perspectives on Genesis 1’s days—young-earth 24-hour days, old-earth/day-age readings, or literary framework—while agreeing God is Creator.',
      'In John 1:14, Christians celebrate the Incarnation: the Creator entering his own world in grace and truth.',
    ],
    application:
      'Honor every person today as an image-bearer of God (Genesis 1:27) and reflect God’s light in ordinary speech and care (John 1:4–5).',
    references: [
      { bookId: 'GEN', bookName: 'Genesis', chapter: 1, verseStart: 1, verseEnd: 27, label: 'Genesis 1:1–27' },
      { bookId: 'JHN', bookName: 'John', chapter: 1, verseStart: 1, verseEnd: 14, label: 'John 1:1–14' },
      { bookId: 'PSA', bookName: 'Psalms', chapter: 19, verseStart: 1, label: 'Psalms 19:1' },
    ],
    questions: [
      'How does John 1:1–5 intentionally echo Genesis 1:1–5?',
      'What does bearing the "image of God" in Genesis 1:27 imply about human worth and stewardship?',
    ],
  },
  {
    id: 'topic_faith_works',
    keywords: ['faith', 'works', 'deeds', 'obedience', 'righteousness', 'paul', 'james', 'living faith'],
    title: 'Faith & Works Across Romans, Ephesians & James',
    explanation:
      'Paul teaches that sinners are justified before God by faith rather than earning merit by works (Romans 5:1; Ephesians 2:8–9), while James teaches that genuine faith is never barren—living trust expresses itself in tangible compassion and obedience (James 2:17, 26; Ephesians 2:10).',
    context:
      'Paul addresses whether Jewish Law observance is required for Gentiles to be accepted by God; James addresses believers claiming intellectual belief while neglecting neighbors in need.',
    deeper:
      'Both writers appeal to Abraham, viewing two angles of the same reality: trust makes us right with God (root), and faithful deeds prove that trust is alive (fruit).',
    perspectives: [
      'Protestant expositors stress that Paul defines "justification" before God while James speaks of "vindication/evidence" of living faith.',
      'Catholic and Orthodox theology emphasize Abraham’s faith perfected through loving obedience and charity.',
    ],
    application:
      'Check both root and fruit: rest in God’s free grace (Ephesians 2:8), and follow it up with one tangible act of service this week (James 2:17).',
    references: [
      { bookId: 'ROM', bookName: 'Romans', chapter: 5, verseStart: 1, label: 'Romans 5:1' },
      { bookId: 'EPH', bookName: 'Ephesians', chapter: 2, verseStart: 8, verseEnd: 10, label: 'Ephesians 2:8–10' },
      { bookId: 'JAS', bookName: 'James', chapter: 2, verseStart: 17, verseEnd: 26, label: 'James 2:17–26' },
      { bookId: 'HEB', bookName: 'Hebrews', chapter: 11, verseStart: 1, label: 'Hebrews 11:1' },
    ],
    questions: [
      'Why are Paul and James addressing two different errors rather than contradicting each other?',
      'How does Ephesians 2:8–10 summarize the relationship between grace, faith, and works?',
    ],
  },
  {
    id: 'topic_spirit',
    keywords: ['holy spirit', 'spirit', 'pentecost', 'fruit of the spirit', 'gifts', 'power', 'galatians', 'comforter'],
    title: 'The Holy Spirit & Spiritual Renewal',
    explanation:
      'From hovering over creation waters (Genesis 1:2) to empowering witnesses at Pentecost (Acts 1:8; 2:38) and cultivating Christlike character (Galatians 5:22–23), the Holy Spirit brings God’s active presence into the believer’s heart and church community.',
    context:
      'Prophets like Joel and Ezekiel foretold God’s Spirit renewing hearts; Luke documents Pentecost in Acts 2; Paul details the Spirit’s life in Romans 8 and Galatians 5.',
    deeper:
      'Notice the contrast in Galatians 5: while human pride fractures community, the Spirit grows unified fruit—love, joy, peace, patience, kindness, goodness, faith, gentleness, and self-control.',
    perspectives: [
      'All historic Christian traditions confess the Holy Spirit as Lord and Giver of Life within the Trinity.',
      'Christians hold differing views on the ongoing expression of miraculous charismatic gifts (cessationist vs. continuationist), while agreeing on the necessity of the Spirit’s fruit.',
    ],
    application:
      'Reflect on Galatians 5:22–23 and invite God’s Spirit to grow one aspect of gentleness or self-control in your week.',
    references: [
      { bookId: 'GAL', bookName: 'Galatians', chapter: 5, verseStart: 22, verseEnd: 23, label: 'Galatians 5:22–23' },
      { bookId: 'ACT', bookName: 'Acts', chapter: 1, verseStart: 8, label: 'Acts 1:8' },
      { bookId: 'ROM', bookName: 'Romans', chapter: 8, verseStart: 1, label: 'Romans 8:1' },
      { bookId: 'ZEC', bookName: 'Zechariah', chapter: 4, verseStart: 6, label: 'Zechariah 4:6' },
    ],
    questions: [
      'Why does Paul call Galatians 5:22 "fruit" (singular) rather than separate achievements?',
      'What promise did Jesus give before Pentecost in Acts 1:8?',
    ],
  },
  {
    id: 'topic_forgiveness',
    keywords: ['forgive', 'forgiveness', 'repent', 'repentance', 'sin', 'mercy', 'confess', 'clean', 'guilt', 'condemnation'],
    title: 'Forgiveness, Confession & New Beginnings',
    explanation:
      'Scripture assures honest seekers that God does not despise a humble, repentant heart (Psalm 51:10, 17). Through confession and faith in Christ, believers receive cleansing (1 John 1:9), freedom from condemnation (Romans 8:1), and strength to forgive one another (Ephesians 4:32; Matthew 6:14–15).',
    context:
      'Psalm 51 captures David’s honest repentance; 1 John 1 reassures house churches of cleansing; Paul urges mutual forgiveness in Ephesians 4.',
    deeper:
      'God’s forgiveness is never cheap—it flows from mercy and sacrifice (Romans 5:8)—and becomes the model for how reconciled people forgive others (Ephesians 4:32).',
    perspectives: [
      'Evangelical and Reformed traditions stress direct confession to God through Christ (1 John 1:9).',
      'Catholic, Orthodox, and some Anglican traditions also value sacramental confession alongside direct prayer.',
    ],
    application:
      'Pray Psalm 51:10 ("Create in me a clean heart") and ask if anyone needs grace or patience from you today (Ephesians 4:32).',
    references: [
      { bookId: '1JN', bookName: '1 John', chapter: 1, verseStart: 9, label: '1 John 1:9' },
      { bookId: 'EPH', bookName: 'Ephesians', chapter: 4, verseStart: 32, label: 'Ephesians 4:32' },
      { bookId: 'PSA', bookName: 'Psalms', chapter: 51, verseStart: 10, verseEnd: 17, label: 'Psalms 51:10–17' },
    ],
    questions: [
      'What does 1 John 1:9 reveal about both God’s faithfulness and justice in forgiving sin?',
      'How does remembering God’s forgiveness motivate Ephesians 4:32?',
    ],
  },
  {
    id: 'topic_prayer',
    keywords: ['pray', 'prayer', 'praying', 'lord’s prayer', 'lords prayer', 'intercede', 'worship', 'meditate', 'meditation'],
    title: 'Biblical Prayer & Meditating on Scripture',
    explanation:
      'In Scripture, prayer is honest, reverent communion with God: Jesus teaches his disciples to approach God as Father (Matthew 6:9–10), Paul urges continual thankfulness (1 Thessalonians 5:16–18; Philippians 4:6), and Hebrews invites believers boldly to the throne of grace (Hebrews 4:16).',
    context:
      'Jesus simplifies prayer against empty display in Matthew 6; the Psalms model praise, confession, and honest lament.',
    deeper:
      'Notice Jesus orders prayer around God’s name and kingdom before daily needs and protection, aligning human desires with God’s good purposes.',
    perspectives: [
      'Liturgical traditions value structured written prayers like the Lord’s Prayer, while free-church traditions emphasize spontaneous conversational prayer—both rooted in Matthew 6 and Psalms.',
    ],
    application:
      'Use Matthew 6:9–10 as an outline for 2 minutes of quiet prayer today, pausing after each phrase.',
    references: [
      { bookId: 'MAT', bookName: 'Matthew', chapter: 6, verseStart: 9, verseEnd: 10, label: 'Matthew 6:9–10' },
      { bookId: 'HEB', bookName: 'Hebrews', chapter: 4, verseStart: 16, label: 'Hebrews 4:16' },
      { bookId: '1TH', bookName: '1 Thessalonians', chapter: 5, verseStart: 16, verseEnd: 18, label: '1 Thessalonians 5:16–18' },
    ],
    questions: [
      'Why does Hebrews 4:16 call God’s throne a "throne of grace"?',
      'What does "pray without ceasing" in 1 Thessalonians 5:17 look like practically?',
    ],
  },
  {
    id: 'topic_suffering',
    keywords: ['suffering', 'trials', 'temptation', 'pain', 'weakness', 'grief', 'endurance', 'perseverance', 'job', 'valley'],
    title: 'Strength in Weakness, Trials & Endurance',
    explanation:
      'Scripture never denies human sorrow. Instead, it testifies that God stays near to the brokenhearted (Psalm 23:4), supplies sufficient grace in weakness (2 Corinthians 12:9), provides endurance during testing (1 Corinthians 10:13; Hebrews 12:1–2), and works faithfully for good (Romans 8:28).',
    context:
      'Job wrestles honestly with innocent suffering; Paul writes 2 Corinthians 12 while carrying an unremoved "thorn"; Hebrews 12 encourages tired believers.',
    deeper:
      '2 Corinthians 12:9 reveals a central paradox: divine strength is showcased not when believers appear invincible, but when they lean on Christ in frailty.',
    perspectives: [
      'Job demonstrates that suffering is not always direct punishment for personal sin, urging compassion rather than hasty judgment.',
    ],
    application:
      'Read 2 Corinthians 12:9 and Hebrews 12:1–2 when facing exhaustion, naming one weight you can entrust to God today.',
    references: [
      { bookId: '2CO', bookName: '2 Corinthians', chapter: 12, verseStart: 9, label: '2 Corinthians 12:9' },
      { bookId: 'ROM', bookName: 'Romans', chapter: 8, verseStart: 28, verseEnd: 39, label: 'Romans 8:28–39' },
      { bookId: 'HEB', bookName: 'Hebrews', chapter: 12, verseStart: 1, verseEnd: 2, label: 'Hebrews 12:1–2' },
    ],
    questions: [
      'What does "my strength is made perfect in weakness" mean in 2 Corinthians 12:9?',
      'How does Romans 8:38–39 sustain hope in hardship?',
    ],
  },
  {
    id: 'topic_scripture',
    keywords: ['scripture', 'word of god', 'bible study', 'inspiration', 'truth', '66 books', 'old testament', 'new testament', 'canon'],
    title: 'Nature & Purpose of Scripture (66-Book Library)',
    explanation:
      'The Bible comprises 66 books (39 Old Testament, 27 New Testament) written across centuries in Hebrew, Aramaic, and Greek. Scripture describes itself as a lamp lighting daily steps (Psalm 119:105), God-breathed wisdom equipping people for good work (2 Timothy 3:16–17), and living truth searching the heart (Hebrews 4:12).',
    context:
      'In 2 Timothy 3, Paul writes to Timothy near the close of his life, grounding him in the Scriptures he has known since childhood.',
    deeper:
      'Reading faithfully requires honoring literary genre—historical narrative, poetry, wisdom, prophecy, Gospels, and letters—within their surrounding chapter.',
    perspectives: [
      'Protestants affirm 66 canonical books, while Catholic and Orthodox canons include additional deuterocanonical/apocryphal books in the Old Testament.',
    ],
    application:
      'When studying any verse today, read five verses before and after it and ask how it points toward Christlike living (2 Timothy 3:16–17).',
    references: [
      { bookId: '2TI', bookName: '2 Timothy', chapter: 3, verseStart: 16, verseEnd: 17, label: '2 Timothy 3:16–17' },
      { bookId: 'PSA', bookName: 'Psalms', chapter: 119, verseStart: 105, label: 'Psalms 119:105' },
      { bookId: 'HEB', bookName: 'Hebrews', chapter: 4, verseStart: 12, label: 'Hebrews 4:12' },
    ],
    questions: [
      'Why does 2 Timothy 3:16–17 say Scripture aims to equip believers for "every good work"?',
      'Why does genre awareness matter when comparing Psalms with Romans?',
    ],
  },
  {
    id: 'topic_justice_courage',
    keywords: ['justice', 'mercy', 'humble', 'humility', 'courage', 'strong', 'brave', 'leadership', 'micah', 'joshua'],
    title: 'Courage, Justice & Humility Before God',
    explanation:
      'Biblical courage flows from God’s promised presence ("Be strong and courageous... for the LORD your God is with you," Joshua 1:9; 2 Timothy 1:7), paired with Micah’s timeless ethical call: "act justly, love mercy, and walk humbly with your God" (Micah 6:8).',
    context:
      'Joshua inherits leadership after Moses dies; Micah challenges eighth-century BC Judah against empty ritual separated from neighborly justice.',
    deeper:
      'Courage without humility breeds pride, while justice without mercy grows harsh—Micah 6:8 holds all three together.',
    perspectives: [
      'Both Old Testament prophets and the Gospels link authentic devotion toward God directly with fairness and compassion toward the vulnerable.',
    ],
    application:
      'Ask where Micah 6:8 speaks today: one step of fairness, one act of mercy, and one moment of humble listening.',
    references: [
      { bookId: 'MIC', bookName: 'Micah', chapter: 6, verseStart: 8, label: 'Micah 6:8' },
      { bookId: 'JOS', bookName: 'Joshua', chapter: 1, verseStart: 8, verseEnd: 9, label: 'Joshua 1:8–9' },
      { bookId: '2TI', bookName: '2 Timothy', chapter: 1, verseStart: 7, label: '2 Timothy 1:7' },
    ],
    questions: [
      'Why did Joshua 1:8–9 connect courage with meditating on Scripture?',
      'How do justice, mercy, and humility balance one another in Micah 6:8?',
    ],
  },
  {
    id: 'topic_hope',
    keywords: ['hope', 'heaven', 'new earth', 'new creation', 'tears', 'future', 'resurrection', 'kingdom', 'eternity'],
    title: 'Christian Hope, Resurrection & New Creation',
    explanation:
      'Biblical hope is confident trust anchored in Christ’s resurrection (John 11:25) and God’s promise to renew creation, dwell with humanity, and wipe away every tear (Revelation 21:1, 4; Jeremiah 29:11).',
    context:
      'Revelation 21 echoes Isaiah’s prophecies of new heavens and earth, offering perseverance to pressured first-century churches.',
    deeper:
      'Rather than mere escape, biblical hope restores everything broken in Genesis 3—death, sorrow, and alienation give way to God dwelling with his people.',
    perspectives: [
      'Christians hold differing eschatological timelines (premillennial, amillennial, postmillennial) while uniting around Christ’s return, resurrection, and final renewal.',
    ],
    application:
      'Let the certainty of God’s future renewal bring steadiness and compassion into present work (Galatians 6:9).',
    references: [
      { bookId: 'REV', bookName: 'Revelation', chapter: 21, verseStart: 1, verseEnd: 4, label: 'Revelation 21:1–4' },
      { bookId: 'JHN', bookName: 'John', chapter: 11, verseStart: 25, label: 'John 11:25' },
      { bookId: 'LAM', bookName: 'Lamentations', chapter: 3, verseStart: 22, verseEnd: 23, label: 'Lamentations 3:22–23' },
    ],
    questions: [
      'How does Revelation 21:1–4 answer the grief introduced in Genesis 3?',
      'Why does Jeremiah 29:11–13 emphasize seeking God wholeheartedly?',
    ],
  },
];

interface LexiconEntry {
  word: string;
  original: string;
  meaning: string;
  tags: string[];
}

const OFFLINE_LEXICON: LexiconEntry[] = [
  { word: 'Love (OT)', original: 'חֶסֶד (Hesed, Hebrew)', meaning: 'Steadfast, loyal, covenant faithfulness and mercy that keeps promises even when undeserved.', tags: ['ot', 'psalms', 'ruth', 'exodus', 'love', 'mercy', 'lamentations', 'hosea'] },
  { word: 'Love (NT)', original: 'ἀγάπη (Agape, Greek)', meaning: 'Self-giving, intentional love seeking another’s highest good regardless of personal benefit.', tags: ['nt', 'love', 'john', 'corinthians', 'romans', 'ephesians', '1 john', 'charity'] },
  { word: 'Faith / Trust', original: 'אֱמוּנָה / πίστις (Emunah / Pistis)', meaning: 'Active, steadfast reliance and allegiance toward God—more than mere mental opinion.', tags: ['faith', 'habakkuk', 'romans', 'hebrews', 'james', 'ephesians', 'grace', 'works'] },
  { word: 'Grace', original: 'χάρις (Charis, Greek)', meaning: 'Unmerited favor and empowering kindness given freely by God in Christ.', tags: ['grace', 'salvation', 'ephesians', 'romans', 'corinthians', 'john', 'acts'] },
  { word: 'Peace', original: 'שָׁלוֹם / εἰρήνη (Shalom / Eirene)', meaning: 'Wholeness, soundness, and harmony with God and neighbor—not merely absence of noise.', tags: ['peace', 'anxiety', 'worry', 'philippians', 'isaiah', 'john', 'psalms', 'jeremiah'] },
  { word: 'The Word', original: 'לֹגוֹס / דָּבָר (Logos / Davar)', meaning: 'Creative spoken word, divine reason, and personal self-expression of God (John 1:1–14; Gen 1).', tags: ['word', 'creation', 'genesis', 'john', 'scripture', 'logos'] },
  { word: 'Spirit / Breath', original: 'רוּחַ / πνεῦμα (Ruach / Pneuma)', meaning: 'Wind, breath, and animating Spirit of God empowering life, wisdom, and renewal.', tags: ['spirit', 'wind', 'genesis', 'acts', 'galatians', 'romans', 'zechariah', 'ezekiel'] },
  { word: 'Wisdom', original: 'חָכְמָה / σοφία (Chokmah / Sophia)', meaning: 'Practical skill in living reverently and discerningly in alignment with God’s order.', tags: ['wisdom', 'proverbs', 'james', 'ecclesiastes', 'job', 'guidance'] },
  { word: 'Righteousness / Justice', original: 'צְדָקָה / δικαιοσύνη (Tsedaqah / Dikaiosyne)', meaning: 'Right relational standing, integrity, and fairness aligned with God’s character.', tags: ['righteousness', 'justice', 'romans', 'matthew', 'micah', 'amos', 'habakkuk'] },
  { word: 'Repentance', original: 'שׁוּב / μετάνοια (Shuv / Metanoia)', meaning: 'Turning around in mind, allegiance, and direction back toward God.', tags: ['repent', 'forgiveness', 'acts', 'chronicles', 'psalms', 'joel', 'jonah'] },
  { word: 'Shepherd', original: 'רֹעֶה / ποιμήν (Ro’eh / Poimen)', meaning: 'Protective guide who feeds, leads, defends, and stays present with the flock.', tags: ['shepherd', 'psalm 23', 'psalms', 'john', 'david'] },
  { word: 'God-breathed', original: 'θεόπνευστος (Theopneustos, Greek)', meaning: 'Divinely breathed out or inspired—used in 2 Timothy 3:16 to describe all Scripture.', tags: ['scripture', 'timothy', 'hebrews', 'bible'] },
  { word: 'Salvation / Deliverance', original: 'יְשׁוּעָה / σωτηρία (Yeshuah / Soteria)', meaning: 'Rescue from danger, bondage, or sin into safety and wholeness.', tags: ['exodus', 'salvation', 'acts', 'romans', 'john', 'moses'] },
  { word: 'Heart', original: 'לֵב / καρδία (Lev / Kardia)', meaning: 'The inner center of thought, will, discernment, and devotion—not merely emotion.', tags: ['heart', 'proverbs', 'samuel', 'psalms', 'matthew', 'philippians'] },
];

type IndexKind = 'verse' | 'book' | 'topic' | 'character' | 'location' | 'event' | 'timeline' | 'quiz' | 'lesson';

interface IndexedDocument {
  id: string;
  kind: IndexKind;
  bookId?: string;
  title: string;
  searchableText: string;
  verse?: BibleVerse;
  book?: BibleBook;
  topic?: TopicalStudyEntry;
  character?: BiblicalCharacter;
  location?: BiblicalLocation;
  event?: BiblicalEvent;
  timeline?: TimelinePeriod;
  quizRef?: ScriptureReference;
  quizSummary?: string;
  lessonSummary?: string;
  lessonRef?: ScriptureReference;
}

interface OfflineCorpusIndex {
  version: number;
  translation: TranslationId;
  docs: IndexedDocument[];
  postings: Map<string, number[]>;
  versesByBook: Map<string, BibleVerse[]>;
  versesByChapter: Map<string, BibleVerse[]>;
  verseCount: number;
  chapterCount: number;
}

let cachedIndex: OfflineCorpusIndex | null = null;

function addDocToPostings(postings: Map<string, number[]>, docIdx: number, text: string) {
  const tokens = tokenizeQuery(text);
  for (const tok of tokens) {
    let list = postings.get(tok);
    if (!list) {
      list = [];
      postings.set(tok, list);
    }
    list.push(docIdx);
  }
}

function getOrBuildIndex(translation: TranslationId): OfflineCorpusIndex {
  if (
    cachedIndex &&
    cachedIndex.version === corpusMutationVersion &&
    cachedIndex.translation === translation
  ) {
    return cachedIndex;
  }

  const docs: IndexedDocument[] = [];
  const postings = new Map<string, number[]>();
  const versesByBook = new Map<string, BibleVerse[]>();
  const versesByChapter = new Map<string, BibleVerse[]>();

  const chapters = listDownloadedChapters(translation);
  let verseCount = 0;

  // 1. Index every verse across built-in & downloaded chapters
  for (const ch of chapters) {
    versesByChapter.set(ch.key, ch.verses);
    const existingBookVerses = versesByBook.get(ch.bookId) || [];
    for (const v of ch.verses) {
      verseCount += 1;
      existingBookVerses.push(v);
      const idx = docs.length;
      const searchableText = `${v.reference} ${v.bookName} ${v.bookId} ${v.text}`;
      docs.push({
        id: `v:${v.bookId}:${v.chapter}:${v.verse}`,
        kind: 'verse',
        bookId: v.bookId,
        title: v.reference,
        searchableText,
        verse: v,
      });
      addDocToPostings(postings, idx, searchableText);
    }
    versesByBook.set(ch.bookId, existingBookVerses);
  }

  // 2. Index all 66 Bible Books
  for (const b of BIBLE_BOOKS) {
    const idx = docs.length;
    const searchableText = `${b.name} ${b.bookId} ${b.category} ${b.testament} testament ${b.author} ${b.era} ${b.description} ${b.historicalBackground} ${b.mainThemes.join(' ')} ${b.keyCharacters.join(' ')}`;
    docs.push({
      id: `b:${b.bookId}`,
      kind: 'book',
      bookId: b.bookId,
      title: b.name,
      searchableText,
      book: b,
    });
    addDocToPostings(postings, idx, searchableText);
  }

  // 3. Index verified Topical Studies
  for (const t of OFFLINE_TOPICS) {
    const idx = docs.length;
    const searchableText = `${t.title} ${t.keywords.join(' ')} ${t.explanation} ${t.context} ${t.deeper}`;
    docs.push({
      id: t.id,
      kind: 'topic',
      title: t.title,
      searchableText,
      topic: t,
    });
    addDocToPostings(postings, idx, searchableText);
  }

  // 4. Index Biblical Characters
  for (const c of BIBLICAL_CHARACTERS) {
    const idx = docs.length;
    const searchableText = `${c.name} ${c.role} ${c.era} ${c.family} ${c.biography} ${c.importantEvents.join(' ')} ${c.lessons.join(' ')}`;
    docs.push({
      id: `char:${c.id}`,
      kind: 'character',
      bookId: c.scriptures[0]?.bookId,
      title: c.name,
      searchableText,
      character: c,
    });
    addDocToPostings(postings, idx, searchableText);
  }

  // 5. Index Bible World Locations
  for (const loc of BIBLE_WORLD_LOCATIONS) {
    const idx = docs.length;
    const searchableText = `${loc.name} ${loc.region} ${loc.era} ${loc.summary} ${loc.historicalContext} ${(loc.eventsHere || []).join(' ')} ${loc.relatedPeople.join(' ')}`;
    docs.push({
      id: `loc:${loc.id}`,
      kind: 'location',
      bookId: loc.scriptures[0]?.bookId,
      title: loc.name,
      searchableText,
      location: loc,
    });
    addDocToPostings(postings, idx, searchableText);
  }

  // 6. Index Biblical Events & Discovery Missions
  for (const ev of BIBLICAL_EVENTS) {
    const idx = docs.length;
    const stepText = ev.steps.map((s) => `${s.title} ${s.narrative}`).join(' ');
    const searchableText = `${ev.title} ${ev.subtitle} ${ev.era} ${ev.summary} ${stepText}`;
    docs.push({
      id: `ev:${ev.id}`,
      kind: 'event',
      bookId: ev.challenge.scriptureRef.bookId,
      title: ev.title,
      searchableText,
      event: ev,
    });
    addDocToPostings(postings, idx, searchableText);
  }
  for (const m of DISCOVERY_MISSIONS) {
    const idx = docs.length;
    const clueText = m.clues.map((c) => `${c.prompt} ${c.explanation}`).join(' ');
    const searchableText = `${m.title} ${m.theme} ${m.description} ${clueText}`;
    docs.push({
      id: `mis:${m.id}`,
      kind: 'quiz',
      bookId: m.clues[0]?.scriptureHint.bookId,
      title: m.title,
      searchableText,
      quizRef: m.clues[0]?.scriptureHint,
      quizSummary: m.clues.map((c) => c.explanation).join(' '),
    });
    addDocToPostings(postings, idx, searchableText);
  }

  // 7. Index Timeline Periods
  for (const tp of TIMELINE_PERIODS) {
    const idx = docs.length;
    const searchableText = `${tp.era} ${tp.title} ${tp.dateRange} ${tp.summary} ${tp.keyPeople.join(' ')} ${tp.associatedBooks.join(' ')}`;
    docs.push({
      id: `tp:${tp.id}`,
      kind: 'timeline',
      bookId: tp.scriptures[0]?.bookId,
      title: tp.title,
      searchableText,
      timeline: tp,
    });
    addDocToPostings(postings, idx, searchableText);
  }

  // 8. Index Verified Quiz Facts & Academy Lessons
  for (const q of QUIZ_QUESTION_BANK) {
    const idx = docs.length;
    const searchableText = `${q.topic} ${q.prompt} ${q.options[q.correctIndex]} ${q.explanation} ${q.scriptureReference.label}`;
    docs.push({
      id: `quiz:${q.id}`,
      kind: 'quiz',
      bookId: q.scriptureReference.bookId,
      title: q.topic,
      searchableText,
      quizRef: q.scriptureReference,
      quizSummary: `${q.explanation} (${q.scriptureReference.label})`,
    });
    addDocToPostings(postings, idx, searchableText);
  }

  for (const course of ACADEMY_COURSES) {
    for (const lesson of course.lessons) {
      const idx = docs.length;
      const searchableText = `${course.title} ${lesson.title} ${lesson.summary} ${lesson.content.join(' ')}`;
      docs.push({
        id: `lesson:${lesson.id}`,
        kind: 'lesson',
        bookId: lesson.scriptureAnchor.bookId,
        title: lesson.title,
        searchableText,
        lessonSummary: `${lesson.summary} ${lesson.content[0] || ''}`.trim(),
        lessonRef: lesson.scriptureAnchor,
      });
      addDocToPostings(postings, idx, searchableText);
    }
  }

  cachedIndex = {
    version: corpusMutationVersion,
    translation,
    docs,
    postings,
    versesByBook,
    versesByChapter,
    verseCount,
    chapterCount: chapters.length,
  };
  return cachedIndex;
}

interface ScanResult {
  mentions: ParsedScriptureMention[];
  matchedVerses: BibleVerse[];
  matchedBooks: BibleBook[];
  matchedTopics: TopicalStudyEntry[];
  matchedCharacters: BiblicalCharacter[];
  matchedLocations: BiblicalLocation[];
  matchedEvents: BiblicalEvent[];
  matchedTimelines: TimelinePeriod[];
  matchedQuizFacts: { ref: ScriptureReference; summary: string }[];
  matchedLessons: { title: string; summary: string; ref: ScriptureReference }[];
  scanStats: {
    booksScanned: number;
    chaptersScanned: number;
    versesScanned: number;
    studyRecordsScanned: number;
    durationMs: number;
  };
}

function scanCorpus(
  question: string,
  attachedContext: { bookId: string; chapter: number; verses: number[]; passageText: string } | null,
  translation: TranslationId
): ScanResult {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const idx = getOrBuildIndex(translation);
  const mentions = extractAllReferences(question, attachedContext);
  const tokens = tokenizeQuery(question);
  const qLower = question.toLowerCase();

  // Score candidate documents via inverted index
  const docScores = new Map<number, number>();
  for (const tok of tokens) {
    const posting = idx.postings.get(tok);
    if (!posting) continue;
    for (const docIdx of posting) {
      docScores.set(docIdx, (docScores.get(docIdx) || 0) + 2);
    }
  }

  // Exact keyword boosts for topics & characters
  for (let i = 0; i < idx.docs.length; i++) {
    const d = idx.docs[i];
    if (d.kind === 'topic' && d.topic) {
      for (const kw of d.topic.keywords) {
        if (qLower.includes(kw)) {
          docScores.set(i, (docScores.get(i) || 0) + (kw.includes(' ') ? 8 : 5));
        }
      }
    } else if (d.kind === 'character' && d.character) {
      if (qLower.includes(d.character.name.toLowerCase().split(' ')[0])) {
        docScores.set(i, (docScores.get(i) || 0) + 9);
      }
    } else if (d.kind === 'location' && d.location) {
      const baseName = d.location.name.toLowerCase().split('&')[0].trim();
      if (qLower.includes(baseName)) {
        docScores.set(i, (docScores.get(i) || 0) + 8);
      }
    }
  }

  // Collect explicit verses from mentioned references first
  const matchedVerses: BibleVerse[] = [];
  const seenVerseRefs = new Set<string>();
  const addVerse = (v: BibleVerse) => {
    if (!seenVerseRefs.has(v.reference)) {
      seenVerseRefs.add(v.reference);
      matchedVerses.push(v);
    }
  };

  for (const m of mentions) {
    if (m.chapter) {
      const chVerses = idx.versesByChapter.get(`${m.book.bookId}:${m.chapter}`);
      if (chVerses && chVerses.length > 0) {
        if (m.verseStart) {
          const end = m.verseEnd || m.verseStart;
          const exact = chVerses.filter((v) => v.verse >= m.verseStart! && v.verse <= end);
          if (exact.length > 0) {
            exact.forEach(addVerse);
          } else {
            chVerses.slice(0, 3).forEach(addVerse);
          }
        } else {
          chVerses.slice(0, 5).forEach(addVerse);
        }
      } else {
        // Chapter itself not cached -> grab stored verses from the same book if available
        const bookVerses = idx.versesByBook.get(m.book.bookId) || [];
        bookVerses.slice(0, 3).forEach(addVerse);
      }
    } else {
      const bookVerses = idx.versesByBook.get(m.book.bookId) || [];
      bookVerses.slice(0, 4).forEach(addVerse);
    }
  }

  // Rank inverted-index hits
  const ranked = Array.from(docScores.entries())
    .sort((a, b) => b[1] - a[1]);

  const matchedBooks: BibleBook[] = [];
  const seenBooks = new Set<string>();
  for (const m of mentions) {
    if (!seenBooks.has(m.book.bookId)) {
      seenBooks.add(m.book.bookId);
      matchedBooks.push(m.book);
    }
  }

  const matchedTopics: TopicalStudyEntry[] = [];
  const matchedCharacters: BiblicalCharacter[] = [];
  const matchedLocations: BiblicalLocation[] = [];
  const matchedEvents: BiblicalEvent[] = [];
  const matchedTimelines: TimelinePeriod[] = [];
  const matchedQuizFacts: { ref: ScriptureReference; summary: string }[] = [];
  const matchedLessons: { title: string; summary: string; ref: ScriptureReference }[] = [];

  for (const [docIdx, score] of ranked) {
    const doc = idx.docs[docIdx];
    if (doc.kind === 'verse' && doc.verse && matchedVerses.length < 8 && score >= 2) {
      addVerse(doc.verse);
    } else if (doc.kind === 'book' && doc.book && !seenBooks.has(doc.book.bookId) && matchedBooks.length < 5) {
      seenBooks.add(doc.book.bookId);
      matchedBooks.push(doc.book);
    } else if (doc.kind === 'topic' && doc.topic && matchedTopics.length < 3) {
      matchedTopics.push(doc.topic);
    } else if (doc.kind === 'character' && doc.character && matchedCharacters.length < 3) {
      matchedCharacters.push(doc.character);
    } else if (doc.kind === 'location' && doc.location && matchedLocations.length < 3) {
      matchedLocations.push(doc.location);
    } else if (doc.kind === 'event' && doc.event && matchedEvents.length < 2) {
      matchedEvents.push(doc.event);
    } else if (doc.kind === 'timeline' && doc.timeline && matchedTimelines.length < 2) {
      matchedTimelines.push(doc.timeline);
    } else if (doc.kind === 'quiz' && doc.quizRef && doc.quizSummary && matchedQuizFacts.length < 3) {
      matchedQuizFacts.push({ ref: doc.quizRef, summary: doc.quizSummary });
    } else if (doc.kind === 'lesson' && doc.lessonRef && doc.lessonSummary && matchedLessons.length < 2) {
      matchedLessons.push({ title: doc.title, summary: doc.lessonSummary, ref: doc.lessonRef });
    }
  }

  // Pull verses linked from matched topics if no explicit verse matched yet
  if (matchedVerses.length === 0 && matchedTopics.length > 0) {
    for (const ref of matchedTopics[0].references) {
      const chVerses = idx.versesByChapter.get(`${ref.bookId}:${ref.chapter}`);
      const exact = chVerses?.find((v) => v.verse === ref.verseStart);
      if (exact) addVerse(exact);
    }
  }

  // Pull book records for matched verses if matchedBooks is empty
  if (matchedBooks.length === 0) {
    for (const v of matchedVerses) {
      const b = BOOK_MAP[v.bookId];
      if (b && !seenBooks.has(b.bookId)) {
        seenBooks.add(b.bookId);
        matchedBooks.push(b);
      }
    }
  }

  const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();

  return {
    mentions,
    matchedVerses,
    matchedBooks,
    matchedTopics,
    matchedCharacters,
    matchedLocations,
    matchedEvents,
    matchedTimelines,
    matchedQuizFacts,
    matchedLessons,
    scanStats: {
      booksScanned: BIBLE_BOOKS.length,
      chaptersScanned: idx.chapterCount,
      versesScanned: idx.verseCount,
      studyRecordsScanned: idx.docs.length,
      durationMs: Math.max(0.1, Number((endMs - startMs).toFixed(2))),
    },
  };
}

// ============================================================================
// 3. DEDICATED RESPONSE SYNTHESIS FOR ALL 6 MODES
// ============================================================================

function collectReferences(scan: ScanResult): ScriptureReference[] {
  const refs: ScriptureReference[] = [];
  const seen = new Set<string>();
  const pushRef = (r: ScriptureReference) => {
    if (!BOOK_MAP[r.bookId]) return;
    const key = `${r.bookId}:${r.chapter}:${r.verseStart}`;
    if (!seen.has(key)) {
      seen.add(key);
      refs.push(r);
    }
  };

  for (const m of scan.mentions) {
    pushRef({
      bookId: m.book.bookId,
      bookName: m.book.name,
      chapter: m.chapter || 1,
      verseStart: m.verseStart || 1,
      verseEnd: m.verseEnd,
      label: m.label === m.book.name ? `${m.book.name} 1` : m.label,
    });
  }
  for (const v of scan.matchedVerses.slice(0, 5)) {
    pushRef({
      bookId: v.bookId,
      bookName: v.bookName,
      chapter: v.chapter,
      verseStart: v.verse,
      label: v.reference,
    });
  }
  for (const t of scan.matchedTopics.slice(0, 1)) {
    t.references.forEach(pushRef);
  }
  for (const c of scan.matchedCharacters.slice(0, 1)) {
    c.scriptures.forEach(pushRef);
  }
  for (const q of scan.matchedQuizFacts.slice(0, 2)) {
    pushRef(q.ref);
  }
  if (refs.length === 0 && scan.matchedBooks[0]) {
    const b = scan.matchedBooks[0];
    pushRef({ bookId: b.bookId, bookName: b.name, chapter: 1, verseStart: 1, label: `${b.name} 1` });
  }
  return refs.slice(0, 6);
}

function selectLexiconWords(question: string, scan: ScanResult): { word: string; original: string; meaning: string }[] {
  const haystack = [
    question,
    ...scan.matchedBooks.map((b) => `${b.name} ${b.testament} ${b.mainThemes.join(' ')}`),
    ...scan.matchedTopics.map((t) => t.keywords.join(' ')),
    ...scan.matchedVerses.map((v) => v.text),
  ]
    .join(' ')
    .toLowerCase();

  const scored = OFFLINE_LEXICON.map((entry) => {
    let score = 0;
    for (const tag of entry.tags) {
      if (haystack.includes(tag)) score += 2;
    }
    return { entry, score };
  })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ entry }) => ({
      word: entry.word,
      original: entry.original,
      meaning: entry.meaning,
    }));

  if (scored.length > 0) return scored;
  return [
    {
      word: 'Scripture / Word',
      original: 'דָּבָר / γραφή (Davar / Graphe)',
      meaning: 'God’s purposeful spoken word and the sacred writings preserved across the 66-book library.',
    },
    {
      word: 'Steadfast Love & Grace',
      original: 'חֶסֶד / χάρις (Hesed / Charis)',
      meaning: 'Unmerited divine faithfulness and mercy running from Genesis through Revelation.',
    },
  ];
}

function buildDeepStudyPayload(
  question: string,
  scan: ScanResult,
  primaryLabel: string,
  attachedContext: { bookId: string; chapter: number; verses: number[]; passageText: string } | null
): NonNullable<AIMessage['deepStudy']> {
  const primaryBook = scan.matchedBooks[0];
  const primaryTopic = scan.matchedTopics[0];
  const primaryChar = scan.matchedCharacters[0];
  const primaryEvent = scan.matchedEvents[0];
  const primaryLoc = scan.matchedLocations[0];
  const verseQuotes = scan.matchedVerses
    .slice(0, 4)
    .map((v) => `${v.reference}: "${v.text}"`)
    .join(' | ');

  const passageOverviewParts: string[] = [];
  if (attachedContext?.passageText) {
    passageOverviewParts.push(`Selected Passage (${primaryLabel}): "${attachedContext.passageText}"`);
  } else if (verseQuotes) {
    passageOverviewParts.push(`Matched On-Device Verses: ${verseQuotes}`);
  }
  if (primaryBook) {
    passageOverviewParts.push(
      `${primaryBook.name} (${primaryBook.testament === 'old' ? 'Old' : 'New'} Testament · ${primaryBook.category}, ${primaryBook.chapterCount} chapters): ${primaryBook.description}`
    );
  }
  if (primaryTopic) {
    passageOverviewParts.push(primaryTopic.explanation);
  } else if (primaryChar) {
    passageOverviewParts.push(`${primaryChar.name} (${primaryChar.role}): ${primaryChar.biography}`);
  } else if (primaryEvent) {
    passageOverviewParts.push(`${primaryEvent.title}: ${primaryEvent.summary}`);
  } else if (scan.matchedQuizFacts[0]) {
    passageOverviewParts.push(scan.matchedQuizFacts[0].summary);
  }
  if (passageOverviewParts.length === 0) {
    passageOverviewParts.push(
      `Local AI scanned ${scan.scanStats.booksScanned} Bible books, ${scan.scanStats.chaptersScanned} stored chapters (${scan.scanStats.versesScanned} verses), and ${scan.scanStats.studyRecordsScanned} study records in ${scan.scanStats.durationMs}ms for "${question}".`
    );
  }

  const historicalParts: string[] = [];
  if (primaryBook) {
    historicalParts.push(
      `Author & Date/Era: ${primaryBook.author} · ${primaryBook.era}. Background: ${primaryBook.historicalBackground}`
    );
  }
  if (primaryLoc) {
    historicalParts.push(`Geography (${primaryLoc.name}, ${primaryLoc.region}): ${primaryLoc.historicalContext}`);
  }
  if (scan.matchedTimelines[0]) {
    historicalParts.push(
      `Timeline Era (${scan.matchedTimelines[0].dateRange}): ${scan.matchedTimelines[0].summary}`
    );
  }
  if (primaryChar) {
    historicalParts.push(`Historical Figures: ${primaryChar.family} Key relationships: ${primaryChar.relationships.join('; ')}.`);
  }

  const literaryStructure = primaryBook
    ? `${primaryBook.name} belongs to the "${primaryBook.category}" section of the ${primaryBook.testament === 'old' ? 'Old' : 'New'} Testament (${primaryBook.chapterCount} chapters). Core theological motifs woven across the book include: ${primaryBook.mainThemes.join(', ')}. Notable figures: ${primaryBook.keyCharacters.join(', ')}.`
    : primaryTopic
      ? `Thematic thread across Scripture: ${primaryTopic.context}`
      : 'Scripture interprets individual verses in harmony with their surrounding paragraph, literary genre (narrative, poetry, prophecy, Gospel, or epistle), and wider canon.';

  const interpretivePerspectives: string[] = primaryTopic
    ? [...primaryTopic.perspectives]
    : [
        primaryBook?.category === 'Wisdom & Poetry'
          ? 'Wisdom & Poetic Reading: Uses Hebrew parallelism and vivid imagery to convey enduring principles rather than isolated mechanical formulas.'
          : primaryBook?.category === 'Prophecy / Apocalyptic' || primaryBook?.category === 'Major Prophets' || primaryBook?.category === 'Minor Prophets'
            ? 'Prophetic & Symbolic Reading: Speaks first to its original covenant generation while also employing symbolic vision pointing toward God’s ultimate kingdom.'
            : 'Historical-Grammatical Reading: Grounds meaning in the author’s words, covenant setting, and direct flow of the chapter.',
        'Canonical Harmony: Historic Christian traditions distinguish verified Scripture wording from later theological applications while reading Old and New Testaments together.',
      ];
  if (primaryEvent) {
    interpretivePerspectives.push(`Historical Caution: ${primaryEvent.reconstructionNotice}`);
  }

  const practicalApplications: string[] = [];
  if (primaryTopic) {
    practicalApplications.push(primaryTopic.application);
    practicalApplications.push(...primaryTopic.questions.slice(0, 2).map((q) => `Reflection Question: ${q}`));
  } else if (primaryChar) {
    practicalApplications.push(...primaryChar.lessons);
    practicalApplications.push(`Trace ${primaryChar.name}'s story directly in ${primaryChar.scriptures.map((s) => s.label).join(', ')}.`);
  } else if (primaryBook) {
    practicalApplications.push(
      `Observation: Read the surrounding verses in ${primaryLabel} and trace how "${primaryBook.mainThemes[0]}" shapes the passage.`
    );
    practicalApplications.push(
      `Response: Practice one specific way ${primaryBook.mainThemes[1]?.toLowerCase() || 'trust in God'} can guide your speech, relationships, or prayers today.`
    );
    practicalApplications.push(
      `Community Study: Share ${primaryLabel} with a study group or save a brief note in your BIBLETRON Journal.`
    );
  } else {
    practicalApplications.push('Compare at least two Scriptures on this question in the Bible Reader to observe both context and practical wisdom.');
  }

  const refs = collectReferences(scan);
  const furtherReading = refs.map((r) => r.label);

  return {
    passageOverview: passageOverviewParts.join(' '),
    historicalContext:
      historicalParts.join(' ') ||
      'Context spans Israel’s covenant story through the early church; check surrounding chapters in the Reader for exact historical framing.',
    literaryStructure,
    importantWords: selectLexiconWords(question, scan),
    interpretivePerspectives,
    practicalApplications,
    furtherReading,
  };
}

export function runLocalOfflineAI(params: {
  conversationId?: string;
  question: string;
  mode: AIMode;
  attachedContext: { bookId: string; chapter: number; verses: number[]; passageText: string } | null;
  translation: TranslationId;
  existingConversations: AIConversation[];
}): { conversation: AIConversation; message: AIMessage } {
  const { conversationId, question, mode, attachedContext, translation, existingConversations } = params;
  const scan = scanCorpus(question, attachedContext, translation);

  const references = collectReferences(scan);
  const primaryMention = scan.mentions[0];
  const primaryBook = scan.matchedBooks[0];
  const primaryTopic = scan.matchedTopics[0];
  const primaryChar = scan.matchedCharacters[0];
  const primaryLoc = scan.matchedLocations[0];
  const primaryEvent = scan.matchedEvents[0];
  const primaryTimeline = scan.matchedTimelines[0];
  const primaryLabel =
    primaryMention?.label ||
    scan.matchedVerses[0]?.reference ||
    primaryBook?.name ||
    primaryChar?.name ||
    primaryLoc?.name ||
    primaryTopic?.title ||
    'Scripture Study';

  const scanBadge = `Scanned ${scan.scanStats.booksScanned} books, ${scan.scanStats.chaptersScanned} chapters (${scan.scanStats.versesScanned} verses), and ${scan.scanStats.studyRecordsScanned} study entries on-device in ${scan.scanStats.durationMs}ms.`;
  const perspectivesFooter = `${scanBadge} Offline Local AI separates verified Scripture wording from theological interpretation.`;

  const verseSnippet = (limit = 3) =>
    scan.matchedVerses
      .slice(0, limit)
      .map((v) => `${v.reference} (${translation}): "${v.text}"`)
      .join('\n');

  let title = `${mode === 'Study' ? 'Deep Study' : mode} · ${primaryLabel}`;
  let simpleExplanation = '';
  let context = '';
  let deeperUnderstanding = '';
  let realLifeApplication = '';
  let deepStudyPayload: AIMessage['deepStudy'] | undefined;
  let followUpQuestions: string[] = [];

  if (mode === 'Study') {
    deepStudyPayload = buildDeepStudyPayload(question, scan, primaryLabel, attachedContext);
    simpleExplanation = deepStudyPayload.passageOverview;
    followUpQuestions = [
      `Compare ${primaryLabel} with related passages`,
      `Apply ${primaryLabel} to daily life`,
      `Research the historical setting of ${primaryLabel}`,
    ];
  } else if (mode === 'Interpret') {
    const quotes = attachedContext?.passageText
      ? `Selected Text (${primaryLabel}): "${attachedContext.passageText}"\n`
      : scan.matchedVerses.length > 0
        ? `Verified Text:\n${verseSnippet(2)}\n`
        : '';

    const coreMeaning =
      primaryTopic?.explanation ||
      (primaryBook
        ? `Within ${primaryBook.name} (${primaryBook.category}), this passage centers on ${primaryBook.mainThemes.join(', ')}. ${primaryBook.description}`
        : primaryChar
          ? `${primaryChar.name}’s account highlights: ${primaryChar.lessons.join(' ')}`
          : scan.matchedQuizFacts[0]?.summary ||
            `Reading "${question}" through Scripture’s unified narrative emphasizes God’s covenant faithfulness, truth, and grace.`);

    simpleExplanation = `${quotes}${coreMeaning}`.trim();
    context = primaryBook
      ? `Literary Genre & Setting: ${primaryBook.name} is classified as ${primaryBook.category} (${primaryBook.testament === 'old' ? 'Old' : 'New'} Testament), written by ${primaryBook.author} (${primaryBook.era}). ${primaryBook.historicalBackground}`
      : primaryTimeline
        ? `Covenant Context (${primaryTimeline.dateRange}): ${primaryTimeline.summary}`
        : `Canonical Context: Interpreting Scripture faithfully requires reading verses inside their paragraph, literary genre, and testament covenant.`;

    const perspectivesList = primaryTopic
      ? primaryTopic.perspectives.map((p, i) => `${i + 1}. ${p}`).join('\n')
      : primaryBook?.category === 'Wisdom & Poetry'
        ? '1. Poetic/Wisdom Perspective: Recognizes Hebrew parallelism and general principles rather than mechanical guarantees.\n2. Devotional Reading: Uses these lines as prayerful meditation in daily trust.'
        : primaryBook?.category === 'Prophecy / Apocalyptic'
          ? '1. Historical Preterist/Contextual View: Emphasizes the immediate message to original readers facing empire pressure.\n2. Symbolic / Futurist View: Sees recurring spiritual conflict and ultimate future renewal.'
          : '1. Grammatical-Historical Meaning: Anchors interpretation in what the author communicated to the original audience.\n2. Canonical / Christ-Centered Reading: Traces how the passage connects to the broader redemptive story of Scripture.';

    deeperUnderstanding = `Interpretive Perspectives (Text vs. Interpretation):\n${perspectivesList}${primaryTopic ? `\nCore Synthesis: ${primaryTopic.deeper}` : ''}`;
    realLifeApplication =
      primaryTopic?.application ||
      `Reflection Check: Notice the boundary between what ${primaryLabel} explicitly states and how different faithful traditions apply it today.`;
    followUpQuestions = [
      `Deep Study on ${primaryLabel}`,
      `Compare ${primaryLabel} with cross-references`,
      `Apply ${primaryLabel} practically`,
    ];
  } else if (mode === 'Compare') {
    if (scan.mentions.length >= 2) {
      const a = scan.mentions[0];
      const b = scan.mentions[1];
      title = `Comparison · ${a.label} vs. ${b.label}`;
      const versesA = scan.matchedVerses.filter((v) => v.bookId === a.book.bookId).slice(0, 2);
      const versesB = scan.matchedVerses.filter((v) => v.bookId === b.book.bookId).slice(0, 2);

      simpleExplanation = [
        `Passage A — ${a.label} (${a.book.category}, ${a.book.era}): ${a.book.description}`,
        versesA.length ? versesA.map((v) => `  • ${v.reference}: "${v.text}"`).join('\n') : '',
        `Passage B — ${b.label} (${b.book.category}, ${b.book.era}): ${b.book.description}`,
        versesB.length ? versesB.map((v) => `  • ${v.reference}: "${v.text}"`).join('\n') : '',
      ]
        .filter(Boolean)
        .join('\n');

      const sharedThemes = a.book.mainThemes.filter((t) =>
        b.book.mainThemes.some((t2) => t2.toLowerCase().includes(t.toLowerCase().split(' ')[0]))
      );
      context = `Historical & Literary Contrast:\n• ${a.book.name}: ${a.book.author} (${a.book.testament.toUpperCase()}) — Themes: ${a.book.mainThemes.join(', ')}.\n• ${b.book.name}: ${b.book.author} (${b.book.testament.toUpperCase()}) — Themes: ${b.book.mainThemes.join(', ')}.`;
      deeperUnderstanding =
        primaryTopic?.deeper ||
        `Cross-Reference Harmony: ${sharedThemes.length ? `Both highlight ${sharedThemes.join(', ')}.` : `${a.book.name} and ${b.book.name} complement each other across ${a.book.testament === b.book.testament ? 'the same Testament' : 'both Old and New Testaments'}, illustrating how Scripture interprets Scripture.`}`;
      realLifeApplication =
        primaryTopic?.application ||
        `Study Exercise: Read ${a.label} and ${b.label} side by side in the Bible Reader and note one shared promise and one unique emphasis in each.`;
    } else if (scan.matchedCharacters.length >= 2) {
      const c1 = scan.matchedCharacters[0];
      const c2 = scan.matchedCharacters[1];
      title = `Comparison · ${c1.name} & ${c2.name}`;
      simpleExplanation = `1. ${c1.name} (${c1.role}, ${c1.era}): ${c1.biography}\n2. ${c2.name} (${c2.role}, ${c2.era}): ${c2.biography}`;
      context = `Key Events Compared:\n• ${c1.name}: ${c1.importantEvents.slice(0, 2).join('; ')}\n• ${c2.name}: ${c2.importantEvents.slice(0, 2).join('; ')}`;
      deeperUnderstanding = `Shared Lessons: ${c1.lessons[0] || ''} | ${c2.lessons[0] || ''}`;
      realLifeApplication = `Read ${c1.scriptures[0]?.label || 'the Old Testament'} alongside ${c2.scriptures[0]?.label || 'the New Testament'} to see how God works across different callings.`;
    } else {
      title = `Cross-Reference Comparison · ${primaryLabel}`;
      const parallelVerses = scan.matchedVerses.slice(0, 4);
      const secondaryBook = scan.matchedBooks[1];
      simpleExplanation =
        parallelVerses.length > 0
          ? `Parallel Passages Discovered Across Scripture:\n${parallelVerses.map((v) => `• ${v.reference} (${v.bookName}): "${v.text}"`).join('\n')}`
          : primaryBook
            ? `Comparing ${primaryBook.name} (${primaryBook.testament.toUpperCase()} · ${primaryBook.category}): ${primaryBook.description}${secondaryBook ? `\nRelated Book — ${secondaryBook.name}: ${secondaryBook.description}` : ''}`
            : primaryTopic?.explanation || `Comparing related biblical passages on "${question}".`;
      context = primaryTopic
        ? `Cross-Testament Connection: ${primaryTopic.context}`
        : primaryBook
          ? `${primaryBook.name} (${primaryBook.era}) connects with ${scan.matchedQuizFacts[0]?.ref.label || 'wider biblical themes'} through ${primaryBook.mainThemes.join(', ')}.`
          : 'Reading OT and NT passages side by side highlights promises, echoes, and fulfillment.';
      deeperUnderstanding =
        primaryTopic?.deeper ||
        `Notice how ${scan.matchedVerses.length > 1 ? `${scan.matchedVerses[0].bookName} and ${scan.matchedVerses[scan.matchedVerses.length - 1].bookName}` : 'different biblical authors'} reinforce the same core truth from distinct angles.`;
      realLifeApplication =
        'Prompt: Tap any two supporting Scriptures below to open and compare them directly in your Bible Reader.';
    }
    followUpQuestions = [
      `Deep Study on ${primaryLabel}`,
      `Explain ${references[0]?.label || primaryLabel}`,
      `Apply this comparison today`,
    ];
  } else if (mode === 'Research') {
    title = `Historical & Biblical Research · ${primaryLabel}`;
    const researchSummaryParts: string[] = [];
    if (primaryBook) {
      researchSummaryParts.push(
        `Book Profile — ${primaryBook.name} (#${primaryBook.bookNumber} of 66 · ${primaryBook.testament === 'old' ? 'Old' : 'New'} Testament · ${primaryBook.category}, ${primaryBook.chapterCount} chapters): ${primaryBook.description}`
      );
    }
    if (primaryChar) {
      researchSummaryParts.push(`Biography (${primaryChar.name} · ${primaryChar.role}): ${primaryChar.biography}`);
    }
    if (primaryLoc) {
      researchSummaryParts.push(`Location (${primaryLoc.name} · ${primaryLoc.region}): ${primaryLoc.summary}`);
    }
    if (primaryEvent) {
      researchSummaryParts.push(`Historical Event (${primaryEvent.title}): ${primaryEvent.summary}`);
    }
    if (scan.matchedVerses.length > 0) {
      researchSummaryParts.push(`Key Text Witness:\n${verseSnippet(2)}`);
    }
    if (researchSummaryParts.length === 0 && primaryTopic) {
      researchSummaryParts.push(primaryTopic.explanation);
    }

    simpleExplanation = researchSummaryParts.join('\n\n') || `On-device research overview for "${question}".`;

    const histParts: string[] = [];
    if (primaryBook) {
      histParts.push(`Authorship & Era: ${primaryBook.author} · ${primaryBook.era}. Setting: ${primaryBook.historicalBackground}`);
    }
    if (primaryChar) {
      histParts.push(`Family & Relationships: ${primaryChar.family} Connected with: ${primaryChar.relationships.join(', ')}.`);
    }
    if (primaryLoc) {
      histParts.push(`Historical Geography: ${primaryLoc.historicalContext}${primaryLoc.reconstructionLabel ? ` (${primaryLoc.reconstructionLabel})` : ''}`);
    }
    if (primaryTimeline) {
      histParts.push(`Timeline Era (${primaryTimeline.dateRange}): ${primaryTimeline.title} — Key books: ${primaryTimeline.associatedBooks.join(', ')}.`);
    }
    context = histParts.join('\n') || 'Grounded in BIBLETRON’s 66-book historical encyclopedia and Bible World geography.';

    const deeperParts: string[] = [];
    if (primaryBook) {
      deeperParts.push(`Major Themes: ${primaryBook.mainThemes.join(', ')}. Key Figures: ${primaryBook.keyCharacters.join(', ')}.`);
    }
    if (primaryEvent) {
      deeperParts.push(`Record & Reconstruction Distinction: ${primaryEvent.reconstructionNotice}`);
    }
    if (scan.matchedQuizFacts.length > 0) {
      deeperParts.push(`Verified Fact Check: ${scan.matchedQuizFacts.map((q) => q.summary).join(' ')}`);
    }
    if (scan.matchedLessons.length > 0) {
      deeperParts.push(`Academy Insight (${scan.matchedLessons[0].title}): ${scan.matchedLessons[0].summary}`);
    }
    deeperUnderstanding = deeperParts.join('\n') || primaryTopic?.deeper || 'Distinguishes biblical narrative details from historical and archaeological reconstruction.';

    realLifeApplication =
      primaryChar?.lessons.join(' · ') ||
      primaryTopic?.application ||
      `Explore ${primaryLabel} visually inside Bible World or trace its full chapters inside the Bible Reader.`;

    followUpQuestions = [
      `Deep Study on ${primaryLabel}`,
      `Interpret ${primaryLabel}`,
      `Generate study questions on ${primaryLabel}`,
    ];
  } else if (mode === 'Apply') {
    title = `Practical Application & Study Questions · ${primaryLabel}`;
    const anchorQuote = attachedContext?.passageText
      ? `"${attachedContext.passageText}"`
      : scan.matchedVerses[0]
        ? `${scan.matchedVerses[0].reference} — "${scan.matchedVerses[0].text}"`
        : primaryBook
          ? `${primaryBook.name} (${primaryBook.mainThemes.join(', ')})`
          : primaryLabel;

    simpleExplanation = `Scripture Anchor: ${anchorQuote}\n\nHeart Takeaway: ${primaryTopic?.explanation || primaryChar?.lessons.join(' ') || primaryBook?.description || 'Bring God’s truth into daily decisions, speech, and care for others.'}`;

    const qs = primaryTopic?.questions.length
      ? primaryTopic.questions
      : [
          `Observation: What key truth, promise, or command stands out in ${primaryLabel}?`,
          `Context: How does ${primaryBook ? `${primaryBook.name}'s theme of "${primaryBook.mainThemes[0]}"` : 'the surrounding chapter'} keep us from misapplying a single line?`,
          `Heart Check: Where do you feel invited to trust, obey, forgive, or encourage someone this week?`,
        ];

    context = `Why Context Guides Application:\n${primaryTopic?.context || (primaryBook ? `${primaryBook.author} wrote ${primaryBook.name} (${primaryBook.era}) addressing ${primaryBook.mainThemes.slice(0, 2).join(' and ').toLowerCase()}.` : 'Always observe what the passage meant to its first hearers before applying its timeless principle today.')}`;
    deeperUnderstanding = `Study & Discussion Questions:\n${qs.map((q, i) => `${i + 1}. ${q}`).join('\n')}`;
    realLifeApplication = `Today’s Concrete Step:\n${primaryTopic?.application || `Take 3 quiet minutes with ${primaryLabel}, choose one attitude or action to practice today, and capture your reflection in your Journal.`}`;

    followUpQuestions = [
      `Explain ${primaryLabel}`,
      `Deep Study on ${primaryLabel}`,
      `Compare ${primaryLabel} with related verses`,
    ];
  } else {
    // EXPLAIN mode (Default)
    title = `Explanation · ${primaryLabel}`;
    if (attachedContext?.passageText) {
      simpleExplanation = `Selected Passage (${primaryLabel}, ${translation}): "${attachedContext.passageText}"\n\n${primaryTopic?.explanation || (primaryBook ? `Inside ${primaryBook.name} (${primaryBook.category}), this passage develops ${primaryBook.mainThemes.slice(0, 2).join(' and ').toLowerCase()}: ${primaryBook.description}` : 'Explains how God’s character and covenant faithfulness meet human need.')}`;
    } else if (scan.matchedVerses.length > 0) {
      simpleExplanation = `Verified Scripture (${translation}):\n${verseSnippet(3)}\n\nPlain Meaning: ${primaryTopic?.explanation || (primaryBook ? `In ${primaryBook.name}, this emphasizes ${primaryBook.mainThemes.join(', ').toLowerCase()} — ${primaryBook.description}` : scan.matchedQuizFacts[0]?.summary || 'These verses illuminate God’s faithfulness and wise living.')}`;
    } else if (primaryChar) {
      title = `Biblical Explanation · ${primaryChar.name}`;
      simpleExplanation = `${primaryChar.name} (${primaryChar.role} · ${primaryChar.era}): ${primaryChar.biography}`;
    } else if (primaryBook) {
      title = `${primaryBook.name}${primaryMention?.chapter ? ` Chapter ${primaryMention.chapter}` : ''} · Book Explanation`;
      simpleExplanation = `${primaryBook.name} (${primaryBook.testament === 'old' ? 'Old' : 'New'} Testament · ${primaryBook.category}, ${primaryBook.chapterCount} chapters): ${primaryBook.description}${primaryMention?.chapter && !scan.matchedVerses.length ? `\n\nNote: Chapter ${primaryMention.chapter} full verse text can also be saved offline via "Download Chapter" when connected; above is the verified book-level summary and known key references.` : ''}`;
    } else if (primaryTopic) {
      title = primaryTopic.title;
      simpleExplanation = primaryTopic.explanation;
    } else if (scan.matchedQuizFacts.length > 0) {
      simpleExplanation = scan.matchedQuizFacts.map((q) => q.summary).join('\n\n');
    } else if (primaryLoc) {
      simpleExplanation = `${primaryLoc.name} (${primaryLoc.region}): ${primaryLoc.summary}`;
    } else {
      simpleExplanation = `Across the 66-book Bible library, Scripture traces God’s faithful covenant, wisdom for daily life, and redemption through Christ. For "${question}", try referencing a book/chapter (e.g., "Explain Genesis 1:1", "Acts 2", "Ephesians 2:8") or topic (grace, anxiety, prayer, love, wisdom, creation, Exodus).`;
    }

    context =
      primaryTopic?.context ||
      (primaryBook
        ? `Author & Era: ${primaryBook.author} · ${primaryBook.era}. ${primaryBook.historicalBackground}`
        : primaryChar
          ? `Family & Milestones: ${primaryChar.family} Key events: ${primaryChar.importantEvents.slice(0, 3).join('; ')}.`
          : primaryTimeline
            ? `${primaryTimeline.dateRange}: ${primaryTimeline.summary}`
            : `Scanned ${scan.scanStats.versesScanned} local verses and all 66 books offline.`);

    deeperUnderstanding =
      primaryTopic?.deeper ||
      (primaryBook
        ? `Key Themes in ${primaryBook.name}: ${primaryBook.mainThemes.join(', ')}. Notable figures: ${primaryBook.keyCharacters.join(', ')}.${scan.matchedQuizFacts[0] ? ` Supporting note: ${scan.matchedQuizFacts[0].summary}` : ''}`
        : primaryChar
          ? `Relationships & Influence: ${primaryChar.relationships.join('; ')}.`
          : 'Reading any verse within its surrounding chapter and comparing OT/NT echoes ensures balanced understanding.');

    realLifeApplication =
      primaryTopic?.application ||
      primaryChar?.lessons.join(' · ') ||
      `Reflection: Tap any supporting Scripture below to open it in the Bible Reader, or switch to Deep Study, Compare, Interpret, Research, or Apply for another angle.`;

    followUpQuestions = [
      `Deep Study on ${primaryLabel}`,
      `Compare ${primaryLabel} with another passage`,
      `Apply ${primaryLabel} to daily life`,
    ];
  }

  const assistantMsg: AIMessage = {
    id: `msg_off_${Date.now()}_a`,
    role: 'assistant',
    mode,
    engineMode: 'offline',
    engineLabel: 'Offline Mode · Local AI (On-Device Full Scanner)',
    content: simpleExplanation,
    ...(deepStudyPayload
      ? { deepStudy: deepStudyPayload }
      : {
          sections: {
            title,
            simpleExplanation,
            context,
            deeperUnderstanding,
            realLifeApplication,
            perspectivesNote: perspectivesFooter,
          },
        }),
    references,
    followUpQuestions,
    selectedPassage: attachedContext?.passageText || undefined,
    createdAt: new Date().toISOString(),
  };

  const userMsg: AIMessage = {
    id: `msg_off_${Date.now()}_u`,
    role: 'user',
    mode,
    engineMode: 'offline',
    content: question,
    references: [],
    followUpQuestions: [],
    selectedPassage: attachedContext?.passageText || undefined,
    createdAt: new Date().toISOString(),
  };

  let conv = conversationId ? existingConversations.find((c) => c.id === conversationId) : undefined;
  if (conv) {
    conv = {
      ...conv,
      messages: [...conv.messages, userMsg, assistantMsg],
      updatedAt: new Date().toISOString(),
    };
  } else {
    conv = {
      id: `conv_off_${Date.now()}`,
      title: `[Offline] ${question.length > 40 ? `${question.slice(0, 40)}…` : question}`,
      contextRef: primaryMention ? primaryMention.label : primaryBook ? primaryBook.name : undefined,
      messages: [userMsg, assistantMsg],
      updatedAt: new Date().toISOString(),
    };
  }

  return { conversation: conv, message: assistantMsg };
}

export function exportFullBibletronBundle(): void {
  if (typeof window === 'undefined') return;
  try {
    const bundle = {
      app: 'BIBLETRON',
      tagline: 'Discover. Understand. Grow.',
      version: '2.5.0',
      exportedAt: new Date().toISOString(),
      bibleBooks: BIBLE_BOOKS,
      bibleWorldLocations: BIBLE_WORLD_LOCATIONS,
      biblicalCharacters: BIBLICAL_CHARACTERS,
      biblicalEvents: BIBLICAL_EVENTS,
      discoveryMissions: DISCOVERY_MISSIONS,
      timelinePeriods: TIMELINE_PERIODS,
      quizQuestions: QUIZ_QUESTION_BANK,
      academyCourses: ACADEMY_COURSES,
      downloadedChapters: listDownloadedChapters('KJV'),
      offlineInstructions: 'This file contains the full offline BIBLETRON app bundle including all scripture books, Bible World interactive index, characters, events, missions, timeline periods, quiz questions, academy courses, and offline local AI corpus.',
    };

    const jsonStr = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bibletron-full-app-bundle-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  } catch {
    // ignore export error
  }
}

