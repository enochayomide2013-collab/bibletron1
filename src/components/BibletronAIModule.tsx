import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Cloud,
  Copy,
  Download,
  HardDrive,
  MessageSquarePlus,
  NotebookPen,
  Send,
  Sparkles,
  Video,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { BIBLE_BOOKS, BOOK_MAP } from '../data/bibleBooks.ts';
import {
  AIConversation,
  AIEngineMode,
  AIMessage,
  AIMode,
  ScriptureReference,
  TranslationId,
} from '../types/bibletron.ts';
import {
  DownloadedChapterRecord,
  listDownloadedChapters,
  loadOfflineAIConversations,
  runLocalOfflineAI,
  saveDownloadedChapter,
  saveOfflineAIConversations,
} from '../utils/offlineLibrary.ts';
import { resilientFetch, safeParseResponseJson } from '../utils/safeJson.ts';

interface PendingAIRequest {
  mode: AIMode;
  question: string;
  passageText: string;
  bookId: string;
  chapter: number;
  verses: number[];
}

interface BibletronAIModuleProps {
  conversations: AIConversation[];
  translation: TranslationId;
  pendingRequest: PendingAIRequest | null;
  onClearPending: () => void;
  onConversationsUpdate: (conv: AIConversation) => void;
  onOpenReference: (ref: ScriptureReference) => void;
  onSaveExplanationToJournal: (title: string, content: string, ref?: ScriptureReference) => void;
  onWatchVideos: (bookId: string) => void;
}

const AI_MODES: { id: AIMode; desc: string }[] = [
  { id: 'Explain', desc: 'Clear explanation & context' },
  { id: 'Interpret', desc: 'Theological perspectives' },
  { id: 'Compare', desc: 'Cross-references & parallels' },
  { id: 'Research', desc: 'History, culture & figures' },
  { id: 'Apply', desc: 'Everyday reflection' },
  { id: 'Study', desc: 'Deep chapter study workspace' },
];

const ONLINE_STARTER_PROMPTS: { label: string; mode: AIMode; prompt: string }[] = [
  {
    label: 'Understand John 3:16 in conversation with Nicodemus',
    mode: 'Explain',
    prompt: 'Explain John 3:16 in its conversation with Nicodemus.',
  },
  {
    label: 'Deep Study on Psalm 23 structure and Hebrew imagery',
    mode: 'Study',
    prompt: 'Provide a Deep Study analysis of Psalm 23.',
  },
  {
    label: 'Compare Paul’s teaching on faith and James’ teaching on works',
    mode: 'Compare',
    prompt: 'Compare Romans 3–5 and James 2 regarding faith and works.',
  },
  {
    label: 'Historical background of the Exodus from Egypt',
    mode: 'Research',
    prompt: 'Explore the historical and geographical background of Exodus 14.',
  },
];

const OFFLINE_STARTER_PROMPTS: { label: string; mode: AIMode; prompt: string }[] = [
  {
    label: 'Deep Study on Romans 8 & Psalm 23 structure and terms',
    mode: 'Study',
    prompt: 'Provide a Deep Study of Romans 8.',
  },
  {
    label: 'Explain John 3:16 & Nicodemus without Wi-Fi',
    mode: 'Explain',
    prompt: 'Explain John 3:16 in context.',
  },
  {
    label: 'Compare faith & works in Romans 5 and James 2',
    mode: 'Compare',
    prompt: 'Compare Romans 5 and James 2 regarding faith and works.',
  },
  {
    label: 'Interpret, Research & Apply Exodus 14 or Psalm 23',
    mode: 'Interpret',
    prompt: 'Interpret Psalm 23 and distinguish text from perspectives.',
  },
  {
    label: 'Research Moses, David & historical geography of Jerusalem',
    mode: 'Research',
    prompt: 'Research Moses and the Exodus from Egypt.',
  },
  {
    label: 'Apply Philippians 4:6–7 to anxiety & generate study questions',
    mode: 'Apply',
    prompt: 'Apply Philippians 4:6-7 to anxiety and generate study questions.',
  },
];

