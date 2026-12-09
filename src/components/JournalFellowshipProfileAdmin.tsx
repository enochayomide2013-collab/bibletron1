import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  Download,
  Lock,
  LogOut,
  NotebookPen,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { resilientFetch, safeParseResponseJson } from '../utils/safeJson.ts';
import { BOOK_MAP } from '../data/bibleBooks.ts';
import {
  AppStatePayload,
  JournalEntry,
  ReadingLevel,
  ScriptureReference,
  ThemeMode,
  TranslationId,
} from '../types/bibletron.ts';

interface JournalFellowshipProfileAdminProps {
  mode: 'journal' | 'profile' | 'settings';
  state: AppStatePayload;
  isSignedIn?: boolean;
  draftJournalVerse?: {
    title: string;
    content: string;
    reference?: string;
    bookId?: string;
    chapter?: number;
    verse?: number;
  } | null;
  onClearDraftJournal: () => void;
  onJournalChange: (entries: JournalEntry[]) => void;
  onUpdatePreferences: (patch: Record<string, unknown>) => Promise<void>;
  onSignOut?: () => Promise<void>;
  onResetAccount: () => Promise<void>;
  onOpenReference: (ref: ScriptureReference) => void;
}

export const JournalFellowshipProfileAdmin: React.FC<JournalFellowshipProfileAdminProps> = ({
  mode,
  state,
  isSignedIn,
  draftJournalVerse,
  onClearDraftJournal,
  onJournalChange,
  onUpdatePreferences,
  onSignOut,
  onResetAccount,
  onOpenReference,
}) => {
  // Journal state
  const [jTitle, setJTitle] = useState('');
  const [jContent, setJContent] = useState('');
  const [jTags, setJTags] = useState('');
  const [jType, setJType] = useState<JournalEntry['entryType']>('Note');
  const [jSearch, setJSearch] = useState('');
  const [jAttached, setJAttached] = useState<JournalEntry['attachedVerse'] | undefined>(undefined);

  const [displayNameEdit, setDisplayNameEdit] = useState(state.user.displayName);
  const [savedNameMsg, setSavedNameMsg] = useState('');
  const [journalError, setJournalError] = useState('');
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    setDisplayNameEdit(state.user.displayName);
  }, [state.user.displayName]);

  useEffect(() => {
    if (draftJournalVerse) {
      setJTitle(draftJournalVerse.title);
      setJContent(draftJournalVerse.content);
      if (draftJournalVerse.reference && draftJournalVerse.bookId && draftJournalVerse.chapter) {
        setJAttached({
          reference: draftJournalVerse.reference,
          text: draftJournalVerse.content,
          bookId: draftJournalVerse.bookId,
          chapter: draftJournalVerse.chapter,
          verse: draftJournalVerse.verse || 1,
        });
      }
      onClearDraftJournal();
    }
  }, [draftJournalVerse, onClearDraftJournal]);

  if (mode === 'journal') {
    const filtered = state.journalEntries.filter(
      (e) =>
        !jSearch.trim() ||
        e.title.toLowerCase().includes(jSearch.toLowerCase()) ||
        e.content.toLowerCase().includes(jSearch.toLowerCase()) ||
        e.tags.some((t) => t.toLowerCase().includes(jSearch.toLowerCase()))
    );

    const handleSaveJournal = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!jTitle.trim() || !jContent.trim()) return;
      setJournalError('');
      try {
        const r = await resilientFetch('/api/journal', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: jTitle.trim(),
            content: jContent.trim(),
            attachedVerse: jAttached,
            tags: jTags
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean),
            entryType: jType,
          }),
        });
        const data = await safeParseResponseJson(r);
        if (!r.ok || !Array.isArray(data?.journalEntries)) {
          throw new Error(data?.error || 'Could not save journal entry.');
        }
        onJournalChange(data.journalEntries);
        setJTitle('');
        setJContent('');
        setJTags('');
        setJAttached(undefined);
      } catch (err: unknown) {
        setJournalError(err instanceof Error ? err.message : 'Unable to save journal entry.');
      }
    };

    const handleDeleteJournal = async (id: string) => {
      setJournalError('');
      try {
        const r = await resilientFetch(`/api/journal/${id}`, { method: 'DELETE' });
        const data = await safeParseResponseJson(r);
        if (!r.ok || !Array.isArray(data?.journalEntries)) {
          throw new Error(data?.error || 'Could not delete journal entry.');
        }
        onJournalChange(data.journalEntries);
      } catch (err: unknown) {
        setJournalError(err instanceof Error ? err.message : 'Unable to delete journal entry.');
      }
    };

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-5 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
            <Lock className="w-3.5 h-3.5" />
            <span>Private Personal Journal</span>
          </div>
          <h1 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
            New Study Note or Reflection
          </h1>

          <form onSubmit={handleSaveJournal} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold mb-1">Entry Type</label>
              <select
                value={jType}
                onChange={(e) => setJType(e.target.value as JournalEntry['entryType'])}
                className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm"
              >
                <option value="Note">Study Note</option>
                <option value="Reflection">Reflection</option>
                <option value="Prayer">Prayer</option>
                <option value="Meditation">Meditation</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Title</label>
              <input
                type="text"
                value={jTitle}
                onChange={(e) => setJTitle(e.target.value)}
                placeholder="e.g., Grace in Romans 8"
                className="w-full px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
              />
            </div>
            {jAttached && (
              <div className="p-3 rounded-lg bg-[#DCE8DF]/65 dark:bg-[#09271E] text-xs flex items-center justify-between">
                <span>Attached Verse: {jAttached.reference}</span>
                <button type="button" onClick={() => setJAttached(undefined)} className="underline cursor-pointer">
                  Remove
                </button>
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold mb-1">Content</label>
              <textarea
                rows={5}
                value={jContent}
                onChange={(e) => setJContent(e.target.value)}
                placeholder="Write your notes, questions, or personal reflections…"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Tags (comma-separated)</label>
              <input
                type="text"
                value={jTags}
                onChange={(e) => setJTags(e.target.value)}
                placeholder="Psalms, Hope, Family"
                className="w-full px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
              />
            </div>
            {journalError && (
              <p className="text-xs text-red-600 dark:text-red-300">{journalError}</p>
            )}
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <NotebookPen className="w-4 h-4" />
              <span>Save Entry</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Saved Journal Entries ({filtered.length})</h2>
            <input
              type="search"
              value={jSearch}
              onChange={(e) => setJSearch(e.target.value)}
              placeholder="Search notes & tags…"
              className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs"
            />
          </div>

          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-semibold text-[#D5AD59]">
                    {entry.entryType} · {new Date(entry.createdAt).toLocaleDateString()}
                    {entry.tags.length > 0 ? ` · ${entry.tags.join(' / ')}` : ''}
                  </div>
                  <h3 className="text-base font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {entry.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteJournal(entry.id)}
                  aria-label="Delete journal entry"
                  className="p-1 text-[#4C5B53] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <p className="text-sm text-[#171C19] dark:text-[#DCE8DF] leading-relaxed whitespace-pre-line">
                {entry.content}
              </p>
              {entry.attachedVerse && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenReference({
                      bookId: entry.attachedVerse!.bookId,
                      bookName:
                        BOOK_MAP[entry.attachedVerse!.bookId]?.name ||
                        entry.attachedVerse!.reference.replace(/\s+\d+:\d+.*$/, ''),
                      chapter: entry.attachedVerse!.chapter,
                      verseStart: entry.attachedVerse!.verse,
                      label: entry.attachedVerse!.reference,
                    })
                  }
                  className="text-xs font-semibold underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>{entry.attachedVerse.reference}</span>
                </button>
              )}
            </article>
          ))}
        </section>
      </div>
    );
  }

  if (mode === 'profile') {
    const gamesCompleted = Object.values(state.gameProgress).filter((g) => g.completed).length;
    const memberSignedIn = isSignedIn ?? !state.user.isGuest;
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
        <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#D5AD59]">
              {memberSignedIn ? 'Signed In · Member Profile' : 'Guest Session'} · {state.user.preferences.readingLevel} track
            </div>
            <h1 className="mt-1 text-3xl font-bold">{state.user.displayName}</h1>
            <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
              {state.user.email} · Preferred Translation: {state.user.preferences.translation}
            </p>
          </div>
          <div className="flex flex-col sm:items-end gap-2">
            <div className="text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
              Interests: {state.user.preferences.interests.join(' · ')}
            </div>
            {onSignOut && (
              <button
                type="button"
                onClick={onSignOut}
                className="px-3.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#DCE8DF]/50 dark:hover:bg-[#09271E]/60"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {[
            { label: 'Chapters Completed', val: state.completedChapters.length },
            { label: 'Books Started', val: state.user.statistics.booksStarted },
            { label: 'Quiz Points', val: state.user.statistics.quizPoints },
            { label: 'Book Games Mastered', val: `${gamesCompleted} / 66` },
            { label: 'Academy Lessons', val: state.completedLessons.length },
            { label: 'Saved Journal & Prayers', val: state.journalEntries.length + state.savedPrayers.length },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5"
            >
              <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">{item.label}</div>
              <div className="mt-1 text-2xl font-bold font-mono-num">{item.val}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'settings') {
    const prefs = state.user.preferences;
    const handleExport = async () => {
      setSettingsError('');
      try {
        const r = await resilientFetch('/api/user/export');
        const data = await safeParseResponseJson(r);
        if (!r.ok) {
          throw new Error(data?.error || 'Could not export local study data.');
        }
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `bibletron-export-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
      } catch (err: unknown) {
        setSettingsError(err instanceof Error ? err.message : 'Could not export study data.');
      }
    };

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
        <h1 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
          Settings & Privacy Controls
        </h1>

        <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Display Name</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={displayNameEdit}
                  onChange={(e) => setDisplayNameEdit(e.target.value)}
                  className="flex-1 px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const nextName = displayNameEdit.trim() || state.user.displayName;
                    await onUpdatePreferences({ displayName: nextName });
                    setSavedNameMsg('Saved');
                    setTimeout(() => setSavedNameMsg(''), 2000);
                  }}
                  className="px-3 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  {savedNameMsg || 'Save'}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Default Translation</label>
              <select
                value={prefs.translation}
                onChange={(e) =>
                  onUpdatePreferences({ translation: e.target.value as TranslationId })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm"
              >
                <option value="KJV">King James Version (KJV)</option>
                <option value="WEB">World English Bible (WEB)</option>
                <option value="BBE">Bible in Basic English (BBE)</option>
                <option value="ASV">American Standard (ASV)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Appearance Theme</label>
              <div className="grid grid-cols-2 gap-2">
                {(['light', 'dark'] as ThemeMode[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onUpdatePreferences({ theme: t })}
                    className={`py-2 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                      prefs.theme === t
                        ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                        : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                    }`}
                  >
                    {t} Mode
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Study Reading Level</label>
              <select
                value={prefs.readingLevel}
                onChange={(e) =>
                  onUpdatePreferences({ readingLevel: e.target.value as ReadingLevel })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export My Data (JSON)</span>
            </button>
            <button
              type="button"
              onClick={onResetAccount}
              className="px-4 py-2 rounded-lg border border-red-400/50 text-red-700 dark:text-red-300 text-xs font-semibold cursor-pointer"
            >
              Reset Local Study Data
            </button>
          </div>
          {settingsError && (
            <p className="text-xs text-red-600 dark:text-red-300">{settingsError}</p>
          )}
        </div>
      </div>
    );
  }

  return null;
};
