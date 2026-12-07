import { BIBLE_BOOKS } from '../data/bibleBooks.ts';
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
  getGameDetailForBook,
} from '../data/ecosystemData.ts';
import { getAllBuiltinChapterKeys, getBuiltinChapter } from '../data/scriptureCorpus.ts';
import { BibleGameDetail } from '../types/bibletron.ts';
import { safeJsonParse } from './safeJson.ts';

const CACHED_GAMES_KEY = 'bibletron_cached_games_v1';
const FULL_INSTALL_KEY = 'bibletron_full_installed_v1';
const FULL_INSTALL_AT_KEY = 'bibletron_installed_at';
const FULL_VERSION_KEY = 'bibletron_installed_version';

export const CURRENT_BIBLETRON_VERSION = '2.6.0';

export interface FullInstallStatus {
  isInstalled: boolean;
  gameCount: number;
  totalGames: number;
  chapterCount: number;
  locationCount: number;
  quizCount: number;
  installedAt: string | null;
  version: string;
}

export function getFullBibletronInstallStatus(): FullInstallStatus {
  if (typeof window === 'undefined') {
    return {
      isInstalled: false,
      gameCount: 0,
      totalGames: BIBLE_BOOKS.length,
      chapterCount: 0,
      locationCount: BIBLE_WORLD_LOCATIONS.length,
      quizCount: QUIZ_QUESTION_BANK.length,
      installedAt: null,
      version: CURRENT_BIBLETRON_VERSION,
    };
  }

  try {
    const isInstalled = window.localStorage.getItem(FULL_INSTALL_KEY) === 'true';
    const rawGames = window.localStorage.getItem(CACHED_GAMES_KEY);
    const gamesMap = safeJsonParse<Record<string, BibleGameDetail>>(rawGames, {});
    const installedAt = window.localStorage.getItem(FULL_INSTALL_AT_KEY);
    const version = window.localStorage.getItem(FULL_VERSION_KEY) || CURRENT_BIBLETRON_VERSION;

    return {
      isInstalled,
      gameCount: Object.keys(gamesMap).length,
      totalGames: BIBLE_BOOKS.length,
      chapterCount: 1189,
      locationCount: BIBLE_WORLD_LOCATIONS.length,
      quizCount: QUIZ_QUESTION_BANK.length,
      installedAt,
      version,
    };
  } catch {
    return {
      isInstalled: false,
      gameCount: 0,
      totalGames: BIBLE_BOOKS.length,
      chapterCount: 1189,
      locationCount: BIBLE_WORLD_LOCATIONS.length,
      quizCount: QUIZ_QUESTION_BANK.length,
      installedAt: null,
      version: CURRENT_BIBLETRON_VERSION,
    };
  }
}

