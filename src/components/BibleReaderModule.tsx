import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Highlighter,
  Maximize2,
  Minimize2,
  NotebookPen,
  Search,
  Sparkles,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BIBLE_BOOKS, BOOK_MAP } from '../data/bibleBooks.ts';
import { getDownloadedChapter, saveDownloadedChapter } from '../utils/offlineLibrary.ts';
import { fetchClientFullBibleChapter, searchClientFullBible } from '../utils/fullBibleClient.ts';
import { safeParseResponseJson } from '../utils/safeJson.ts';
import {
  AIMode,
  BibleBook,
  BibleVerse,
  BookmarkItem,
  HighlightItem,
  TranslationId,
} from '../types/bibletron.ts';

interface BibleReaderModuleProps {
  initialBookId: string;
  initialChapter: number;
  initialVerse?: number;
  translation: TranslationId;
  fontSize: number;
  completedChapters: string[];
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  onChangeTranslation: (t: TranslationId) => void;
  onChangeFontSize: (s: number) => void;
  onToggleChapterComplete: (bookId: string, chapter: number, completed: boolean) => Promise<void>;
  onToggleBookmark: (verse: BibleVerse) => Promise<void>;
  onToggleHighlight: (bookId: string, chapter: number, verse: number, color: 'gold' | 'sage' | 'amber') => Promise<void>;
  onAskBibletron: (
    mode: AIMode,
    question: string,
    passageText: string,
    bookId: string,
    chapter: number,
    verses: number[]
  ) => void;
  onSaveToJournal: (verse: BibleVerse) => void;
  onWatchVideosForBook: (bookId: string) => void;
}

type ReaderSubView = 'library' | 'book-detail' | 'reader' | 'search';