export const BibletronAIModule: React.FC<BibletronAIModuleProps> = ({
  conversations,
  translation,
  pendingRequest,
  onClearPending,
  onConversationsUpdate,
  onOpenReference,
  onSaveExplanationToJournal,
  onWatchVideos,
}) => {
  const [isBrowserOnline, setIsBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [engineMode, setEngineMode] = useState<AIEngineMode>(
    typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'online'
  );
  const [selectedMode, setSelectedMode] = useState<AIMode>('Explain');
  const [offlineConversations, setOfflineConversations] = useState<AIConversation[]>(() =>
    loadOfflineAIConversations()
  );
  const [activeConvId, setActiveConvId] = useState<string | undefined>(conversations[0]?.id);
  const [question, setQuestion] = useState('');
  const [attachedContext, setAttachedContext] = useState<{
    bookId: string;
    chapter: number;
    verses: number[];
    passageText: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [networkFallbackReady, setNetworkFallbackReady] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  // Offline mode downloaded chapters & chapter downloader
  const [downloadedChapters, setDownloadedChapters] = useState<DownloadedChapterRecord[]>(() =>
    listDownloadedChapters(translation)
  );
  const [selectedOfflineChapterKey, setSelectedOfflineChapterKey] = useState<string>(
    downloadedChapters[0]?.key || 'PSA:23'
  );
  const [dlBookId, setDlBookId] = useState('ROM');
  const [dlChapter, setDlChapter] = useState(12);
  const [dlStatus, setDlStatus] = useState('');
  const [downloadingChapter, setDownloadingChapter] = useState(false);

  // Selected verse quick input for Offline Explain Selected Verse
  const [offlineVerseNum, setOfflineVerseNum] = useState(1);

  useEffect(() => {
    setDownloadedChapters(listDownloadedChapters(translation));
  }, [translation]);

  useEffect(() => {
    const handleOnline = () => setIsBrowserOnline(true);
    const handleOffline = () => {
      setIsBrowserOnline(false);
      setEngineMode('offline');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const allConversations = useMemo(() => {
    const merged = [...conversations, ...offlineConversations];
    return merged.sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    );
  }, [conversations, offlineConversations]);

  const activeConversation = allConversations.find((c) => c.id === activeConvId) || null;
  const isOfflineConversation = Boolean(activeConversation?.id.startsWith('conv_off_'));

  const executeOfflinePrompt = (
    textToAsk: string,
    modeToUse: AIMode,
    ctx: typeof attachedContext,
    convIdOverride?: string
  ) => {
    const validOfflineConvId = convIdOverride?.startsWith('conv_off_') ? convIdOverride : undefined;
    const { conversation } = runLocalOfflineAI({
      conversationId: validOfflineConvId,
      question: textToAsk,
      mode: modeToUse,
      attachedContext: ctx,
      translation,
      existingConversations: offlineConversations,
    });
    const updatedList = [
      conversation,
      ...offlineConversations.filter((c) => c.id !== conversation.id),
    ];
    setOfflineConversations(updatedList);
    saveOfflineAIConversations(updatedList);
    setActiveConvId(conversation.id);
    setQuestion('');
    setError('');
    setNetworkFallbackReady(false);
  };

  const sendPrompt = async (
    textToAsk: string,
    modeToUse: AIMode,
    ctx: typeof attachedContext,
    convIdOverride?: string,
    forcedEngine?: AIEngineMode
  ) => {
    if (!textToAsk.trim()) return;
    const chosenEngine = forcedEngine || engineMode;

    if (chosenEngine === 'offline') {
      executeOfflinePrompt(textToAsk, modeToUse, ctx, convIdOverride);
      return;
    }

    if (!isBrowserOnline) {
      setError(
        'No Wi-Fi or mobile data connection detected. Switch to Offline Mode (Local AI) to explain verses, summarize downloaded chapters, and generate study questions.'
      );
      setNetworkFallbackReady(true);
      return;
    }

    setLoading(true);
    setError('');
    setNetworkFallbackReady(false);
    const onlineConvId = convIdOverride && !convIdOverride.startsWith('conv_off_') ? convIdOverride : undefined;

    try {
      const resp = await resilientFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversationId: onlineConvId,
          question: textToAsk,
          mode: modeToUse,
          selectedBookId: ctx?.bookId,
          selectedChapter: ctx?.chapter,
          selectedVerses: ctx?.verses,
          selectedPassageText: ctx?.passageText,
          translation,
        }),
      });
      const data = await safeParseResponseJson(resp);
      if (!resp.ok) {
        throw new Error(data.error || 'BIBLETRON AI could not respond.');
      }
      onConversationsUpdate(data.conversation);
      setActiveConvId(data.conversation.id);
      setQuestion('');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach BIBLETRON AI.';
      setError(msg);
      setNetworkFallbackReady(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!pendingRequest) return;
    const ctx = {
      bookId: pendingRequest.bookId,
      chapter: pendingRequest.chapter,
      verses: pendingRequest.verses,
      passageText: pendingRequest.passageText,
    };
    setSelectedMode(pendingRequest.mode);
    setAttachedContext(ctx);
    onClearPending();
    sendPrompt(pendingRequest.question, pendingRequest.mode, ctx, undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingRequest]);

  const handleDownloadChapter = async () => {
    const book = BOOK_MAP[dlBookId];
    if (!book) return;
    const ch = Math.max(1, Math.min(book.chapterCount, dlChapter));
    setDownloadingChapter(true);
    setDlStatus('');
    try {
      const r = await resilientFetch(`/api/bible/${book.bookId}/${ch}?translation=${translation}`);
      const d = await safeParseResponseJson(r);
      if (!r.ok || !Array.isArray(d.verses)) {
        throw new Error(d.error || 'Could not download chapter.');
      }
      saveDownloadedChapter(book.bookId, book.name, ch, translation, d.verses, 'downloaded');
      const updated = listDownloadedChapters(translation);
      setDownloadedChapters(updated);
      setSelectedOfflineChapterKey(`${book.bookId}:${ch}`);
      setDlStatus(`Downloaded ${book.name} ${ch} (${d.verses.length} verses) for offline Local AI.`);
    } catch (err: unknown) {
      setDlStatus(err instanceof Error ? err.message : 'Download requires an internet connection.');
    } finally {
      setDownloadingChapter(false);
    }
  };

  const handleCopyMessage = async (msg: AIMessage) => {
    const text = msg.deepStudy
      ? [
          `Deep Study Analysis`,
          msg.deepStudy.passageOverview,
          msg.deepStudy.historicalContext,
          msg.deepStudy.literaryStructure,
          ...msg.deepStudy.interpretivePerspectives,
          ...msg.deepStudy.practicalApplications,
        ]
          .filter(Boolean)
          .join('\n\n')
      : msg.sections
        ? [
            msg.sections.title,
            msg.sections.simpleExplanation,
            msg.sections.context,
            msg.sections.deeperUnderstanding,
            msg.sections.realLifeApplication,
          ]
            .filter(Boolean)
            .join('\n\n')
        : msg.content;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      // ignore
    }
  };

  const selectedOfflineChapter =
    downloadedChapters.find((c) => c.key === selectedOfflineChapterKey) || downloadedChapters[0];
  const dlBookObj = BOOK_MAP[dlBookId] || BIBLE_BOOKS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Conversation History Sidebar */}
      <aside className="lg:col-span-3 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-4">
        <button
          type="button"
          onClick={() => {
            setActiveConvId(undefined);
            setAttachedContext(null);
            setError('');
            setNetworkFallbackReady(false);
          }}
          className="w-full py-2.5 px-4 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <MessageSquarePlus className="w-4 h-4" />
          <span>New Study Conversation</span>
        </button>

        {/* Connection & Engine Status */}
        <div className="p-3 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#F6F1E6]/50 dark:bg-[#09271E]/60 space-y-1.5 text-xs">
          <div className="flex items-center justify-between font-semibold text-[#103B2D] dark:text-[#D5AD59]">
            <span className="inline-flex items-center gap-1.5">
              {isBrowserOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{isBrowserOnline ? 'Connected' : 'No Network'}</span>
            </span>
            <span className="font-mono-num text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
              {downloadedChapters.length} Offline Ch.
            </span>
          </div>
          <p className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE] leading-relaxed">
            {engineMode === 'online'
              ? 'Active: Online Mode (Full AI · Cloud model & approved study resources).'
              : 'Active: Offline Mode (Local AI · Works without Wi-Fi or mobile data).'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#4C5B53] dark:text-[#B8C8BE]">
            Recent Conversations
          </div>
          {allConversations.length === 0 ? (
            <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE] py-3">
              No saved sessions yet. Ask a question or click any verse in the Bible Reader.
            </p>
          ) : (
            <div className="space-y-1 max-h-96 overflow-y-auto">
              {allConversations.map((c) => {
                const isLocal = c.id.startsWith('conv_off_');
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(c.id);
                      if (isLocal) setEngineMode('offline');
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                      activeConvId === c.id
                        ? 'bg-[#DCE8DF] text-[#103B2D] dark:bg-[#09271E] dark:text-[#D5AD59] font-semibold'
                        : 'hover:bg-[#103B2D]/5 dark:hover:bg-[#F6F1E6]/5'
                    }`}
                  >
                    <div className="truncate">{c.title}</div>
                    <div className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE] mt-0.5">
                      {isLocal ? 'Offline Local AI' : 'Online Full AI'}
                      {c.contextRef ? ` · ${c.contextRef}` : ''}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 text-[11px] text-[#4C5B53] dark:text-[#B8C8BE] leading-relaxed">
          Safeguard notice: BIBLETRON AI distinguishes Scripture text from theological interpretation and cites verifiable passages.
        </div>
      </aside>

      {/* Main AI Workspace */}
      <section className="lg:col-span-9 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 sm:p-8 flex flex-col justify-between min-h-[640px]">
        <div className="space-y-6">
          {/* Online Mode (Full AI) vs Offline Mode (Local AI) Toggle + 6 Study Modes */}
          <div className="space-y-4 pb-4 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  BIBLETRON AI Study Workspace
                </h1>
                <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                  {engineMode === 'online'
                    ? 'Online Mode · Full AI'
                    : 'Offline Mode · Local AI'}
                  <span aria-hidden="true"> · </span>
                  {AI_MODES.find((m) => m.id === selectedMode)?.desc}
                </p>
              </div>

              {/* Dual Engine Mode Selector */}
              <div
                role="group"
                aria-label="AI Engine Mode"
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#DCE8DF]/75 dark:bg-[#09271E]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setEngineMode('online');
                    setError('');
                    setNetworkFallbackReady(false);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    engineMode === 'online'
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'text-[#4C5B53] dark:text-[#DCE8DF]'
                  }`}
                >
                  <Cloud className="w-3.5 h-3.5" />
                  <span>Online Mode · Full AI</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEngineMode('offline');
                    setError('');
                    setNetworkFallbackReady(false);
                  }}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    engineMode === 'offline'
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'text-[#4C5B53] dark:text-[#DCE8DF]'
                  }`}
                >
                  <HardDrive className="w-3.5 h-3.5" />
                  <span>Offline Mode · Local AI</span>
                </button>
              </div>
            </div>

            {/* Mode Capabilities Comparison Strip */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div
                onClick={() => setEngineMode('online')}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  engineMode === 'online'
                    ? 'border-[#D5AD59] bg-[#DCE8DF]/50 dark:bg-[#09271E]'
                    : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-[#103B2D] dark:text-[#D5AD59]">
                  <span>ONLINE MODE · Full AI</span>
                  <span className="text-[11px] font-medium">
                    {engineMode === 'online' ? 'Selected' : 'Switch'}
                  </span>
                </div>
                <ul className="space-y-0.5 text-[#4C5B53] dark:text-[#DCE8DF] list-disc pl-4">
                  <li>Uses a powerful cloud AI model.</li>
                  <li>Handles complicated Bible questions.</li>
                  <li>Can access the latest approved study resources.</li>
                  <li>Supports more advanced explanations and research.</li>
                </ul>
              </div>

              <div
                onClick={() => setEngineMode('offline')}
                className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                  engineMode === 'offline'
                    ? 'border-[#D5AD59] bg-[#DCE8DF]/50 dark:bg-[#09271E]'
                    : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="flex items-center justify-between font-bold text-[#103B2D] dark:text-[#D5AD59]">
                  <span>OFFLINE MODE · Local AI</span>
                  <span className="text-[11px] font-medium">
                    {engineMode === 'offline' ? 'Selected' : 'Switch'}
                  </span>
                </div>
                <ul className="space-y-0.5 text-[#4C5B53] dark:text-[#DCE8DF] list-disc pl-4">
                  <li>Fast full-corpus scanner across all 66 Bible books & stored verses.</li>
                  <li>Supports Explain, Interpret, Compare, Research, Apply & Deep Study offline.</li>
                  <li>Explains selected verses, summarizes chapters & generates study questions.</li>
                  <li>Works 100% without Wi-Fi or mobile data.</li>
                </ul>
              </div>
            </div>

            {/* 6 Study Action Modes */}
            <div className="flex flex-wrap gap-1.5 p-1 rounded-lg bg-[#DCE8DF]/60 dark:bg-[#09271E] w-fit">
              {AI_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMode(m.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    selectedMode === m.id
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'text-[#4C5B53] dark:text-[#DCE8DF]'
                  }`}
                >
                  {m.id === 'Study' ? 'Deep Study' : m.id}
                </button>
              ))}
            </div>
          </div>

          {/* Offline Mode On-Device Toolbox: Downloaded Chapters & Quick Actions */}
          {engineMode === 'offline' && (
            <div className="p-4 rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#F6F1E6]/60 dark:bg-[#09271E]/75 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-bold text-[#103B2D] dark:text-[#D5AD59]">
                  On-Device Local AI Workspace · <span className="font-mono-num">{downloadedChapters.length}</span> Downloaded Chapters Ready
                </div>
                <span className="text-[#4C5B53] dark:text-[#B8C8BE]">
                  Zero network calls in Offline Mode
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Downloaded chapter"
                  value={selectedOfflineChapter?.key || ''}
                  onChange={(e) => {
                    setSelectedOfflineChapterKey(e.target.value);
                    setOfflineVerseNum(1);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs font-medium"
                >
                  {downloadedChapters.map((ch) => (
                    <option key={ch.key} value={ch.key}>
                      {ch.bookName} {ch.chapter} ({ch.verses.length}v · {ch.source === 'device-pack' ? 'Device Pack' : 'Downloaded'})
                    </option>
                  ))}
                </select>

                {selectedOfflineChapter && (
                  <>
                    <select
                      aria-label="Select verse for offline explanation"
                      value={offlineVerseNum}
                      onChange={(e) => setOfflineVerseNum(Number(e.target.value))}
                      className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs font-mono-num"
                    >
                      {selectedOfflineChapter.verses.map((v) => (
                        <option key={v.verse} value={v.verse}>
                          v.{v.verse}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        const targetV =
                          selectedOfflineChapter.verses.find((v) => v.verse === offlineVerseNum) ||
                          selectedOfflineChapter.verses[0];
                        if (!targetV) return;
                        const ctx = {
                          bookId: selectedOfflineChapter.bookId,
                          chapter: selectedOfflineChapter.chapter,
                          verses: [targetV.verse],
                          passageText: targetV.text,
                        };
                        setAttachedContext(ctx);
                        const actionVerb = selectedMode === 'Study' ? 'Deep Study' : selectedMode;
                        executeOfflinePrompt(
                          `${actionVerb} ${selectedOfflineChapter.bookName} ${selectedOfflineChapter.chapter}:${targetV.verse}`,
                          selectedMode,
                          ctx,
                          activeConversation?.id
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {selectedMode === 'Study' ? 'Deep Study Verse' : `${selectedMode} Selected Verse`}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const actionVerb = selectedMode === 'Study' ? 'Deep Study' : selectedMode;
                        executeOfflinePrompt(
                          `${actionVerb} ${selectedOfflineChapter.bookName} chapter ${selectedOfflineChapter.chapter}`,
                          selectedMode,
                          null,
                          activeConversation?.id
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:border-[#D5AD59]"
                    >
                      {selectedMode === 'Study' ? 'Deep Study Chapter' : `${selectedMode} Chapter`}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        executeOfflinePrompt(
                          `Generate study questions for ${selectedOfflineChapter.bookName} ${selectedOfflineChapter.chapter}`,
                          'Apply',
                          null,
                          activeConversation?.id
                        );
                      }}
                      className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 font-semibold cursor-pointer whitespace-nowrap shrink-0 hover:border-[#D5AD59]"
                    >
                      Study Questions
                    </button>
                  </>
                )}
              </div>

              {/* Download additional chapters ahead of offline travel */}
              <div className="pt-2 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 flex flex-wrap items-center gap-2">
                <span className="text-[#4C5B53] dark:text-[#B8C8BE] font-medium">
                  Save another chapter to device:
                </span>
                <select
                  aria-label="Book to download offline"
                  value={dlBookId}
                  onChange={(e) => {
                    setDlBookId(e.target.value);
                    setDlChapter(1);
                  }}
                  className="px-2.5 py-1 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs"
                >
                  {BIBLE_BOOKS.map((b) => (
                    <option key={b.bookId} value={b.bookId}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Chapter to download offline"
                  value={dlChapter}
                  onChange={(e) => setDlChapter(Number(e.target.value))}
                  className="px-2.5 py-1 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs font-mono-num"
                >
                  {Array.from({ length: dlBookObj.chapterCount }, (_, idx) => idx + 1).map((c) => (
                    <option key={c} value={c}>
                      Ch. {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!isBrowserOnline || downloadingChapter}
                  onClick={handleDownloadChapter}
                  className="px-3 py-1 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5 text-[#D5AD59]" />
                  <span>{downloadingChapter ? 'Downloading…' : 'Download Chapter'}</span>
                </button>
                {dlStatus && (
                  <span className="text-[11px] text-[#103B2D] dark:text-[#D5AD59]">{dlStatus}</span>
                )}
              </div>
            </div>
          )}

          {/* Empty / AI Home State */}
          {!activeConversation && !loading && (
            <div className="py-4 space-y-5">
              <div>
                <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {engineMode === 'online'
                    ? 'Explore Scripture with Online Full AI'
                    : 'Study Offline with On-Device Local AI'}
                </h2>
                <p className="mt-1 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                  {engineMode === 'online'
                    ? 'Ask complex biblical questions using BIBLETRON’s cloud AI and approved Academy, Timeline, and Bible World study resources.'
                    : 'Works without Wi-Fi or mobile data: select a starter prompt below or use the downloaded chapters bar above.'}
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(engineMode === 'online' ? ONLINE_STARTER_PROMPTS : OFFLINE_STARTER_PROMPTS).map(
                  (sp) => (
                    <button
                      key={sp.label}
                      type="button"
                      onClick={() => {
                        setSelectedMode(sp.mode);
                        sendPrompt(sp.prompt, sp.mode, null, undefined);
                      }}
                      className="text-left p-4 rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 hover:border-[#D5AD59] cursor-pointer space-y-1"
                    >
                      <div className="text-[11px] font-semibold text-[#D5AD59]">
                        {engineMode === 'online' ? 'Online Full AI' : 'Offline Local AI'} ·{' '}
                        {sp.mode === 'Study' ? 'Deep Study Mode' : `${sp.mode} Mode`}
                      </div>
                      <div className="text-sm font-medium text-[#103B2D] dark:text-[#F6F1E6]">
                        {sp.label}
                      </div>
                    </button>
                  )
                )}
              </div>
            </div>
          )}

          {/* Conversation Messages */}
          {activeConversation && (
            <div className="space-y-6">
              {activeConversation.messages.map((msg) => (
                <div key={msg.id} className="space-y-3">
                  {msg.role === 'user' ? (
                    <div className="flex justify-end">
                      <div className="max-w-2xl rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#09271E] px-4 py-3 text-sm space-y-1.5">
                        {msg.selectedPassage && (
                          <p className="text-xs italic text-[#D5AD59] border-b border-[#F6F1E6]/15 pb-1.5">
                            Passage: “{msg.selectedPassage}”
                          </p>
                        )}
                        <p>{msg.content}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#F6F1E6]/55 dark:bg-[#09271E]/60 p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#4C5B53] dark:text-[#B8C8BE]">
                        <span>
                          {msg.engineLabel ||
                            (msg.engineMode === 'offline' || isOfflineConversation
                              ? 'Offline Mode · Local AI (On-Device)'
                              : 'Online Mode · Full AI (Cloud)')}
                        </span>
                        <span className="font-mono-num">
                          {msg.mode === 'Study' ? 'Deep Study' : msg.mode || 'Explain'}
                        </span>
                      </div>

                      {/* Standard Structured Response */}
                      {msg.sections && (
                        <div className="space-y-4 text-sm leading-relaxed">
                          <h3 className="text-lg font-bold text-[#103B2D] dark:text-[#D5AD59]">
                            {msg.sections.title}
                          </h3>
                          {msg.sections.simpleExplanation && (
                            <div>
                              <h4 className="font-semibold text-[#103B2D] dark:text-[#F6F1E6]">
                                1. Simple Explanation
                              </h4>
                              <p className="mt-1 text-[#171C19] dark:text-[#DCE8DF] whitespace-pre-line">
                                {msg.sections.simpleExplanation}
                              </p>
                            </div>
                          )}
                          {msg.sections.context && (
                            <div>
                              <h4 className="font-semibold text-[#103B2D] dark:text-[#F6F1E6]">
                                2. Biblical & Historical Context
                              </h4>
                              <p className="mt-1 text-[#171C19] dark:text-[#DCE8DF] whitespace-pre-line">
                                {msg.sections.context}
                              </p>
                            </div>
                          )}
                          {msg.sections.deeperUnderstanding && (
                            <div>
                              <h4 className="font-semibold text-[#103B2D] dark:text-[#F6F1E6]">
                                3. Deeper Understanding & Study Questions
                              </h4>
                              <p className="mt-1 text-[#171C19] dark:text-[#DCE8DF] whitespace-pre-line">
                                {msg.sections.deeperUnderstanding}
                              </p>
                            </div>
                          )}
                          {msg.sections.realLifeApplication && (
                            <div>
                              <h4 className="font-semibold text-[#103B2D] dark:text-[#F6F1E6]">
                                4. Real-Life Application
                              </h4>
                              <p className="mt-1 text-[#171C19] dark:text-[#DCE8DF] whitespace-pre-line">
                                {msg.sections.realLifeApplication}
                              </p>
                            </div>
                          )}
                          {msg.sections.perspectivesNote && (
                            <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE] pt-2 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15">
                              Note: {msg.sections.perspectivesNote}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Deep Study Mode Rich Response */}
                      {msg.deepStudy && (
                        <div className="space-y-4 text-sm leading-relaxed">
                          <div className="text-xs font-semibold text-[#D5AD59]">
                            Deep Study Analysis
                          </div>
                          <div>
                            <h4 className="font-semibold">Passage Overview</h4>
                            <p className="mt-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                              {msg.deepStudy.passageOverview}
                            </p>
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <h4 className="font-semibold">Historical Context</h4>
                              <p className="mt-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                                {msg.deepStudy.historicalContext}
                              </p>
                            </div>
                            <div>
                              <h4 className="font-semibold">Literary Structure</h4>
                              <p className="mt-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                                {msg.deepStudy.literaryStructure}
                              </p>
                            </div>
                          </div>
                          {msg.deepStudy.importantWords.length > 0 && (
                            <div>
                              <h4 className="font-semibold mb-2">Key Original Terms</h4>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {msg.deepStudy.importantWords.map((w, i) => (
                                  <div
                                    key={i}
                                    className="p-3 rounded-lg border border-[#103B2D]/12 dark:border-[#D5AD59]/20"
                                  >
                                    <div className="font-semibold text-xs">
                                      {w.word} · <span className="italic">{w.original}</span>
                                    </div>
                                    <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] mt-0.5">
                                      {w.meaning}
                                    </p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          <div>
                            <h4 className="font-semibold">Interpretive Perspectives</h4>
                            <ul className="mt-1 list-disc pl-5 space-y-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                              {msg.deepStudy.interpretivePerspectives.map((p, i) => (
                                <li key={i}>{p}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <h4 className="font-semibold">Practical Applications</h4>
                            <ul className="mt-1 list-disc pl-5 space-y-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                              {msg.deepStudy.practicalApplications.map((a, i) => (
                                <li key={i}>{a}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      )}

                      {/* Supporting Clickable Scripture Sources */}
                      {msg.references.length > 0 && (
                        <div className="pt-3 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2">
                          <div className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                            Supporting Scriptures (Tap to open in Reader)
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {msg.references.map((ref, idx) => (
                              <button
                                key={`${ref.label}-${idx}`}
                                type="button"
                                onClick={() => onOpenReference(ref)}
                                className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#103B2D] hover:text-[#F6F1E6] dark:hover:bg-[#D5AD59] dark:hover:text-[#09271E] transition-colors cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                <span>{ref.label}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Action Bar */}
                      <div className="flex flex-wrap items-center gap-3 pt-2 text-xs">
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg)}
                          className="inline-flex items-center gap-1 font-medium underline cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5" />
                          <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveExplanationToJournal(
                              msg.sections?.title || 'BIBLETRON Study Note',
                              msg.sections?.simpleExplanation ||
                                msg.deepStudy?.passageOverview ||
                                msg.content,
                              msg.references[0]
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium underline cursor-pointer"
                        >
                          <NotebookPen className="w-3.5 h-3.5" />
                          <span>Save to Journal</span>
                        </button>
                        {msg.references[0] && (
                          <button
                            type="button"
                            onClick={() => onWatchVideos(msg.references[0].bookId)}
                            className="inline-flex items-center gap-1 font-medium underline cursor-pointer"
                          >
                            <Video className="w-3.5 h-3.5" />
                            <span>Related Videos</span>
                          </button>
                        )}
                      </div>

                      {/* Suggested Follow-Ups */}
                      {msg.followUpQuestions.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-2">
                          {msg.followUpQuestions.map((fq, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                const lowerFq = fq.toLowerCase();
                                const inferredMode: AIMode = lowerFq.startsWith('deep study')
                                  ? 'Study'
                                  : lowerFq.startsWith('compare')
                                    ? 'Compare'
                                    : lowerFq.startsWith('interpret')
                                      ? 'Interpret'
                                      : lowerFq.startsWith('research')
                                        ? 'Research'
                                        : lowerFq.startsWith('apply') || lowerFq.startsWith('generate study questions')
                                          ? 'Apply'
                                          : lowerFq.startsWith('explain')
                                            ? 'Explain'
                                            : selectedMode;
                                setSelectedMode(inferredMode);
                                sendPrompt(fq, inferredMode, attachedContext, activeConversation.id);
                              }}
                              className="text-left px-3 py-1.5 rounded-lg bg-[#DCE8DF]/65 dark:bg-[#103B2D] text-xs font-medium hover:ring-1 hover:ring-[#D5AD59] cursor-pointer"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {loading && (
            <div className="p-5 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 text-sm text-[#4C5B53] dark:text-[#DCE8DF] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#D5AD59]" />
              <span>Consulting Online Full AI & approved BIBLETRON study resources…</span>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl border border-red-400/40 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-200 space-y-2">
              <p>{error}</p>
              {networkFallbackReady && (
                <button
                  type="button"
                  onClick={() => {
                    setEngineMode('offline');
                    if (question.trim()) {
                      executeOfflinePrompt(
                        question,
                        selectedMode,
                        attachedContext,
                        activeConversation?.id
                      );
                    } else {
                      setError('');
                      setNetworkFallbackReady(false);
                    }
                  }}
                  className="px-3.5 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  Switch to Offline Mode (Local AI)
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom Prompt Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(question, selectedMode, attachedContext, activeConversation?.id);
          }}
          className="mt-6 pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-3"
        >
          {attachedContext && attachedContext.passageText && (
            <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#DCE8DF]/70 dark:bg-[#09271E] text-xs">
              <span className="truncate">
                Attached Passage: “{attachedContext.passageText}”
              </span>
              <button
                type="button"
                onClick={() => setAttachedContext(null)}
                className="ml-2 underline shrink-0 cursor-pointer"
              >
                Clear
              </button>
            </div>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={
                engineMode === 'online'
                  ? `Ask Online Full AI (${selectedMode} mode · Cloud + Study Resources)…`
                  : `Ask Offline Local AI (${selectedMode} mode · Works without Wi-Fi/data)…`
              }
              className="flex-1 px-4 py-3 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
            />
            <button
              type="submit"
              disabled={loading || !question.trim()}
              className="px-5 py-3 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{engineMode === 'online' ? 'Ask Online' : 'Ask Offline'}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