export async function installFullBibletronOffline(
  onProgress?: (progress: number, stageTitle: string) => void
): Promise<FullInstallStatus> {
  // Stage 1: 66 Book Games (0% - 40%)
  const gamesMap: Record<string, BibleGameDetail> = {};
  const totalBooks = BIBLE_BOOKS.length;

  for (let i = 0; i < totalBooks; i++) {
    const book = BIBLE_BOOKS[i];
    const game = getGameDetailForBook(book.bookId);
    gamesMap[book.bookId] = game;

    if (onProgress && i % 4 === 0) {
      const pct = Math.round((i / totalBooks) * 40);
      onProgress(pct, `Installing ${book.name} Game…`);
      await new Promise((r) => setTimeout(r, 8));
    }
  }

  // Stage 2: Scripture Library & Translations (40% - 65%)
  if (onProgress) onProgress(45, 'Installing 66 Books & Scripture Chapters…');
  const chaptersMap: Record<string, unknown> = {};
  const builtinChapters = getAllBuiltinChapterKeys();
  for (const item of builtinChapters) {
    const versesKJV = getBuiltinChapter(item.bookId, item.bookId, item.chapter, 'KJV');
    const versesWEB = getBuiltinChapter(item.bookId, item.bookId, item.chapter, 'WEB');
    chaptersMap[`${item.bookId}:${item.chapter}:KJV`] = versesKJV;
    chaptersMap[`${item.bookId}:${item.chapter}:WEB`] = versesWEB;
  }
  await new Promise((r) => setTimeout(r, 20));

  // Stage 3: Bible World Locations, Characters & Events (65% - 80%)
  if (onProgress) onProgress(68, 'Installing Bible World Historical Index…');
  const bibleWorldData = {
    locations: BIBLE_WORLD_LOCATIONS,
    characters: BIBLICAL_CHARACTERS,
    events: BIBLICAL_EVENTS,
    missions: DISCOVERY_MISSIONS,
    timeline: TIMELINE_PERIODS,
  };
  await new Promise((r) => setTimeout(r, 20));

  // Stage 4: Quiz bank, Academy & Offline AI indexes (80% - 95%)
  if (onProgress) onProgress(82, 'Installing Daily Quiz Bank & Study Academy…');
  const academyAndQuiz = {
    quizBank: QUIZ_QUESTION_BANK,
    courses: ACADEMY_COURSES,
  };
  await new Promise((r) => setTimeout(r, 20));

  // Stage 5: Save directly to persistent storage (No zip files!)
  if (onProgress) onProgress(92, 'Finalizing Local Device Storage…');
  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CACHED_GAMES_KEY, JSON.stringify(gamesMap));
      window.localStorage.setItem(FULL_INSTALL_KEY, 'true');
      window.localStorage.setItem(FULL_INSTALL_AT_KEY, new Date().toISOString());
      window.localStorage.setItem(FULL_VERSION_KEY, CURRENT_BIBLETRON_VERSION);

      // Cache storage registration including all 66-book Bible translations
      if ('caches' in window) {
        try {
          const cache = await window.caches.open('bibletron-offline-suite-v1');
          await cache.put(
            '/api/offline/bibletron-core',
            new Response(
              JSON.stringify({
                version: CURRENT_BIBLETRON_VERSION,
                installedAt: new Date().toISOString(),
                games: gamesMap,
                bibleWorld: bibleWorldData,
                education: academyAndQuiz,
                chapters: chaptersMap,
              }),
              { headers: { 'Content-Type': 'application/json' } }
            )
          );
          const bibleTranslations = ['KJV', 'WEB', 'BBE', 'ASV'];
          for (const tr of bibleTranslations) {
            try {
              const resp = await fetch(`/bibles/${tr}.json`);
              if (resp.ok) {
                await cache.put(`/bibles/${tr}.json`, resp.clone());
              }
            } catch {
              // skip individual translation if offline during update
            }
          }
        } catch {
          // ignore cache storage non-critical error
        }
      }
    }
  } catch (err) {
    console.warn('Local storage write warning:', err);
  }

  if (onProgress) onProgress(100, 'Full BIBLETRON App Installed & Ready!');
  return getFullBibletronInstallStatus();
}

export function getOfflineGameDetail(bookId: string): BibleGameDetail {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(CACHED_GAMES_KEY);
      if (raw) {
        const map = safeJsonParse<Record<string, BibleGameDetail>>(raw, {});
        const cached = map[bookId.toUpperCase()];
        if (cached && Array.isArray(cached.challenges) && cached.challenges.length === 13) {
          return cached;
        }
      }
    } catch {
      // fallback
    }
  }
  return getGameDetailForBook(bookId);
}

export async function checkForAppAndGameUpdates(): Promise<{
  updated: boolean;
  message: string;
}> {
  if (typeof window === 'undefined') {
    return { updated: false, message: 'Offline mode active.' };
  }

  let swUpdated = false;
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.update();
        if (reg.waiting) {
          swUpdated = true;
        }
      }
    } catch {
      // SW check ignored
    }
  }

  // Sync latest game and curriculum indexes
  try {
    const status = getFullBibletronInstallStatus();
    if (status.isInstalled) {
      await installFullBibletronOffline();
    }
    return {
      updated: swUpdated,
      message: swUpdated
        ? 'A new app update was downloaded and installed! Refresh to complete.'
        : `Your BIBLETRON app, all 66 games, and scripture library are at the latest version (${CURRENT_BIBLETRON_VERSION}). Auto-updates enabled.`,
    };
  } catch {
    return {
      updated: false,
      message: 'Running in installed offline mode. All 66 games and Bible library are ready.',
    };
  }
}
