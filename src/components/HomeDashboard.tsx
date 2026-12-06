import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  Sparkles,
  Trophy,
  Wind,
} from 'lucide-react';
import { AppModule, AppStatePayload } from '../types/bibletron.ts';
import { BOOK_MAP } from '../data/bibleBooks.ts';
import { ACADEMY_COURSES } from '../data/ecosystemData.ts';
import { InstallAppButton } from './InstallAppButton.tsx';

interface HomeDashboardProps {
  state: AppStatePayload;
  onNavigate: (mod: AppModule) => void;
  onOpenPassage: (bookId: string, chapter: number, verse?: number) => void;
  onAskAIWithPassage: (refLabel: string, passageText: string, bookId: string, chapter: number, verses: number[]) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  state,
  onNavigate,
  onOpenPassage,
  onAskAIWithPassage,
}) => {
  const { user, completedChapters, quizHistory, gameProgress } = state;
  const lastBook = BOOK_MAP[user.lastRead.bookId] || BOOK_MAP.JHN;
  const completedGamesCount = Object.values(gameProgress).filter((g) => g.completed).length;
  const todayQuizDone = quizHistory.some((q) => q.date === new Date().toISOString().slice(0, 10));
  const recommendedCourse = ACADEMY_COURSES[0];

  const dailyVerse = {
    bookId: 'ISA',
    chapter: 40,
    verse: 31,
    reference: 'Isaiah 40:31',
    text: 'But they that wait upon the LORD shall renew their strength; they shall mount up with wings as eagles; they shall run, and not be weary; and they shall walk, and not faint.',
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10 pb-24 md:pb-12">
      {/* Dominant Focal Anchor: Asymmetric 2-Column Editorial Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="text-xs font-medium text-[#4C5B53] dark:text-[#D5AD59]">
              Welcome back, {user.displayName} · {user.preferences.translation} · {user.preferences.readingLevel} track
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#103B2D] dark:text-[#F6F1E6] text-balance">
              Continue in {lastBook.name}, Chapter {user.lastRead.chapter}
            </h1>
            <p className="text-sm sm:text-base text-[#4C5B53] dark:text-[#DCE8DF] max-w-xl leading-relaxed">
              {lastBook.description}
            </p>
          </div>

          {/* Daily Scripture Box inside clean hairline frame */}
          <div className="mt-6 pt-6 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-3">
            <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
              <span className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                Daily Scripture · {dailyVerse.reference}
              </span>
              <button
                type="button"
                onClick={() =>
                  onAskAIWithPassage(
                    dailyVerse.reference,
                    dailyVerse.text,
                    dailyVerse.bookId,
                    dailyVerse.chapter,
                    [dailyVerse.verse]
                  )
                }
                className="font-medium underline hover:text-[#103B2D] dark:hover:text-[#F6F1E6] cursor-pointer"
              >
                Explain with Bibletron AI
              </button>
            </div>
            <blockquote className="font-scripture text-lg sm:text-xl leading-relaxed text-[#171C19] dark:text-[#F6F1E6]">
              “{dailyVerse.text}”
            </blockquote>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onOpenPassage(lastBook.bookId, user.lastRead.chapter)}
                className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Resume {lastBook.name} {user.lastRead.chapter}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenPassage(dailyVerse.bookId, dailyVerse.chapter, dailyVerse.verse)}
                className="px-4 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-sm font-medium hover:bg-[#DCE8DF]/50 dark:hover:bg-[#09271E]/60 cursor-pointer"
              >
                Open {dailyVerse.reference}
              </button>
              <InstallAppButton onNavigateToGames={() => onNavigate('games')} />
            </div>
          </div>
        </div>

        {/* Hero Visual Panel */}
        <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-[#103B2D]/12 dark:border-[#D5AD59]/20 relative min-h-[260px]">
          <img
            src="/src/assets/images/hero_sanctuary_library_1796567474611.jpg"
            alt="Quiet classical Bible study desk"
            referrerPolicy="no-referrer"
            className="w-full h-full lg:h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#09271E]/90 via-[#09271E]/35 to-transparent flex flex-col justify-end p-6 text-[#F6F1E6]">
            <p className="text-xs font-medium text-[#D5AD59]">BIBLETRON Study Desk</p>
            <p className="mt-1 text-lg font-semibold leading-snug">
              Tap any verse while reading to ask questions, compare translations, or save to your journal.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="mt-4 self-start px-4 py-2 rounded-lg bg-[#D5AD59] text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Open Bibletron AI</span>
            </button>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Reading & Learning KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5">
          <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">Chapters Read</div>
          <div className="mt-1 text-2xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
            {completedChapters.length}
          </div>
          <div className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            {user.statistics.booksStarted} of 66 books started
          </div>
        </div>
        <div className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5">
          <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">Daily Quiz Points</div>
          <div className="mt-1 text-2xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
            {user.statistics.quizPoints}
          </div>
          <div className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            {todayQuizDone ? 'Today completed' : '20 questions ready today'}
          </div>
        </div>
        <div className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5">
          <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">Book Games</div>
          <div className="mt-1 text-2xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
            {completedGamesCount} / 66
          </div>
          <div className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            All 66 books unlocked
          </div>
        </div>
        <div className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5">
          <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">Meditation & Streak</div>
          <div className="mt-1 text-2xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
            {user.statistics.meditationMinutes}m
          </div>
          <div className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            {user.statistics.currentStreak}-day study rhythm
          </div>
        </div>
      </section>

      {/* Focused Action Modules */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
            Daily Rhythm & Discovery
          </h2>
          <span className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            Connected across your current reading
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {/* Daily Quiz */}
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 hover:border-[#D5AD59] transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
                <span>Daily Quiz · 20 Questions</span>
                <Trophy className="w-4 h-4" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                {todayQuizDone ? 'Review Today’s Quiz' : 'Begin Today’s Quiz'}
              </h3>
              <p className="mt-1.5 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                Balanced across Old & New Testaments with verified scripture explanations after submission.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
              <span>Open Quiz</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Prayer Room */}
          <button
            type="button"
            onClick={() => onNavigate('prayer')}
            className="text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 hover:border-[#D5AD59] transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
                <span>Prayer Room · Private Sanctuary</span>
                <HeartHandshake className="w-4 h-4" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Generate & Save a Prayer
              </h3>
              <p className="mt-1.5 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                Choose from 10 life categories with grounding verses and private prayer journaling.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
              <span>Enter Prayer Room</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Meditation Room */}
          <button
            type="button"
            onClick={() => onNavigate('meditation')}
            className="text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 hover:border-[#D5AD59] transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
                <span>Meditation · 5 Guided Modes</span>
                <Wind className="w-4 h-4" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Guided Scripture Stillness
              </h3>
              <p className="mt-1.5 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                Focus on a single verse with ambient soundscapes, timed reflection, and journal takeaways.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
              <span>Start Reflection</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Featured Book Game */}
          <button
            type="button"
            onClick={() => onNavigate('games')}
            className="text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 hover:border-[#D5AD59] transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
                <span>Featured Game · Genesis</span>
                <Gamepad2 className="w-4 h-4" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Creation & Origins (66 Books)
              </h3>
              <p className="mt-1.5 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                Interactive timeline, exploration, and wisdom challenges tailored to every book of the Bible.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
              <span>Browse 66 Games</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Recommended Study Academy */}
          <button
            type="button"
            onClick={() => onNavigate('academy')}
            className="text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 hover:border-[#D5AD59] transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
                <span>Recommended Course · {recommendedCourse.estimatedMinutes} min</span>
                <GraduationCap className="w-4 h-4" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                {recommendedCourse.title}
              </h3>
              <p className="mt-1.5 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                {recommendedCourse.description}
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
              <span>Open Study Academy</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Bible World */}
          <button
            type="button"
            onClick={() => onNavigate('explorer')}
            className="text-left rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 hover:border-[#D5AD59] transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#D5AD59] font-semibold">
                <span>Bible World · Locations, Characters & Events</span>
                <Compass className="w-4 h-4" />
              </div>
              <h3 className="mt-3 text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Interactive Atlas & Exodus Experience
              </h3>
              <p className="mt-1.5 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                Zoom ancient maps, inspect labeled reconstructions, trace Moses & The Exodus, and complete discovery missions.
              </p>
            </div>
            <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
              <span>Enter Bible World</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </section>

      {/* BC — Bible Community Spotlight */}
      <section className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-[#D5AD59]">
              BC — Bible Community · Connect. Share. Grow.
            </div>
            <h2 className="mt-0.5 text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              Your Recent Conversations & Fellowship
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('fellowship')}
            className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span>Open BC</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(state.bc?.conversations || []).length === 0 ? (
            <button
              type="button"
              onClick={() => onNavigate('fellowship')}
              className="md:col-span-3 text-left p-4 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 hover:border-[#D5AD59] transition-colors cursor-pointer space-y-1"
            >
              <div className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Start a real conversation in BC
              </div>
              <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
                Open Bible Community to send real messages, share Scripture cards, or start a live fellowship room.
              </p>
            </button>
          ) : (
            (state.bc?.conversations || []).slice(0, 3).map((conv) => {
              const last = conv.messages[conv.messages.length - 1];
              return (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => onNavigate('fellowship')}
                  className="text-left p-4 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 hover:border-[#D5AD59] transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-[#D5AD59] font-semibold">
                    <span>{conv.type === 'direct' ? 'Direct' : 'Shared Chat'}</span>
                    <span className="font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                      {new Date(conv.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {conv.title}
                  </div>
                  <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] line-clamp-2">
                    {last
                      ? `${last.senderName}: ${last.text}`
                      : conv.subtitle || 'No messages yet — open BC to write the first real message.'}
                  </p>
                </button>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
};
