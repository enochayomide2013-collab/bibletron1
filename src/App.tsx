import React, { useCallback, useEffect, useState } from 'react';
import { TopNav } from './components/TopNav.tsx';
import { OnboardingFlow } from './components/OnboardingFlow.tsx';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { BibleReaderModule } from './components/BibleReaderModule.tsx';
import { BibletronAIModule } from './components/BibletronAIModule.tsx';
import { DailyQuizModule } from './components/DailyQuizModule.tsx';
import { BibleGamesModule } from './components/BibleGamesModule.tsx';
import { PrayerMeditationModule } from './components/PrayerMeditationModule.tsx';
import { ExplorerAcademyVideosModule } from './components/ExplorerAcademyVideosModule.tsx';
import { BibleWorldModule } from './components/BibleWorldModule.tsx';
import { BCModule } from './components/BCModule.tsx';
import { JournalFellowshipProfileAdmin } from './components/JournalFellowshipProfileAdmin.tsx';
import { resilientFetch, safeParseResponseJson } from './utils/safeJson.ts';
import {
  AIConversation,
  AIMode,
  AppModule,
  AppStatePayload,
  BibleVerse,
  ScriptureReference,
  ThemeMode,
  TranslationId,
} from './types/bibletron.ts';

export default function App() {
  const [state, setState] = useState<AppStatePayload | null>(null);
  const [authToken, setAuthToken] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [activeModule, setActiveModule] = useState<AppModule>('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Cross-module navigation state
  const [readerTarget, setReaderTarget] = useState<{
    bookId: string;
    chapter: number;
    verse?: number;
  }>({ bookId: 'JHN', chapter: 3 });

  const [pendingAIRequest, setPendingAIRequest] = useState<{
    mode: AIMode;
    question: string;
    passageText: string;
    bookId: string;
    chapter: number;
    verses: number[];
  } | null>(null);

  const [draftJournalVerse, setDraftJournalVerse] = useState<{
    title: string;
    content: string;
    reference?: string;
    bookId?: string;
    chapter?: number;
    verse?: number;
  } | null>(null);

  const [videoBookFilter, setVideoBookFilter] = useState<string>('');

  const applyTheme = useCallback((theme: ThemeMode) => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, []);

  const hydrateState = useCallback(async () => {
    setLoading(true);
    try {
      const r = await resilientFetch('/api/state');
      const data = await safeParseResponseJson<AppStatePayload>(r);
      if (r.ok && data && data.user) {
        setState(data);
        setReaderTarget({
          bookId: data.user.lastRead.bookId || 'JHN',
          chapter: data.user.lastRead.chapter || 3,
        });
        applyTheme(data.user.preferences.theme);
        setLoading(false);
        return;
      }
    } catch {
      // ignore network error, fallback below
    }

    // Default fallback state so app opens immediately
    const fallback: AppStatePayload = {
      user: {
        id: 'local_reader_01',
        displayName: '',
        email: '',
        isGuest: true,
        onboarded: false,
        role: 'Super Administrator',
        preferences: {
          translation: 'KJV',
          theme: 'light',
          fontSize: 19,
          readingLevel: 'intermediate',
          interests: ['Bible study', 'Bible history', 'Daily devotion'],
          dailyReminder: true,
          reminderTime: '07:30',
          reducedMotion: false,
        },
        statistics: {
          chaptersCompleted: 3,
          booksStarted: 3,
          quizPoints: 0,
          currentStreak: 1,
          gamesCompleted: 0,
          meditationMinutes: 10,
        },
        lastRead: {
          bookId: 'JHN',
          chapter: 3,
          verse: 16,
        },
      },
      completedChapters: ['GEN:1', 'PSA:23', 'JHN:1'],
      bookmarks: [],
      highlights: [],
      journalEntries: [],
      savedPrayers: [],
      meditationHistory: [],
      quizHistory: [],
      gameProgress: {},
      completedLessons: [],
      completedMissions: [],
      conversations: [],
      fellowshipRooms: [],
      bc: {
        profile: {
          userId: 'local_reader_01',
          displayName: 'Scholar',
          bio: 'Exploring the Bible and studying Scripture together.',
          ageGroup: 'adult',
          isPrivateProfile: false,
          allowMessagesFrom: 'everyone',
          showActivityStatus: true,
          guidelinesAccepted: true,
          interests: ['Bible study'],
          followedTopics: ['Bible study'],
          visibleCommunities: [],
          followingIds: [],
          followersCount: 0,
          blockedUserIds: [],
          mutedConversationIds: [],
        },
        conversations: [],
        groups: [],
        posts: [],
        calls: [],
        events: [],
        notifications: [],
        notificationPrefs: {
          messages: true,
          groups: true,
          replies: true,
          events: true,
          calls: true,
          community: true,
          quietHoursEnabled: false,
          quietStart: '22:00',
          quietEnd: '07:00',
          muteAll: false,
        },
        reports: [],
      },
    };
    setState(fallback);
    setReaderTarget({ bookId: 'JHN', chapter: 3 });
    applyTheme('light');
    setLoading(false);
  }, [applyTheme]);

  useEffect(() => {
    hydrateState();
  }, [hydrateState]);

  useEffect(() => {
    if (!state?.user.onboarded) return;
    if (activeModule !== 'home' && activeModule !== 'fellowship') return;
    let cancelled = false;
    fetch('/api/bc')
      .then((r) => (r.ok ? safeParseResponseJson(r) : null))
      .then((data) => {
        if (!cancelled && data?.bc) {
          setState((prev) => (prev ? { ...prev, bc: data.bc } : prev));
        }
      })
      .catch(() => {
        // ignore transient refresh failure
      });
    return () => {
      cancelled = true;
    };
  }, [activeModule, state?.user.onboarded]);

  const handleOpenPassage = (bookId: string, chapter: number, verse?: number) => {
    setReaderTarget({ bookId, chapter, verse });
    setActiveModule('reader');
  };

  const handleOpenReference = (ref: ScriptureReference) => {
    handleOpenPassage(ref.bookId, ref.chapter, ref.verseStart);
  };

  const handleAskBibletron = (
    mode: AIMode,
    question: string,
    passageText: string,
    bookId: string,
    chapter: number,
    verses: number[]
  ) => {
    setPendingAIRequest({ mode, question, passageText, bookId, chapter, verses });
    setActiveModule('ai');
  };

  const handleSaveVerseToJournal = (v: BibleVerse) => {
    setDraftJournalVerse({
      title: `Study Note · ${v.reference}`,
      content: v.text,
      reference: v.reference,
      bookId: v.bookId,
      chapter: v.chapter,
      verse: v.verse,
    });
    setActiveModule('journal');
  };

  const handleSaveAIExplanationToJournal = (
    title: string,
    content: string,
    ref?: ScriptureReference
  ) => {
    setDraftJournalVerse({
      title,
      content,
      reference: ref?.label,
      bookId: ref?.bookId,
      chapter: ref?.chapter,
      verse: ref?.verseStart,
    });
    setActiveModule('journal');
  };

  const handleWatchVideosForBook = (bookId: string) => {
    setVideoBookFilter(bookId);
    setActiveModule('videos');
  };

  const handleUpdatePreferences = async (patch: Record<string, unknown>) => {
    if (patch.theme === 'light' || patch.theme === 'dark') {
      applyTheme(patch.theme);
    }
    try {
      const r = await resilientFetch('/api/user/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const data = await safeParseResponseJson(r);
      if (r.ok && data?.user) {
        setState((prev) => (prev ? { ...prev, user: data.user } : prev));
      }
    } catch {
      // keep responsive local state if network temporarily drops
    }
  };

  if (loading || !state) {
    return (
      <div className="min-h-screen bg-[#F6F1E6] dark:bg-[#09271E] text-[#103B2D] dark:text-[#F6F1E6] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="text-xl font-bold tracking-tight">BIBLETRON</div>
          <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            Opening your digital Bible library…
          </p>
        </div>
      </div>
    );
  }

  if (!state.user.onboarded) {
    return (
      <OnboardingFlow
        initialPrefs={state.user.preferences}
        onThemePreview={applyTheme}
        onSignIn={async ({ email, password }) => {
          const r = await resilientFetch('/api/auth/signin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });
          const data = await safeParseResponseJson(r);
          if (!r.ok || !data.user) {
            throw new Error(data.error || 'Incorrect email or password.');
          }
          try {
            localStorage.removeItem('bibletron_bc_display_name');
          } catch {
            // ignore storage errors
          }
          setAuthToken(typeof data.token === 'string' ? data.token : '');
          applyTheme(data.user.preferences?.theme || 'light');
          setState((prev) =>
            prev
              ? {
                  ...prev,
                  user: data.user,
                  bc: data.bc || prev.bc,
                }
              : prev
          );
          setActiveModule('home');
        }}
        onComplete={async (payload) => {
          const themeChoice = payload.theme || 'light';
          const r = await resilientFetch('/api/user/onboarding', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
          const data = await safeParseResponseJson(r);
          if (!r.ok) {
            throw new Error(data.error || 'Unable to complete sign up.');
          }
          try {
            localStorage.removeItem('bibletron_bc_display_name');
          } catch {
            // ignore storage errors
          }
          applyTheme(themeChoice);
          setAuthToken(typeof data.token === 'string' ? data.token : '');
          setState((prev) => {
            if (!prev) return prev;
            return {
              ...prev,
              user: data.user || {
                ...prev.user,
                displayName: payload.displayName || prev.user.displayName,
                email: payload.email || prev.user.email,
                isGuest: payload.isGuest,
                onboarded: true,
                preferences: {
                  ...prev.user.preferences,
                  ...payload,
                  theme: themeChoice,
                },
              },
              bc: data.bc || prev.bc,
            };
          });
          setActiveModule('home');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F1E6] dark:bg-[#09271E] text-[#171C19] dark:text-[#F6F1E6]">
      <TopNav
        activeModule={activeModule}
        onNavigate={(mod) => {
          setActiveModule(mod);
          if (mod !== 'videos') setVideoBookFilter('');
        }}
        userName={state.user.displayName}
        mobileMenuOpen={mobileMenuOpen}
        onOpenMobileMenu={() => setMobileMenuOpen(true)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1">
        {activeModule === 'home' && (
          <HomeDashboard
            state={state}
            onNavigate={setActiveModule}
            onOpenPassage={handleOpenPassage}
            onAskAIWithPassage={(refLabel, passageText, bookId, chapter, verses) =>
              handleAskBibletron(
                'Explain',
                `Explain ${refLabel} in context and practical application.`,
                passageText,
                bookId,
                chapter,
                verses
              )
            }
          />
        )}

        {activeModule === 'reader' && (
          <BibleReaderModule
            initialBookId={readerTarget.bookId}
            initialChapter={readerTarget.chapter}
            initialVerse={readerTarget.verse}
            translation={state.user.preferences.translation}
            fontSize={state.user.preferences.fontSize}
            completedChapters={state.completedChapters}
            bookmarks={state.bookmarks}
            highlights={state.highlights}
            onChangeTranslation={(t: TranslationId) => handleUpdatePreferences({ translation: t })}
            onChangeFontSize={(fontSize: number) => handleUpdatePreferences({ fontSize })}
            onToggleChapterComplete={async (bookId, chapter, completed) => {
              const r = await resilientFetch('/api/reading/progress', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bookId, chapter, completed }),
              });
              const data = await safeParseResponseJson(r);
              if (!r.ok || !Array.isArray(data?.completedChapters)) {
                throw new Error(data?.error || 'Unable to save reading progress.');
              }
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      completedChapters: data.completedChapters,
                      user: { ...prev.user, statistics: data.statistics || prev.user.statistics },
                    }
                  : prev
              );
            }}
            onToggleBookmark={async (verse) => {
              const r = await resilientFetch('/api/bookmarks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(verse),
              });
              const data = await safeParseResponseJson(r);
              if (!r.ok || !Array.isArray(data?.bookmarks)) {
                throw new Error(data?.error || 'Unable to update bookmark.');
              }
              setState((prev) => (prev ? { ...prev, bookmarks: data.bookmarks } : prev));
            }}
            onToggleHighlight={async (bookId, chapter, verse, color) => {
              const r = await resilientFetch('/api/highlights', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bookId, chapter, verse, color }),
              });
              const data = await safeParseResponseJson(r);
              if (!r.ok || !Array.isArray(data?.highlights)) {
                throw new Error(data?.error || 'Unable to update highlight.');
              }
              setState((prev) => (prev ? { ...prev, highlights: data.highlights } : prev));
            }}
            onAskBibletron={handleAskBibletron}
            onSaveToJournal={handleSaveVerseToJournal}
            onWatchVideosForBook={handleWatchVideosForBook}
          />
        )}

        {activeModule === 'ai' && (
          <BibletronAIModule
            conversations={state.conversations}
            translation={state.user.preferences.translation}
            pendingRequest={pendingAIRequest}
            onClearPending={() => setPendingAIRequest(null)}
            onConversationsUpdate={(conv: AIConversation) => {
              setState((prev) => {
                if (!prev) return prev;
                const others = prev.conversations.filter((c) => c.id !== conv.id);
                return { ...prev, conversations: [conv, ...others] };
              });
            }}
            onOpenReference={handleOpenReference}
            onSaveExplanationToJournal={handleSaveAIExplanationToJournal}
            onWatchVideos={handleWatchVideosForBook}
          />
        )}

        {activeModule === 'quiz' && (
          <DailyQuizModule
            quizHistory={state.quizHistory}
            currentStreak={state.user.statistics.currentStreak}
            totalQuizPoints={state.user.statistics.quizPoints}
            onQuizSubmitted={(_res, history, quizPoints) => {
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      quizHistory: history,
                      user: {
                        ...prev.user,
                        statistics: { ...prev.user.statistics, quizPoints },
                      },
                    }
                  : prev
              );
            }}
            onOpenReference={handleOpenReference}
          />
        )}

        {activeModule === 'games' && (
          <BibleGamesModule
            gameProgress={state.gameProgress}
            completedChapters={state.completedChapters}
            onGameCompleted={(gameId, progress, gamesCompleted) => {
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      gameProgress: { ...prev.gameProgress, [gameId]: progress },
                      user: {
                        ...prev.user,
                        statistics: { ...prev.user.statistics, gamesCompleted },
                      },
                    }
                  : prev
              );
            }}
            onOpenReference={handleOpenReference}
          />
        )}

        {(activeModule === 'prayer' || activeModule === 'meditation') && (
          <PrayerMeditationModule
            mode={activeModule}
            savedPrayers={state.savedPrayers}
            meditationHistory={state.meditationHistory}
            onPrayersChange={(savedPrayers) =>
              setState((prev) => (prev ? { ...prev, savedPrayers } : prev))
            }
            onMeditationCompleted={async (record) => {
              const r = await resilientFetch('/api/meditation/complete', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(record),
              });
              const data = await safeParseResponseJson(r);
              if (!r.ok) {
                throw new Error(data?.error || 'Unable to record meditation session.');
              }
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      meditationHistory: Array.isArray(data.meditationHistory)
                        ? data.meditationHistory
                        : prev.meditationHistory,
                      journalEntries: Array.isArray(data.journalEntries)
                        ? data.journalEntries
                        : prev.journalEntries,
                      user: { ...prev.user, statistics: data.statistics || prev.user.statistics },
                    }
                  : prev
              );
            }}
            onOpenReference={handleOpenReference}
          />
        )}

        {activeModule === 'explorer' && (
          <BibleWorldModule
            completedMissions={state.completedMissions || []}
            onMissionsUpdated={(completedMissions) =>
              setState((prev) => (prev ? { ...prev, completedMissions } : prev))
            }
            onOpenReference={handleOpenReference}
            onAskAI={(question, ref) =>
              handleAskBibletron(
                'Research',
                question,
                '',
                ref?.bookId || '',
                ref?.chapter || 1,
                ref ? [ref.verseStart] : []
              )
            }
            onWatchVideos={(bookId) => {
              setVideoBookFilter(bookId || '');
              setActiveModule('videos');
            }}
            onGoToQuiz={() => setActiveModule('quiz')}
            onSaveToJournal={(title, content, ref) =>
              handleSaveAIExplanationToJournal(title, content, ref)
            }
          />
        )}

        {(activeModule === 'academy' || activeModule === 'videos') && (
          <ExplorerAcademyVideosModule
            mode={activeModule}
            courses={state.academyCourses}
            completedLessons={state.completedLessons}
            initialVideoBookFilter={videoBookFilter}
            onCompleteLesson={async (lessonId, courseId) => {
              const r = await resilientFetch('/api/courses/complete-lesson', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lessonId, courseId }),
              });
              const data = await safeParseResponseJson(r);
              if (!r.ok) {
                throw new Error(data?.error || 'Unable to update academy lesson.');
              }
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      completedLessons: data.completedLessons || prev.completedLessons,
                      academyCourses: Array.isArray(data.courses) ? data.courses : prev.academyCourses,
                    }
                  : prev
              );
              return data.generatedLesson || null;
            }}
            onOpenReference={handleOpenReference}
          />
        )}

        {activeModule === 'fellowship' && state.bc && (
          <BCModule
            bc={state.bc}
            userId={state.user.id}
            userName={state.user.displayName}
            onBCChange={(bc) => setState((prev) => (prev ? { ...prev, bc } : prev))}
            onOpenReference={handleOpenReference}
            onAskAI={(question, ref, passageText) =>
              handleAskBibletron(
                'Research',
                question,
                passageText || '',
                ref?.bookId || '',
                ref?.chapter || 1,
                ref ? [ref.verseStart] : []
              )
            }
            onSaveBookmark={async (ref, text) => {
              const r = await resilientFetch('/api/bookmarks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  bookId: ref.bookId,
                  bookName: ref.bookName,
                  chapter: ref.chapter,
                  verse: ref.verseStart,
                  reference: ref.label,
                  text,
                }),
              });
              const data = await safeParseResponseJson(r);
              if (r.ok && Array.isArray(data?.bookmarks)) {
                setState((prev) => (prev ? { ...prev, bookmarks: data.bookmarks } : prev));
              }
            }}
            onSaveToJournal={(title, content, ref) =>
              handleSaveAIExplanationToJournal(title, content, ref)
            }
            onOpenQuiz={() => setActiveModule('quiz')}
          />
        )}

        {(activeModule === 'journal' ||
          activeModule === 'profile' ||
          activeModule === 'settings') && (
          <JournalFellowshipProfileAdmin
            mode={activeModule}
            state={state}
            isSignedIn={Boolean(authToken) || !state.user.isGuest}
            draftJournalVerse={draftJournalVerse}
            onClearDraftJournal={() => setDraftJournalVerse(null)}
            onJournalChange={(journalEntries) =>
              setState((prev) => (prev ? { ...prev, journalEntries } : prev))
            }
            onUpdatePreferences={handleUpdatePreferences}
            onSignOut={async () => {
              try {
                await fetch('/api/auth/signout', { method: 'POST' });
              } catch {
                // ignore transient network failure
              }
              setAuthToken('');
              try {
                localStorage.removeItem('bibletron_bc_display_name');
              } catch {
                // ignore
              }
              setState((prev) =>
                prev
                  ? {
                      ...prev,
                      user: { ...prev.user, isGuest: true, onboarded: false },
                    }
                  : prev
              );
              setActiveModule('home');
            }}
            onResetAccount={async () => {
              await fetch('/api/user/reset', { method: 'POST' });
              setAuthToken('');
              await hydrateState();
              setActiveModule('home');
            }}
            onOpenReference={handleOpenReference}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="hidden md:block border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 py-6 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <span>BIBLETRON · Discover. Understand. Grow.</span>
          <div className="flex items-center gap-5">
            <button type="button" onClick={() => setActiveModule('settings')} className="hover:underline cursor-pointer">
              Privacy & Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
