import React, { useState } from 'react';
import { Award, BookOpen, CheckCircle2, Gamepad2, RotateCcw } from 'lucide-react';
import { BIBLE_BOOKS } from '../data/bibleBooks.ts';
import { safeParseResponseJson } from '../utils/safeJson.ts';
import {
  BibleGameDetail,
  GameProgress,
  GameTemplate,
  ScriptureReference,
} from '../types/bibletron.ts';
import { getOfflineGameDetail } from '../utils/gamesManager.ts';
import { InstallAppButton } from './InstallAppButton.tsx';

interface BibleGamesModuleProps {
  gameProgress: Record<string, GameProgress>;
  completedChapters: string[];
  onGameCompleted: (gameId: string, progress: GameProgress, gamesCompleted: number) => void;
  onOpenReference: (ref: ScriptureReference) => void;
}

const TEMPLATES: ('All' | GameTemplate)[] = [
  'All',
  'Adventure',
  'Exploration',
  'Decision Making',
  'Timeline',
  'Puzzle',
  'Strategy',
  'Matching',
  'Word Game',
  'Trivia',
];

export const BibleGamesModule: React.FC<BibleGamesModuleProps> = ({
  gameProgress,
  completedChapters,
  onGameCompleted,
  onOpenReference,
}) => {
  const [phase, setPhase] = useState<'library' | 'detail' | 'play' | 'results'>('library');
  const [templateFilter, setTemplateFilter] = useState<'All' | GameTemplate>('All');
  const [search, setSearch] = useState('');
  const [activeDetail, setActiveDetail] = useState<BibleGameDetail | null>(null);
  const [stageIdx, setStageIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [stageFeedback, setStageFeedback] = useState<string>('');
  const [resultData, setResultData] = useState<{
    score: number;
    correct: number;
    total: number;
    xpEarned: number;
  } | null>(null);
  const [loadingGame, setLoadingGame] = useState(false);

  const openBookGame = async (bookId: string) => {
    setLoadingGame(true);
    try {
      const r = await fetch(`/api/games/${bookId}`);
      if (r.ok) {
        const data = await safeParseResponseJson(r);
        if (data?.game) {
          setActiveDetail(data.game);
          setStageIdx(0);
          setAnswers({});
          setStageFeedback('');
          setPhase('detail');
          return;
        }
      }
    } catch {
      // Offline fallback below
    } finally {
      setLoadingGame(false);
    }

    // Local / installed game fallback
    const localGame = getOfflineGameDetail(bookId);
    setActiveDetail(localGame);
    setStageIdx(0);
    setAnswers({});
    setStageFeedback('');
    setPhase('detail');
  };

  const handleSelectOption = (challengeId: string, option: string) => {
    setAnswers((prev) => ({ ...prev, [challengeId]: option }));
    if (activeDetail) {
      const ch = activeDetail.challenges[stageIdx];
      setStageFeedback(
        option === ch.correctAnswer
          ? `Well reasoned! ${ch.explanation}`
          : `Not quite — ${ch.explanation}`
      );
    }
  };

  const handleFinishGame = async () => {
    if (!activeDetail) return;
    try {
      const r = await fetch(`/api/games/${activeDetail.bookId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      if (r.ok) {
        const data = await safeParseResponseJson(r);
        setResultData({
          score: data.score,
          correct: data.correct,
          total: data.total,
          xpEarned: data.xpEarned,
        });
        onGameCompleted(
          activeDetail.gameId,
          data.progress,
          data.statistics?.gamesCompleted ?? 0
        );
        setPhase('results');
        return;
      }
    } catch {
      // Local scoring fallback when offline
    }

    let correct = 0;
    activeDetail.challenges.forEach((ch) => {
      if (answers[ch.id] === ch.correctAnswer) correct += 1;
    });
    const total = activeDetail.challenges.length;
    const score = Math.round((correct / (total || 1)) * 100);
    const xp = correct * 35;
    const prevProg = gameProgress[activeDetail.gameId];
    const progress: GameProgress = {
      gameId: activeDetail.gameId,
      bookId: activeDetail.bookId,
      unlocked: true,
      completed: true,
      highestScore: Math.max(prevProg?.highestScore || 0, score),
      xpEarned: (prevProg?.xpEarned || 0) + xp,
      masteryLevel: Math.min(5, (prevProg?.masteryLevel || 0) + 1),
      updatedAt: new Date().toISOString(),
    };
    setResultData({ score, correct, total, xpEarned: xp });
    const completedGames = Object.values(gameProgress).filter((g) => g.completed).length + 1;
    onGameCompleted(activeDetail.gameId, progress, completedGames);
    setPhase('results');
  };

  const filteredBooks = BIBLE_BOOKS.filter((b) => {
    if (templateFilter !== 'All' && b.gameTemplate !== templateFilter) return false;
    if (
      search.trim() &&
      !b.name.toLowerCase().includes(search.toLowerCase()) &&
      !b.gameTitle.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const completedCount = Object.values(gameProgress).filter((g) => g.completed).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      {phase === 'library' && (
        <>
          {/* Hero Showcase Banner */}
          <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#103B2D] text-[#F6F1E6] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-4">
              <div>
                <div className="text-xs font-semibold text-[#D5AD59]">
                  66 Book-Specific Games · {completedCount} / 66 Mastered
                </div>
                <h1 className="mt-2 text-2xl sm:text-3xl font-bold text-balance">
                  Learn Every Book of the Bible Through Interactive Play
                </h1>
                <p className="mt-2 text-sm text-[#DCE8DF] max-w-xl leading-relaxed">
                  Powered by our configurable game engine across 9 distinct templates—from Creation & Origins (Genesis) to The Great Escape (Exodus) and Wisdom Master (Proverbs).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openBookGame('GEN')}
                  className="px-4 py-2 rounded-lg bg-[#D5AD59] text-[#09271E] text-xs font-bold cursor-pointer"
                >
                  Play Genesis: Creation & Origins
                </button>
                <button
                  type="button"
                  onClick={() => openBookGame('EXO')}
                  className="px-4 py-2 rounded-lg border border-[#F6F1E6]/30 text-xs font-semibold cursor-pointer"
                >
                  Play Exodus: The Great Escape
                </button>
                <button
                  type="button"
                  onClick={() => openBookGame('PRO')}
                  className="px-4 py-2 rounded-lg border border-[#F6F1E6]/30 text-xs font-semibold cursor-pointer"
                >
                  Play Proverbs: Wisdom Master
                </button>
                <InstallAppButton className="px-4 py-2 rounded-lg bg-[#D5AD59]/20 border border-[#D5AD59] text-[#D5AD59] text-xs font-bold inline-flex items-center gap-1.5 hover:bg-[#D5AD59]/30 transition-colors cursor-pointer" />
              </div>
            </div>
            <div className="lg:col-span-5 min-h-[200px]">
              <img
                src="/src/assets/images/games_ancient_scrolls_1796567476232.jpg"
                alt="Ancient study scrolls and brass lamp"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {TEMPLATES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTemplateFilter(t)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    templateFilter === t
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'bg-[#DCE8DF]/60 dark:bg-[#103B2D] text-[#4C5B53] dark:text-[#DCE8DF]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search 66 book games…"
              className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-sm"
            />
          </div>

          {/* 66-Book Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBooks.map((book) => {
              const gp = gameProgress[book.gameId];
              const readDone = completedChapters.some((k) => k.startsWith(`${book.bookId}:`));
              return (
                <div
                  key={book.bookId}
                  className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 flex flex-col justify-between space-y-4"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                      <span>
                        {String(book.bookNumber).padStart(2, '0')} · {book.name}
                      </span>
                      <span className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                        {book.gameTemplate}
                      </span>
                    </div>
                    <h3 className="mt-2 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                      {book.gameTitle}
                    </h3>
                    <p className="mt-1 text-xs text-[#4C5B53] dark:text-[#DCE8DF] line-clamp-2">
                      {book.description}
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 space-y-2.5">
                    {/* Distinct Progress: Reading vs Game Mastery */}
                    <div className="flex items-center justify-between text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                      <span>Reading: {readDone ? 'Started' : 'Unread'}</span>
                      <span className="font-mono-num">
                        Mastery: {gp?.masteryLevel || 0}/3 · Best {gp?.highestScore || 0}%
                      </span>
                    </div>
                    <button
                      type="button"
                      disabled={loadingGame}
                      onClick={() => openBookGame(book.bookId)}
                      className="w-full py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Gamepad2 className="w-3.5 h-3.5" />
                      <span>{gp?.completed ? 'Replay Book Game' : 'Open Game'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {phase === 'detail' && activeDetail && (
        <div className="max-w-3xl mx-auto rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
          <button
            type="button"
            onClick={() => setPhase('library')}
            className="text-xs font-semibold underline cursor-pointer"
          >
            ← Back to all 66 games
          </button>

          <div>
            <div className="text-xs font-semibold text-[#D5AD59]">
              {activeDetail.bookName} · {activeDetail.template} Template · {activeDetail.difficulty}
            </div>
            <h1 className="mt-1 text-3xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              {activeDetail.title}
            </h1>
            <p className="mt-2 text-sm text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
              {activeDetail.objective}
            </p>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-semibold">How to Play</h3>
            <p className="text-[#4C5B53] dark:text-[#DCE8DF]">{activeDetail.instructions}</p>
          </div>

          <div className="space-y-2 text-sm">
            <h3 className="font-semibold">Learning Objectives</h3>
            <ul className="list-disc pl-5 space-y-1 text-[#4C5B53] dark:text-[#DCE8DF]">
              {activeDetail.learningObjectives.map((obj, idx) => (
                <li key={idx}>{obj}</li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => setPhase('play')}
            className="px-6 py-3 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold cursor-pointer"
          >
            Start Interactive Challenge ({activeDetail.challenges.length} Stages)
          </button>
        </div>
      )}

      {phase === 'play' && activeDetail && (
        <div className="max-w-3xl mx-auto rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
          {(() => {
            const ch = activeDetail.challenges[stageIdx];
            const selected = answers[ch.id];
            return (
              <>
                <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                  <span className="font-semibold text-[#D5AD59]">{ch.stageTitle}</span>
                  <span className="font-mono-num">
                    Stage {stageIdx + 1} / {activeDetail.challenges.length}
                  </span>
                </div>

                <p className="text-sm italic text-[#4C5B53] dark:text-[#DCE8DF] border-b border-[#103B2D]/10 dark:border-[#D5AD59]/15 pb-4">
                  {ch.narrative}
                </p>

                <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {ch.prompt}
                </h2>

                <div className="space-y-2.5">
                  {ch.options.map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelectOption(ch.id, opt)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                        selected === opt
                          ? 'bg-[#103B2D] text-[#F6F1E6] border-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25 hover:border-[#D5AD59]'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                {stageFeedback && (
                  <div className="p-4 rounded-xl bg-[#DCE8DF]/65 dark:bg-[#09271E] text-xs space-y-2">
                    <p>{stageFeedback}</p>
                    <button
                      type="button"
                      onClick={() => onOpenReference(ch.scriptureRef)}
                      className="inline-flex items-center gap-1 font-semibold underline cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read {ch.scriptureRef.label}</span>
                    </button>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3">
                  <button
                    type="button"
                    onClick={() => setPhase('detail')}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Exit Game
                  </button>
                  {stageIdx < activeDetail.challenges.length - 1 ? (
                    <button
                      type="button"
                      disabled={!selected}
                      onClick={() => {
                        setStageIdx((s) => s + 1);
                        setStageFeedback('');
                      }}
                      className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                    >
                      Next Stage
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!selected}
                      onClick={handleFinishGame}
                      className="px-5 py-2.5 rounded-lg bg-[#D5AD59] text-[#09271E] text-xs font-bold disabled:opacity-40 cursor-pointer"
                    >
                      Complete & Verify Score
                    </button>
                  )}
                </div>
              </>
            );
          })()}
        </div>
      )}

      {phase === 'results' && activeDetail && resultData && (
        <div className="max-w-2xl mx-auto rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 text-center space-y-5">
          <Award className="w-10 h-10 mx-auto text-[#D5AD59]" />
          <div className="text-xs font-semibold text-[#D5AD59]">
            {activeDetail.bookName} Achievement Verified
          </div>
          <h2 className="text-3xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
            {resultData.score}% · +{resultData.xpEarned} XP
          </h2>
          <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
            You mastered {resultData.correct} of {resultData.total} interactive challenges in {activeDetail.title}.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setStageIdx(0);
                setAnswers({});
                setStageFeedback('');
                setPhase('play');
              }}
              className="px-4 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Replay</span>
            </button>
            <button
              type="button"
              onClick={() => setPhase('library')}
              className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>All 66 Games</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