export const BibleReaderModule: React.FC<BibleReaderModuleProps> = ({
  initialBookId,
  initialChapter,
  initialVerse,
  translation,
  fontSize,
  completedChapters,
  bookmarks,
  highlights,
  onChangeTranslation,
  onChangeFontSize,
  onToggleChapterComplete,
  onToggleBookmark,
  onToggleHighlight,
  onAskBibletron,
  onSaveToJournal,
  onWatchVideosForBook,
}) => {
  const [subView, setSubView] = useState<ReaderSubView>('reader');
  const [testamentFilter, setTestamentFilter] = useState<'all' | 'old' | 'new'>('all');
  const [bookSearch, setBookSearch] = useState('');
  const [activeBookId, setActiveBookId] = useState(initialBookId || 'JHN');
  const [activeChapter, setActiveChapter] = useState(initialChapter || 3);
  const [verses, setVerses] = useState<BibleVerse[]>([]);
  const [loadingChapter, setLoadingChapter] = useState(false);
  const [chapterError, setChapterError] = useState('');
  const [selectedVerse, setSelectedVerse] = useState<BibleVerse | null>(null);
  const [compareVerses, setCompareVerses] = useState<{ translation: TranslationId; text: string }[] | null>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState('');

  // Search state
  const [scriptureQuery, setScriptureQuery] = useState('');
  const [searchResults, setSearchResults] = useState<BibleVerse[]>([]);
  const [aiSearchMatches, setAiSearchMatches] = useState<
    { reference: string; bookId: string; bookName: string; chapter: number; verse: number; summary: string }[]
  >([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [lastSearchedQuery, setLastSearchedQuery] = useState('');
  const [searchError, setSearchError] = useState('');

  const longPressTimer = useRef<number | null>(null);
  const pendingTargetVerseRef = useRef<number | null>(null);

  const activeBook: BibleBook = BOOK_MAP[activeBookId] || BIBLE_BOOKS[42]; // John default

  useEffect(() => {
    setActiveBookId(initialBookId);
    setActiveChapter(initialChapter);
    if (initialVerse) {
      pendingTargetVerseRef.current = initialVerse;
    }
    setSubView('reader');
  }, [initialBookId, initialChapter, initialVerse]);

  useEffect(() => {
    if (subView !== 'reader') return;
    let cancelled = false;
    const targetVerse = pendingTargetVerseRef.current;
    pendingTargetVerseRef.current = null;

    setLoadingChapter(true);
    setChapterError('');
    setSelectedVerse(null);
    setCompareVerses(null);

    const offlineFallback = getDownloadedChapter(activeBookId, activeChapter, translation);

    const applyLoadedVerses = (loadedVerses: BibleVerse[], source: 'downloaded' | 'device-pack') => {
      setVerses(loadedVerses);
      setChapterError('');
      saveDownloadedChapter(
        activeBookId,
        activeBook.name,
        activeChapter,
        translation,
        loadedVerses,
        source
      );
      if (targetVerse) {
        const match = loadedVerses.find((v) => v.verse === targetVerse);
        if (match) {
          setSelectedVerse(match);
          window.setTimeout(() => {
            document.getElementById(`reader-verse-${match.verse}`)?.scrollIntoView({
              behavior: 'smooth',
              block: 'center',
            });
          }, 80);
        }
      }
    };

    const loadChapter = async () => {
      try {
        const r = await fetch(`/api/bible/${activeBookId}/${activeChapter}?translation=${translation}`);
        const data = await safeParseResponseJson(r);
        if (r.ok && Array.isArray(data.verses) && data.verses.length > 0) {
          if (!cancelled) {
            applyLoadedVerses(
              data.verses as BibleVerse[],
              data.source === 'local' ? 'device-pack' : 'downloaded'
            );
          }
          return;
        }
      } catch {
        // Fallback to full client Bible bundle below
      }

      const clientFullVerses = await fetchClientFullBibleChapter(
        activeBookId,
        activeChapter,
        translation
      );
      if (!cancelled && clientFullVerses && clientFullVerses.length > 0) {
        applyLoadedVerses(clientFullVerses, 'device-pack');
        return;
      }

      if (!cancelled) {
        if (offlineFallback) {
          setVerses(offlineFallback.verses);
          setChapterError('');
          if (targetVerse) {
            const match = offlineFallback.verses.find((v) => v.verse === targetVerse);
            if (match) {
              setSelectedVerse(match);
              window.setTimeout(() => {
                document.getElementById(`reader-verse-${match.verse}`)?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'center',
                });
              }, 80);
            }
          }
        } else {
          setVerses([]);
          setChapterError(`Unable to load ${activeBook.name} ${activeChapter}. Please try again.`);
        }
      }
    };

    loadChapter().finally(() => {
      if (!cancelled) setLoadingChapter(false);
    });

    return () => {
      cancelled = true;
      window.speechSynthesis?.cancel();
      setIsSpeaking(false);
    };
  }, [activeBookId, activeChapter, translation, subView, activeBook.name]);

  const handleToggleAudio = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const text = verses.map((v) => `${v.verse}. ${v.text}`).join(' ');
    const utterance = new SpeechSynthesisUtterance(`${activeBook.name} chapter ${activeChapter}. ${text}`);
    utterance.rate = 0.95;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleCompareTranslations = async (v: BibleVerse) => {
    const targets: TranslationId[] = ['KJV', 'WEB', 'BBE', 'ASV'];
    const comparisons: { translation: TranslationId; text: string }[] = [];
    for (const t of targets) {
      let foundText: string | null = null;
      try {
        const r = await fetch(`/api/bible/${v.bookId}/${v.chapter}?translation=${t}`);
        if (r.ok) {
          const data = await safeParseResponseJson(r);
          const match = (data.verses as BibleVerse[]).find((item) => item.verse === v.verse);
          if (match) foundText = match.text;
        }
      } catch {
        // fallback below
      }
      if (!foundText) {
        const clientVerses = await fetchClientFullBibleChapter(v.bookId, v.chapter, t);
        const match = clientVerses?.find((item) => item.verse === v.verse);
        if (match) foundText = match.text;
      }
      if (foundText) {
        comparisons.push({ translation: t, text: foundText });
      }
    }
    setCompareVerses(comparisons);
  };

  const handleCopyVerse = async (v: BibleVerse) => {
    try {
      await navigator.clipboard.writeText(`${v.reference} (${translation}): "${v.text}"`);
      setCopiedMsg('Copied');
      setTimeout(() => setCopiedMsg(''), 1800);
    } catch {
      setCopiedMsg('Ready');
    }
  };

  const executeSearch = async (queryInput?: string) => {
    const trimmed = (queryInput ?? scriptureQuery).trim();
    if (!trimmed) return;
    if (queryInput !== undefined) {
      setScriptureQuery(queryInput);
    }
    setSearching(true);
    setHasSearched(true);
    setLastSearchedQuery(trimmed);
    setSearchError('');

    try {
      let apiHandled = false;
      try {
        const r = await fetch(
          `/api/bible/search?q=${encodeURIComponent(trimmed)}&translation=${translation}`
        );
        const data = await safeParseResponseJson(r);
        if (r.ok) {
          const direct = Array.isArray(data.results) ? (data.results as BibleVerse[]) : [];
          const topics = Array.isArray(data.aiMatches) ? data.aiMatches : [];
          if (direct.length > 0 || topics.length > 0) {
            setSearchResults(direct);
            setAiSearchMatches(topics);
            apiHandled = true;
          }
        }
      } catch {
        // Fallback to offline client Bible search below
      }

      if (!apiHandled) {
        const offlineHits = await searchClientFullBible(trimmed, translation, 25);
        setSearchResults(offlineHits);
        setAiSearchMatches([]);
      }
    } catch {
      setSearchError('Unable to complete search right now. Please try another verse or keyword.');
      setSearchResults([]);
      setAiSearchMatches([]);
    } finally {
      setSearching(false);
    }
  };

  const runSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeSearch();
  };

  const isChapterCompleted = completedChapters.includes(`${activeBookId}:${activeChapter}`);

  const filteredBooks = BIBLE_BOOKS.filter((b) => {
    if (testamentFilter !== 'all' && b.testament !== testamentFilter) return false;
    if (
      bookSearch.trim() &&
      !b.name.toLowerCase().includes(bookSearch.toLowerCase()) &&
      !b.category.toLowerCase().includes(bookSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const getBookCompletedCount = (bookId: string) =>
    completedChapters.filter((k) => k.startsWith(`${bookId}:`)).length;

  return (
    <div className={`${fullScreen ? 'fixed inset-0 z-50 bg-[#F6F1E6] dark:bg-[#09271E] overflow-y-auto' : ''} pb-20 md:pb-12`}>
      {/* Sub-navigation bar */}
      <div className="border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(
              [
                { id: 'reader', label: `${activeBook.name} ${activeChapter}` },
                { id: 'library', label: '66 Books Library' },
                { id: 'book-detail', label: 'Book Overview' },
                { id: 'search', label: 'Search Scripture' },
              ] as { id: ReaderSubView; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  subView === tab.id
                    ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                    : 'text-[#4C5B53] dark:text-[#DCE8DF] hover:bg-[#DCE8DF]/50 dark:hover:bg-[#09271E]/60'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {subView === 'reader' && (
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select Bible book"
                value={activeBookId}
                onChange={(e) => {
                  setActiveBookId(e.target.value);
                  setActiveChapter(1);
                }}
                className="px-2.5 py-1.5 rounded-md border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs font-medium"
              >
                {BIBLE_BOOKS.map((b) => (
                  <option key={b.bookId} value={b.bookId} className="bg-[#FFFDF8] dark:bg-[#09271E]">
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select chapter"
                value={activeChapter}
                onChange={(e) => setActiveChapter(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded-md border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs font-mono-num"
              >
                {Array.from({ length: activeBook.chapterCount }, (_, idx) => idx + 1).map((c) => (
                  <option key={c} value={c} className="bg-[#FFFDF8] dark:bg-[#09271E]">
                    Ch. {c}
                  </option>
                ))}
              </select>

              <select
                aria-label="Select translation"
                value={translation}
                onChange={(e) => onChangeTranslation(e.target.value as TranslationId)}
                className="px-2.5 py-1.5 rounded-md border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs font-semibold"
              >
                <option value="KJV" className="bg-[#FFFDF8] dark:bg-[#09271E]">KJV</option>
                <option value="WEB" className="bg-[#FFFDF8] dark:bg-[#09271E]">WEB</option>
                <option value="BBE" className="bg-[#FFFDF8] dark:bg-[#09271E]">BBE</option>
                <option value="ASV" className="bg-[#FFFDF8] dark:bg-[#09271E]">ASV</option>
              </select>

              <button
                type="button"
                onClick={() => onChangeFontSize(Math.max(15, fontSize - 2))}
                className="px-2 py-1.5 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium cursor-pointer"
                title="Decrease text size"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => onChangeFontSize(Math.min(28, fontSize + 2))}
                className="px-2 py-1.5 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium cursor-pointer"
                title="Increase text size"
              >
                A+
              </button>

              <button
                type="button"
                onClick={handleToggleAudio}
                className="px-2.5 py-1.5 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
              >
                {isSpeaking ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{isSpeaking ? 'Stop' : 'Listen'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (verses.length > 0) {
                    saveDownloadedChapter(activeBookId, activeBook.name, activeChapter, translation, verses, 'downloaded');
                    setCopiedMsg(`${activeBook.name} ${activeChapter} saved offline`);
                    setTimeout(() => setCopiedMsg(''), 2000);
                  }
                }}
                disabled={verses.length === 0}
                className="px-2.5 py-1.5 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                title="Save chapter locally for Offline Local AI"
              >
                <Download className="w-3.5 h-3.5 text-[#D5AD59]" />
                <span className="hidden sm:inline">Offline Copy</span>
              </button>

              <button
                type="button"
                onClick={() => setFullScreen(!fullScreen)}
                className="p-1.5 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 cursor-pointer"
                aria-label="Toggle distraction-free reading"
              >
                {fullScreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Screen 06: 66-Book Bible Library */}
      {subView === 'library' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                The 66 Books of Scripture
              </h1>
              <p className="text-sm text-[#4C5B53] dark:text-[#B8C8BE]">
                39 Old Testament · 27 New Testament · Select a book for context and chapter grid
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center p-1 rounded-lg bg-[#DCE8DF] dark:bg-[#103B2D]">
                {(['all', 'old', 'new'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTestamentFilter(t)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      testamentFilter === t
                        ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                        : 'text-[#4C5B53] dark:text-[#DCE8DF]'
                    }`}
                  >
                    {t === 'all' ? 'All 66' : t === 'old' ? 'Old Testament' : 'New Testament'}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Filter books…"
                className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBooks.map((book) => {
              const done = getBookCompletedCount(book.bookId);
              const pct = Math.round((done / book.chapterCount) * 100);
              return (
                <div
                  key={book.bookId}
                  className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                      <span>
                        {String(book.bookNumber).padStart(2, '0')} · {book.category}
                      </span>
                      <span className="font-mono-num">{book.chapterCount} ch</span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                      {book.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#4C5B53] dark:text-[#DCE8DF] line-clamp-2">
                      {book.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                      <span>Progress</span>
                      <span className="font-mono-num">{done}/{book.chapterCount} ({pct}%)</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#DCE8DF] dark:bg-[#09271E] overflow-hidden">
                      <div className="h-full bg-[#D5AD59]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveBookId(book.bookId);
                          setActiveChapter(1);
                          setSubView('reader');
                        }}
                        className="flex-1 py-1.5 rounded-md bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                      >
                        Read
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveBookId(book.bookId);
                          setSubView('book-detail');
                        }}
                        className="px-3 py-1.5 rounded-md border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-medium cursor-pointer"
                      >
                        Chapters & Info
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Screen 07 & 08: Book Details & Responsive Chapter Grid */}
      {subView === 'book-detail' && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-5">
            <div className="text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
              Book {activeBook.bookNumber} of 66 · {activeBook.testament === 'old' ? 'Old Testament' : 'New Testament'} · {activeBook.category}
            </div>
            <h1 className="text-3xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">{activeBook.name}</h1>
            <p className="text-base text-[#171C19] dark:text-[#DCE8DF] leading-relaxed">{activeBook.description}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 text-sm">
              <div>
                <h3 className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">Historical Background</h3>
                <p className="mt-1 text-[#4C5B53] dark:text-[#DCE8DF]">{activeBook.historicalBackground}</p>
                <p className="mt-2 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                  Era: {activeBook.era} · Author: {activeBook.author}
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">Main Themes & Key Figures</h3>
                <p className="mt-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                  Themes: {activeBook.mainThemes.join(' · ')}
                </p>
                <p className="mt-2 text-[#4C5B53] dark:text-[#DCE8DF]">
                  Characters: {activeBook.keyCharacters.join(', ')}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Select Chapter ({activeBook.chapterCount} Chapters)
              </h2>
              <span className="text-xs font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                {getBookCompletedCount(activeBook.bookId)} completed
              </span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
              {Array.from({ length: activeBook.chapterCount }, (_, idx) => idx + 1).map((chap) => {
                const done = completedChapters.includes(`${activeBook.bookId}:${chap}`);
                return (
                  <button
                    key={chap}
                    type="button"
                    onClick={() => {
                      setActiveChapter(chap);
                      setSubView('reader');
                    }}
                    className={`h-11 rounded-lg border font-mono-num text-sm font-semibold cursor-pointer transition-colors ${
                      done
                        ? 'bg-[#103B2D] text-[#F6F1E6] border-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E]'
                        : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25 hover:border-[#D5AD59]'
                    }`}
                  >
                    {chap}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Screen 10: Scripture & Natural-Language Search */}
      {subView === 'search' && (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">Search Scripture</h1>
            <p className="text-sm text-[#4C5B53] dark:text-[#B8C8BE]">
              Search by reference (e.g., John 3:16, Genesis 1:1-3), book (Song of Solomon 2:1, Obadiah), keyword (shepherd), or natural question.
            </p>
          </div>
          <form onSubmit={runSearch} className="flex gap-2">
            <input
              type="text"
              value={scriptureQuery}
              onChange={(e) => setScriptureQuery(e.target.value)}
              placeholder="Try: John 3:16, Song of Solomon 2:1, shepherd, or Where does Jesus talk about forgiveness?"
              className="flex-1 px-4 py-3 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-sm"
            />
            <button
              type="submit"
              disabled={searching || !scriptureQuery.trim()}
              className="px-5 py-3 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Search className="w-4 h-4" />
              <span>{searching ? 'Searching…' : 'Search'}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">Examples:</span>
            {[
              'John 3:16',
              'Song of Solomon 2:1',
              'Genesis 1:1-3',
              'shepherd',
              'Where does Jesus talk about forgiveness?',
              'Obadiah',
            ].map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => executeSearch(sample)}
                className="px-2.5 py-1 rounded-md border border-[#103B2D]/18 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs font-medium hover:border-[#D5AD59] cursor-pointer"
              >
                {sample}
              </button>
            ))}
          </div>

          {searchError && (
            <div className="rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50/70 dark:bg-red-950/30 p-4 text-xs text-red-700 dark:text-red-300">
              {searchError}
            </div>
          )}

          {searching && (
            <div className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
              Searching all 66 books ({translation})…
            </div>
          )}

          {!searching && hasSearched && searchResults.length === 0 && aiSearchMatches.length === 0 && !searchError && (
            <div className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-2 text-xs">
              <div className="font-semibold text-[#103B2D] dark:text-[#F6F1E6]">
                No Scripture matches found for “{lastSearchedQuery}”.
              </div>
              <p className="text-[#4C5B53] dark:text-[#B8C8BE]">
                Try a Bible book and chapter (e.g., Psalm 23 or Romans 8:28), a specific keyword (grace, peace, covenant), or click one of the example searches above.
              </p>
            </div>
          )}

          {searchResults.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#4C5B53] dark:text-[#D5AD59]">
                Scripture Matches ({searchResults.length} in {translation})
              </h2>
              {searchResults.map((v) => (
                <button
                  key={`${v.bookId}-${v.chapter}-${v.verse}`}
                  type="button"
                  onClick={() => {
                    pendingTargetVerseRef.current = v.verse;
                    setActiveBookId(v.bookId);
                    setActiveChapter(v.chapter);
                    setSubView('reader');
                  }}
                  className="w-full text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 hover:border-[#D5AD59] cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                    {v.reference} · {v.translationId}
                  </div>
                  <p className="mt-1.5 font-scripture text-base text-[#171C19] dark:text-[#F6F1E6]">
                    {v.text}
                  </p>
                </button>
              ))}
            </div>
          )}

          {aiSearchMatches.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-[#4C5B53] dark:text-[#D5AD59]">
                Topic & Question Passages ({aiSearchMatches.length})
              </h2>
              {aiSearchMatches.map((m, idx) => (
                <button
                  key={`${m.reference}-${idx}`}
                  type="button"
                  onClick={() => {
                    pendingTargetVerseRef.current = m.verse || null;
                    setActiveBookId(m.bookId);
                    setActiveChapter(m.chapter);
                    setSubView('reader');
                  }}
                  className="w-full text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 hover:border-[#D5AD59] cursor-pointer"
                >
                  <div className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                    {m.reference}
                  </div>
                  <p className="mt-1 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">{m.summary}</p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Screen 09: Flagship Bible Reader */}
      {subView === 'reader' && (
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main Reading Column (comfortable 65-75ch measure) */}
          <article className="lg:col-span-8 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
              <div>
                <div className="text-xs font-medium text-[#4C5B53] dark:text-[#D5AD59]">
                  {activeBook.category} · {translation}
                </div>
                <h1 className="mt-1 text-3xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {activeBook.name} {activeChapter}
                </h1>
              </div>

              <button
                type="button"
                onClick={() =>
                  onToggleChapterComplete(activeBookId, activeChapter, !isChapterCompleted)
                }
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                  isChapterCompleted
                    ? 'bg-[#DCE8DF] text-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E]'
                    : 'border border-[#103B2D]/25 dark:border-[#D5AD59]/30'
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{isChapterCompleted ? 'Chapter Completed' : 'Mark Complete'}</span>
              </button>
            </div>

            <p className="mt-4 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
              Click or double-click any verse (long-press on mobile) to open Bibletron study tools, highlights, or translation comparisons.
            </p>

            {loadingChapter ? (
              <div className="py-16 text-center text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                Loading {activeBook.name} {activeChapter} ({translation})…
              </div>
            ) : chapterError ? (
              <div className="py-12 space-y-4">
                <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF]">{chapterError}</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveBookId('JHN');
                    setActiveChapter(3);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  Open John 3 (Offline Available)
                </button>
              </div>
            ) : (
              <div className="mt-6 space-y-4 max-w-2xl">
                {verses.map((v) => {
                  const isSelected = selectedVerse?.verse === v.verse;
                  const hl = highlights.find(
                    (h) => h.bookId === v.bookId && h.chapter === v.chapter && h.verse === v.verse
                  );
                  const isBookmarked = bookmarks.some((b) => b.reference === v.reference);
                  const hlClass =
                    hl?.color === 'gold'
                      ? 'bg-[#D5AD59]/25'
                      : hl?.color === 'sage'
                      ? 'bg-[#DCE8DF]/65 dark:bg-[#DCE8DF]/20'
                      : hl?.color === 'amber'
                      ? 'bg-amber-200/45 dark:bg-amber-500/20'
                      : '';

                  return (
                    <div
                      key={v.verse}
                      id={`reader-verse-${v.verse}`}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setSelectedVerse(v);
                        setCompareVerses(null);
                      }}
                      onDoubleClick={() => {
                        setSelectedVerse(v);
                      }}
                      onTouchStart={() => {
                        longPressTimer.current = window.setTimeout(() => {
                          setSelectedVerse(v);
                        }, 450);
                      }}
                      onTouchEnd={() => {
                        if (longPressTimer.current) clearTimeout(longPressTimer.current);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedVerse(v);
                        }
                      }}
                      style={{ fontSize: `${fontSize}px`, lineHeight: 1.78 }}
                      className={`font-scripture rounded-lg px-3 py-1.5 transition-colors cursor-pointer ${hlClass} ${
                        isSelected
                          ? 'ring-1 ring-[#D5AD59] bg-[#D5AD59]/12'
                          : 'hover:bg-[#103B2D]/5 dark:hover:bg-[#F6F1E6]/5'
                      }`}
                    >
                      <sup className="font-mono-num text-xs font-semibold text-[#D5AD59] mr-2 select-none">
                        {v.verse}
                      </sup>
                      <span>{v.text}</span>
                      {isBookmarked && (
                        <Bookmark className="inline-block w-3.5 h-3.5 ml-2 text-[#D5AD59] fill-[#D5AD59]" />
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Prev / Next Chapter Navigation */}
            <div className="mt-10 pt-6 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 flex items-center justify-between">
              <button
                type="button"
                disabled={activeChapter <= 1}
                onClick={() => setActiveChapter((c) => Math.max(1, c - 1))}
                className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous Chapter</span>
              </button>
              <span className="text-xs font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                Chapter {activeChapter} of {activeBook.chapterCount}
              </span>
              <button
                type="button"
                disabled={activeChapter >= activeBook.chapterCount}
                onClick={() => setActiveChapter((c) => Math.min(activeBook.chapterCount, c + 1))}
                className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <span>Next Chapter</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </article>

          {/* Right Contextual Verse Margin Panel */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
            {selectedVerse ? (
              <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-5">
                <div>
                  <div className="text-xs font-semibold text-[#D5AD59]">
                    Selected Passage · {selectedVerse.reference}
                  </div>
                  <p className="mt-2 font-scripture text-sm text-[#171C19] dark:text-[#F6F1E6] leading-relaxed">
                    “{selectedVerse.text}”
                  </p>
                </div>

                {/* Primary AI Contextual Actions */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#4C5B53] dark:text-[#B8C8BE]">
                    BIBLETRON AI Actions
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onAskBibletron(
                          'Explain',
                          `Explain ${selectedVerse.reference} clearly in context.`,
                          selectedVerse.text,
                          selectedVerse.bookId,
                          selectedVerse.chapter,
                          [selectedVerse.verse]
                        )
                      }
                      className="px-3 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Ask / Explain</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskBibletron(
                          'Interpret',
                          `Provide contextual and theological interpretation for ${selectedVerse.reference}.`,
                          selectedVerse.text,
                          selectedVerse.bookId,
                          selectedVerse.chapter,
                          [selectedVerse.verse]
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold cursor-pointer"
                    >
                      Interpret
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskBibletron(
                          'Apply',
                          `Give practical everyday examples and reflection for ${selectedVerse.reference}.`,
                          selectedVerse.text,
                          selectedVerse.bookId,
                          selectedVerse.chapter,
                          [selectedVerse.verse]
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold cursor-pointer"
                    >
                      Give Examples
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAskBibletron(
                          'Compare',
                          `Show closely related scriptures and cross-references for ${selectedVerse.reference}.`,
                          selectedVerse.text,
                          selectedVerse.bookId,
                          selectedVerse.chapter,
                          [selectedVerse.verse]
                        )
                      }
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold cursor-pointer"
                    >
                      Related Verses
                    </button>
                  </div>
                </div>

                {/* Reader Utility Actions */}
                <div className="pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCompareTranslations(selectedVerse)}
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium cursor-pointer"
                    >
                      Compare Translations
                    </button>
                    <button
                      type="button"
                      onClick={() => onWatchVideosForBook(selectedVerse.bookId)}
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      <span>Watch Videos</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveToJournal(selectedVerse)}
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <NotebookPen className="w-3.5 h-3.5" />
                      <span>Save to Journal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(selectedVerse)}
                      className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Bookmark</span>
                    </button>
                  </div>

                  {/* Highlight Palette & Copy */}
                  <div className="flex items-center justify-between pt-2">
                    <div className="flex items-center gap-2 text-xs">
                      <Highlighter className="w-3.5 h-3.5 text-[#4C5B53] dark:text-[#B8C8BE]" />
                      {(['gold', 'sage', 'amber'] as const).map((color) => (
                        <button
                          key={color}
                          type="button"
                          onClick={() =>
                            onToggleHighlight(
                              selectedVerse.bookId,
                              selectedVerse.chapter,
                              selectedVerse.verse,
                              color
                            )
                          }
                          className={`px-2 py-1 rounded text-[11px] font-medium capitalize cursor-pointer border border-[#103B2D]/15 ${
                            color === 'gold'
                              ? 'bg-[#D5AD59]/35'
                              : color === 'sage'
                              ? 'bg-[#DCE8DF]'
                              : 'bg-amber-200/70 text-[#171C19]'
                          }`}
                        >
                          {color}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyVerse(selectedVerse)}
                      className="text-xs font-medium inline-flex items-center gap-1 underline cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedMsg || 'Copy'}</span>
                    </button>
                  </div>
                </div>

                {/* Inline Translation Comparison */}
                {compareVerses && compareVerses.length > 0 && (
                  <div className="pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2.5">
                    <p className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                      Translation Comparison
                    </p>
                    {compareVerses.map((c) => (
                      <div key={c.translation} className="text-xs space-y-0.5">
                        <span className="font-bold">{c.translation}: </span>
                        <span className="font-scripture text-[#4C5B53] dark:text-[#DCE8DF]">
                          {c.text}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
                <h3 className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {activeBook.name} · Study Notes
                </h3>
                <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                  {activeBook.historicalBackground}
                </p>
                <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                  <span className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">Themes: </span>
                  {activeBook.mainThemes.join(' · ')}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onAskBibletron(
                      'Study',
                      `Provide a Deep Study analysis of ${activeBook.name} chapter ${activeChapter}.`,
                      '',
                      activeBookId,
                      activeChapter,
                      []
                    )
                  }
                  className="w-full py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Deep Study {activeBook.name} {activeChapter}</span>
                </button>
              </div>
            )}

            {/* Quick Bookmarks Card */}
            {bookmarks.length > 0 && (
              <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-3">
                <div className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Saved Bookmarks ({bookmarks.length})
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {bookmarks.slice(0, 5).map((bm) => (
                    <button
                      key={bm.id}
                      type="button"
                      onClick={() => {
                        pendingTargetVerseRef.current = bm.verse;
                        if (bm.bookId === activeBookId && bm.chapter === activeChapter) {
                          const match = verses.find((v) => v.verse === bm.verse);
                          if (match) {
                            setSelectedVerse(match);
                            document.getElementById(`reader-verse-${match.verse}`)?.scrollIntoView({
                              behavior: 'smooth',
                              block: 'center',
                            });
                            return;
                          }
                        }
                        setActiveBookId(bm.bookId);
                        setActiveChapter(bm.chapter);
                      }}
                      className="w-full text-left text-xs hover:underline cursor-pointer block"
                    >
                      <span className="font-semibold">{bm.reference}</span> —{' '}
                      <span className="text-[#4C5B53] dark:text-[#B8C8BE] line-clamp-1">{bm.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
