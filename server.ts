import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createInitialBCState } from './src/data/bcSeedData.ts';

import { BIBLE_BOOKS, BOOK_MAP } from './src/data/bibleBooks.ts';
import { getBuiltinChapter, searchBuiltinScripture } from './src/data/scriptureCorpus.ts';
import {
  ACADEMY_COURSES,
  BIBLICAL_LOCATIONS,
  EDUCATIONAL_VIDEOS,
  INITIAL_FELLOWSHIP_ROOMS,
  QUIZ_QUESTION_BANK,
  TIMELINE_PERIODS,
  getGameDetailForBook,
} from './src/data/ecosystemData.ts';
import {
  BIBLE_WORLD_LOCATIONS,
  BIBLICAL_CHARACTERS,
  BIBLICAL_EVENTS,
  DISCOVERY_MISSIONS,
} from './src/data/bibleWorldData.ts';
import {
  AIConversation,
  AIMessage,
  AIMode,
  AppStatePayload,
  BCCallSession,
  BCConversation,
  BCEvent,
  BCGroup,
  BCMessage,
  BCPost,
  BCReportItem,
  BibleVerse,
  BookmarkItem,
  GameProgress,
  HighlightItem,
  JournalEntry,
  MeditationSessionRecord,
  PrayerCategory,
  PrayerEntry,
  QuizAttemptSummary,
  QuizQuestionClient,
  TranslationId,
} from './src/types/bibletron.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const STORE_PATH = path.resolve(__dirname, '.bibletron-store.json');

interface ServerStore extends AppStatePayload {
  auditLogs: { id: string; actor: string; action: string; module: string; timestamp: string }[];
  reports: { id: string; roomId: string; postId: string; reason: string; status: 'open' | 'reviewed'; createdAt: string }[];
}

function createInitialStore(): ServerStore {
  const initialGames: Record<string, GameProgress> = {};
  for (const book of BIBLE_BOOKS) {
    initialGames[book.gameId] = {
      gameId: book.gameId,
      bookId: book.bookId,
      unlocked: true,
      completed: false,
      highestScore: 0,
      xpEarned: 0,
      masteryLevel: 0,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    user: {
      id: 'local_reader_01',
      displayName: 'Scholar',
      email: 'reader@bibletron.app',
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
    bookmarks: [
      {
        id: 'bm_init_1',
        bookId: 'JHN',
        bookName: 'John',
        chapter: 3,
        verse: 16,
        reference: 'John 3:16',
        text: 'For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.',
        createdAt: new Date().toISOString(),
      },
    ],
    highlights: [
      {
        id: 'hl_init_1',
        bookId: 'PSA',
        chapter: 23,
        verse: 1,
        color: 'gold',
        createdAt: new Date().toISOString(),
      },
    ],
    journalEntries: [
      {
        id: 'jrn_init_1',
        title: 'Reflection on Shepherd Imagery in Psalm 23',
        content: 'Notice how Psalm 23 shifts from speaking about God in the third person ("He leads me") to speaking directly to God in verse 4 ("for You are with me"). Even in dark valleys, presence replaces fear.',
        attachedVerse: {
          reference: 'Psalm 23:4',
          text: 'Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.',
          bookId: 'PSA',
          chapter: 23,
          verse: 4,
        },
        tags: ['Psalms', 'Comfort', 'Devotion'],
        entryType: 'Reflection',
        isPrivate: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ],
    savedPrayers: [],
    meditationHistory: [
      {
        id: 'med_init_1',
        mode: 'Stillness',
        scriptureRef: 'Psalm 23:1–3',
        durationMinutes: 10,
        ambience: 'Quiet Sanctuary',
        takeaway: 'Practiced slowing down before beginning morning study.',
        completedAt: new Date().toISOString(),
      },
    ],
    quizHistory: [],
    gameProgress: initialGames,
    completedLessons: [],
    completedMissions: [],
    conversations: [],
    fellowshipRooms: INITIAL_FELLOWSHIP_ROOMS,
    bc: createInitialBCState(),
    auditLogs: [
      {
        id: 'audit_1',
        actor: 'System',
        action: 'Published daily 20-question verified quiz bank',
        module: 'Quiz Management',
        timestamp: new Date().toISOString(),
      },
      {
        id: 'audit_2',
        actor: 'System',
        action: 'Initialized 66-book game registry and Bible library',
        module: 'Bible Content',
        timestamp: new Date().toISOString(),
      },
    ],
    reports: [],
  };
}

const LEGACY_FAKE_USER_IDS = new Set([
  'member_hannah',
  'member_daniel',
  'member_naomi',
  'member_samuel',
  'member_esther_w',
]);

const LEGACY_FAKE_NAMES = new Set([
  'Hannah M.',
  'Daniel K.',
  'Naomi R.',
  'Samuel O.',
  'Esther W.',
]);

const LEGACY_FAKE_MESSAGE_IDS = new Set([
  'bc_m_101',
  'bc_m_102',
  'bc_m_201',
  'bc_m_301',
  'bc_gm_1',
  'bc_gm_2',
  'bc_gm_poll_1',
  'bc_gm_poll_2',
]);

const LEGACY_FAKE_CONV_IDS = new Set(['bc_conv_2', 'bc_conv_3']);
const LEGACY_FAKE_POST_IDS = new Set(['bc_post_1', 'bc_post_2', 'bc_post_3']);
const LEGACY_FAKE_CALL_IDS = new Set(['bc_call_live_1', 'bc_call_hist_1']);
const LEGACY_FAKE_EVENT_IDS = new Set(['bc_evt_1', 'bc_evt_2', 'bc_evt_3']);
const LEGACY_FAKE_NOTIF_IDS = new Set(['bc_n_1', 'bc_n_2', 'bc_n_3']);

function sanitizeBCState(rawBc: ServerStore['bc']): { bc: ServerStore['bc']; changed: boolean } {
  const defaultBC = createInitialBCState();
  const base =
    rawBc && Array.isArray(rawBc.conversations)
      ? { ...defaultBC, ...rawBc }
      : defaultBC;

  const cleanReactions = (reactions: Record<string, string[]> | undefined) => {
    const out: Record<string, string[]> = {};
    if (!reactions) return out;
    for (const [emoji, users] of Object.entries(reactions)) {
      const filtered = (users || []).filter((uid) => !LEGACY_FAKE_USER_IDS.has(uid));
      if (filtered.length > 0) out[emoji] = filtered;
    }
    return out;
  };

  const cleanMessages = (msgs: BCMessage[]) =>
    (msgs || [])
      .filter(
        (m) =>
          !LEGACY_FAKE_MESSAGE_IDS.has(m.id) &&
          !LEGACY_FAKE_USER_IDS.has(m.senderId) &&
          !LEGACY_FAKE_NAMES.has(m.senderName)
      )
      .map((m) => ({
        ...m,
        reactions: cleanReactions(m.reactions),
        readBy: (m.readBy || []).filter((uid) => !LEGACY_FAKE_USER_IDS.has(uid)),
        poll: m.poll
          ? {
              ...m.poll,
              options: m.poll.options.map((opt) => ({
                ...opt,
                votes: (opt.votes || []).filter((uid) => !LEGACY_FAKE_USER_IDS.has(uid)),
              })),
            }
          : undefined,
      }));

  const conversations: BCConversation[] = (base.conversations || [])
    .filter(
      (c) =>
        !LEGACY_FAKE_CONV_IDS.has(c.id) &&
        !c.participantIds?.some((pid) => LEGACY_FAKE_USER_IDS.has(pid))
    )
    .map((c) => {
      const cleanedMsgs = cleanMessages(c.messages || []);
      const isStarter = c.id === 'bc_conv_1';
      return {
        ...c,
        title: isStarter && c.title === 'Bible Study Community' ? 'Community Chat' : c.title,
        subtitle:
          isStarter && c.subtitle?.includes('Romans 8')
            ? 'Open real-time chat — all messages are shared with everyone'
            : c.subtitle,
        participantIds: (c.participantIds || []).filter((pid) => !LEGACY_FAKE_USER_IDS.has(pid)),
        participantNames: (c.participantNames || []).filter((n) => !LEGACY_FAKE_NAMES.has(n)),
        messages: cleanedMsgs,
      };
    });

  if (conversations.length === 0) {
    conversations.push(...defaultBC.conversations);
  }

  const groups = (base.groups || [])
    .filter((g) => !(g.id === 'bc_grp_youth' && cleanMessages(g.messages || []).length === 0))
    .map((g) => ({
      ...g,
      ownerId: LEGACY_FAKE_USER_IDS.has(g.ownerId) ? '' : g.ownerId,
      pinnedAnnouncement:
        g.id === 'bc_grp_romans' && g.pinnedAnnouncement?.includes('Thursday Live Room')
          ? 'Open study room for Romans — post a real message, Scripture card, or group poll.'
          : g.pinnedAnnouncement,
      members: (g.members || []).filter(
        (m) => !LEGACY_FAKE_USER_IDS.has(m.userId) && !LEGACY_FAKE_NAMES.has(m.name)
      ),
      messages: cleanMessages(g.messages || []),
    }));

  const posts = (base.posts || [])
    .filter(
      (p) =>
        !LEGACY_FAKE_POST_IDS.has(p.id) &&
        !LEGACY_FAKE_USER_IDS.has(p.authorId) &&
        !LEGACY_FAKE_NAMES.has(p.authorName)
    )
    .map((p) => ({
      ...p,
      reactions: cleanReactions(p.reactions),
      comments: (p.comments || []).filter(
        (cm) => !LEGACY_FAKE_USER_IDS.has(cm.authorId) && !LEGACY_FAKE_NAMES.has(cm.authorName)
      ),
      poll: p.poll
        ? {
            ...p.poll,
            options: p.poll.options.map((opt) => ({
              ...opt,
              votes: (opt.votes || []).filter((uid) => !LEGACY_FAKE_USER_IDS.has(uid)),
            })),
          }
        : undefined,
    }));

  const calls = (base.calls || []).filter(
    (c) =>
      !LEGACY_FAKE_CALL_IDS.has(c.id) &&
      !LEGACY_FAKE_USER_IDS.has(c.hostId) &&
      !LEGACY_FAKE_NAMES.has(c.hostName) &&
      c.title !== 'Thursday Evening Live Bible Study · Romans 8' &&
      c.title !== 'Prayer Partners Voice Gathering'
  );

  const events = (base.events || []).filter(
    (e) => !LEGACY_FAKE_EVENT_IDS.has(e.id) && !LEGACY_FAKE_NAMES.has(e.hostName)
  );

  const notifications = (base.notifications || []).filter(
    (n) => !LEGACY_FAKE_NOTIF_IDS.has(n.id)
  );

  const profile = {
    ...base.profile,
    followingIds: (base.profile?.followingIds || []).filter((id) => !LEGACY_FAKE_USER_IDS.has(id)),
    followersCount:
      base.profile?.followersCount === 14 &&
      (base.profile?.followingIds || []).some((id) => LEGACY_FAKE_USER_IDS.has(id))
        ? 0
        : base.profile?.followersCount ?? 0,
  };

  const sanitized: ServerStore['bc'] = {
    ...base,
    profile,
    conversations,
    groups,
    posts,
    calls,
    events,
    notifications,
  };

  const changed = JSON.stringify(sanitized) !== JSON.stringify(rawBc);
  return { bc: sanitized, changed };
}

function loadStore(): ServerStore {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as ServerStore;
      if (parsed && parsed.user && parsed.gameProgress) {
        const { bc: hydratedBC, changed } = sanitizeBCState(parsed.bc);
        const nextStore: ServerStore = {
          ...parsed,
          completedMissions: Array.isArray(parsed.completedMissions) ? parsed.completedMissions : [],
          bc: hydratedBC,
        };
        if (changed) {
          try {
            fs.writeFileSync(STORE_PATH, JSON.stringify(nextStore, null, 2), 'utf-8');
          } catch {
            // ignore initial cleanup write failure
          }
        }
        return nextStore;
      }
    }
  } catch (err) {
    console.warn('Could not load existing store, creating fresh state:', err);
  }
  return createInitialStore();
}

let store: ServerStore = loadStore();

function saveStore() {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.warn('Failed to persist store to disk:', err);
  }
}

const chapterCache = new Map<string, BibleVerse[]>();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function extractLocalKnowledgeContext(bookId?: string, chapter?: number, query?: string): string {
  const parts: string[] = [];
  if (bookId && BOOK_MAP[bookId]) {
    const b = BOOK_MAP[bookId];
    parts.push(
      `Book Metadata: ${b.name} (${b.testament.toUpperCase()} Testament, ${b.category}, ${b.chapterCount} chapters). Era: ${b.era}. Author: ${b.author}. Summary: ${b.description} Historical context: ${b.historicalBackground} Key themes: ${b.mainThemes.join(', ')}.`
    );
    if (chapter) {
      const localVerses = getBuiltinChapter(bookId, b.name, chapter, 'WEB');
      if (localVerses && localVerses.length > 0) {
        parts.push(
          `Verified Passage Text (${b.name} ${chapter}): ` +
            localVerses.map((v) => `[${v.verse}] ${v.text}`).join(' ')
        );
      }
    }
  }
  if (query) {
    const qLower = query.toLowerCase();
    const hits = searchBuiltinScripture(query, 'WEB').slice(0, 5);
    if (hits.length > 0) {
      parts.push(
        'Related Verified Verses: ' +
          hits.map((h) => `${h.reference}: "${h.text}"`).join(' | ')
      );
    }
    const matchingCourses = ACADEMY_COURSES.filter(
      (c) =>
        c.title.toLowerCase().includes(qLower) ||
        c.description.toLowerCase().includes(qLower) ||
        c.lessons.some((l) => l.title.toLowerCase().includes(qLower))
    ).slice(0, 2);
    if (matchingCourses.length > 0) {
      parts.push(
        'Approved BIBLETRON Academy Resources: ' +
          matchingCourses
            .map((c) => `${c.title} (${c.level}): ${c.description}`)
            .join(' | ')
      );
    }
    const matchingPeriods = TIMELINE_PERIODS.filter(
      (t) =>
        t.title.toLowerCase().includes(qLower) ||
        t.summary.toLowerCase().includes(qLower) ||
        t.keyPeople.some((p) => qLower.includes(p.toLowerCase()))
    ).slice(0, 2);
    if (matchingPeriods.length > 0) {
      parts.push(
        'Approved Biblical Timeline Resources: ' +
          matchingPeriods.map((t) => `${t.title} (${t.dateRange}): ${t.summary}`).join(' | ')
      );
    }
    const matchingLocations = BIBLE_WORLD_LOCATIONS.filter(
      (loc) =>
        qLower.includes(loc.name.toLowerCase()) ||
        loc.summary.toLowerCase().includes(qLower)
    ).slice(0, 2);
    if (matchingLocations.length > 0) {
      parts.push(
        'Approved Bible World Historical Geography: ' +
          matchingLocations
            .map((loc) => `${loc.name} (${loc.region}, ${loc.era}): ${loc.historicalContext}`)
            .join(' | ')
      );
    }
  }
  return parts.join('\n\n');
}

function safeParseGeminiJson<T>(rawText: string | undefined, fallback: T): T {
  if (!rawText || typeof rawText !== 'string') return fallback;
  let cleaned = rawText.replace(/^\uFEFF/, '').trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch?.[1]) {
    cleaned = fenceMatch[1].trim();
  }
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const objStart = cleaned.indexOf('{');
    const arrStart = cleaned.indexOf('[');
    const startIdx =
      objStart === -1 ? arrStart : arrStart === -1 ? objStart : Math.min(objStart, arrStart);
    if (startIdx >= 0) {
      const openChar = cleaned[startIdx];
      const closeChar = openChar === '{' ? '}' : ']';
      const endIdx = cleaned.lastIndexOf(closeChar);
      if (endIdx > startIdx) {
        try {
          return JSON.parse(cleaned.slice(startIdx, endIdx + 1)) as T;
        } catch {
          return fallback;
        }
      }
    }
    return fallback;
  }
}

async function fetchChapterFromExternal(
  bookName: string,
  bookId: string,
  chapter: number,
  translation: TranslationId
): Promise<BibleVerse[] | null> {
  const apiTranslation = translation === 'KJV' ? 'kjv' : translation === 'BBE' ? 'bbe' : 'web';
  const queryRef = encodeURIComponent(`${bookName} ${chapter}`);
  const url = `https://bible-api.com/${queryRef}?translation=${apiTranslation}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const resp = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!resp.ok) return null;
    const raw = (await resp.text()).replace(/^\uFEFF/, '').trim();
    if (!raw || raw.startsWith('<')) return null;
    const data = safeParseGeminiJson<{
      verses?: { verse: number; text: string }[];
    } | null>(raw, null);
    if (!data?.verses || data.verses.length === 0) return null;
    return data.verses.map((v) => ({
      translationId: translation,
      bookId,
      bookName,
      chapter,
      verse: v.verse,
      text: v.text.replace(/\s+/g, ' ').trim(),
      reference: `${bookName} ${chapter}:${v.verse}`,
    }));
  } catch {
    clearTimeout(timer);
    return null;
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '4mb' }));

  // Real-time WebSocket hub for BC (Bible Community)
  const bcWss = new WebSocketServer({ noServer: true });
  const activeBCClients = new Map<WebSocket, { userId: string; displayName: string }>();

  const broadcastBC = (type: string, payload: unknown) => {
    const packet = JSON.stringify({ type, payload, timestamp: new Date().toISOString() });
    for (const client of bcWss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(packet);
      }
    }
  };

  bcWss.on('connection', (ws) => {
    activeBCClients.set(ws, {
      userId: store.user.id,
      displayName: store.user.displayName,
    });
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'bc:sync',
          payload: { reason: 'connected', bc: store.bc },
          timestamp: new Date().toISOString(),
        })
      );
    }
    broadcastBC('bc:presence', { onlineCount: bcWss.clients.size });

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { type?: string; payload?: Record<string, unknown> };
        if (msg.type === 'bc:typing' && msg.payload) {
          broadcastBC('bc:typing', {
            conversationId: msg.payload.conversationId,
            senderName: msg.payload.senderName || store.user.displayName,
            senderId: msg.payload.senderId || store.user.id,
            isTyping: Boolean(msg.payload.isTyping),
          });
        }
      } catch {
        // ignore malformed websocket message
      }
    });

    ws.on('close', () => {
      activeBCClients.delete(ws);
      broadcastBC('bc:presence', { onlineCount: bcWss.clients.size });
    });
  });

  httpServer.on('upgrade', (req, socket, head) => {
    if (req.url && req.url.startsWith('/ws/bc')) {
      bcWss.handleUpgrade(req, socket, head, (ws) => {
        bcWss.emit('connection', ws, req);
      });
    }
  });

  // Health
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(getGeminiClient()), bcClients: bcWss.clients.size });
  });

  // Full App State Hydration
  app.get('/api/state', (_req: Request, res: Response) => {
    try {
      const payload: AppStatePayload = {
        user: store.user,
        completedChapters: store.completedChapters,
        bookmarks: store.bookmarks,
        highlights: store.highlights,
        journalEntries: store.journalEntries,
        savedPrayers: store.savedPrayers,
        meditationHistory: store.meditationHistory,
        quizHistory: store.quizHistory,
        gameProgress: store.gameProgress,
        completedLessons: store.completedLessons,
        completedMissions: store.completedMissions || [],
        conversations: store.conversations,
        fellowshipRooms: store.fellowshipRooms,
        bc: store.bc,
      };
      res.json(payload);
    } catch (err) {
      console.error('Error in /api/state:', err);
      const fresh = createInitialStore();
      res.json({
        user: fresh.user,
        completedChapters: fresh.completedChapters,
        bookmarks: fresh.bookmarks,
        highlights: fresh.highlights,
        journalEntries: fresh.journalEntries,
        savedPrayers: fresh.savedPrayers,
        meditationHistory: fresh.meditationHistory,
        quizHistory: fresh.quizHistory,
        gameProgress: fresh.gameProgress,
        completedLessons: fresh.completedLessons,
        completedMissions: fresh.completedMissions,
        conversations: fresh.conversations,
        fellowshipRooms: fresh.fellowshipRooms,
        bc: fresh.bc,
      });
    }
  });

  // User onboarding & preferences
  app.post('/api/user/onboarding', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const prefs = body.preferences ?? {};
    const displayName = body.displayName || prefs.displayName;
    const email = body.email || prefs.email;
    const theme = body.theme || prefs.theme;
    const readingLevel = body.readingLevel || prefs.readingLevel;
    const translation = body.translation || prefs.translation;
    const interests = body.interests || prefs.interests;
    const fontSize = body.fontSize ?? prefs.fontSize;
    const dailyReminder = body.dailyReminder ?? prefs.dailyReminder;
    const reminderTime = body.reminderTime || prefs.reminderTime;

    store.user = {
      ...store.user,
      displayName: typeof displayName === 'string' && displayName.trim() ? displayName.trim() : store.user.displayName,
      email: typeof email === 'string' && email.trim() ? email.trim() : store.user.email,
      onboarded: true,
      preferences: {
        ...store.user.preferences,
        translation: translation || store.user.preferences.translation,
        readingLevel: readingLevel || store.user.preferences.readingLevel,
        interests: Array.isArray(interests) ? interests : store.user.preferences.interests,
        theme: theme || store.user.preferences.theme,
        fontSize: typeof fontSize === 'number' ? fontSize : store.user.preferences.fontSize,
        dailyReminder: typeof dailyReminder === 'boolean' ? dailyReminder : store.user.preferences.dailyReminder,
        reminderTime: reminderTime || store.user.preferences.reminderTime,
      },
    };
    saveStore();
    res.json({ user: store.user });
  });

  app.post('/api/user/preferences', (req: Request, res: Response) => {
    const patch = req.body ?? {};
    store.user.preferences = {
      ...store.user.preferences,
      ...patch,
    };
    if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
      store.user.displayName = patch.displayName.trim();
    }
    saveStore();
    res.json({ user: store.user });
  });

  app.get('/api/user/export', (_req: Request, res: Response) => {
    res.json({
      exportedAt: new Date().toISOString(),
      user: store.user,
      completedChapters: store.completedChapters,
      bookmarks: store.bookmarks,
      highlights: store.highlights,
      journalEntries: store.journalEntries,
      savedPrayers: store.savedPrayers,
      meditationHistory: store.meditationHistory,
      quizHistory: store.quizHistory,
      gameProgress: store.gameProgress,
      completedLessons: store.completedLessons,
    });
  });

  app.post('/api/user/reset', (_req: Request, res: Response) => {
    store = createInitialStore();
    saveStore();
    res.json({ ok: true });
  });

  // Bible Library & Reader Routes
  app.get('/api/bible/books', (_req: Request, res: Response) => {
    res.json({ books: BIBLE_BOOKS });
  });

  app.get('/api/bible/search', async (req: Request, res: Response) => {
    const q = String(req.query.q || '').trim();
    const translation = (String(req.query.translation || store.user.preferences.translation) as TranslationId) || 'KJV';
    if (!q) {
      return res.json({ results: [], aiMatches: [] });
    }

    // 1. Direct book / reference match
    const refMatch = q.match(/^(\d?\s?[a-zA-Z]+)\s+(\d+)(?::(\d+))?$/);
    if (refMatch) {
      const bookQuery = refMatch[1].trim().toLowerCase();
      const chap = Math.max(1, Number(refMatch[2]));
      const verseNum = refMatch[3] ? Number(refMatch[3]) : undefined;
      const matchedBook = BIBLE_BOOKS.find(
        (b) => b.name.toLowerCase() === bookQuery || b.name.toLowerCase().startsWith(bookQuery) || b.bookId.toLowerCase() === bookQuery
      );
      if (matchedBook && chap <= matchedBook.chapterCount) {
        const local = getBuiltinChapter(matchedBook.bookId, matchedBook.name, chap, translation);
        const verses = local || (await fetchChapterFromExternal(matchedBook.name, matchedBook.bookId, chap, translation));
        if (verses) {
          const filtered = verseNum ? verses.filter((v) => v.verse === verseNum) : verses.slice(0, 6);
          if (filtered.length > 0) {
            return res.json({ results: filtered, aiMatches: [] });
          }
        }
      }
    }

    // 2. Local scripture keyword search
    const localResults = searchBuiltinScripture(q, translation);

    // 3. Natural-language topic search via Gemini if query looks like a question or local hits are sparse
    let aiMatches: { reference: string; bookId: string; bookName: string; chapter: number; verse: number; summary: string }[] = [];
    const looksNatural = q.includes('?') || q.split(/\s+/).length >= 3 || localResults.length === 0;
    const ai = getGeminiClient();

    if (looksNatural && ai) {
      try {
        const validBookList = BIBLE_BOOKS.map((b) => `${b.bookId}:${b.name}`).join(', ');
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: `Find up to 4 real, accurately verified Bible passages matching this search query: "${q}". Valid bookIds: ${validBookList}. Never invent references.`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  bookId: { type: Type.STRING },
                  bookName: { type: Type.STRING },
                  chapter: { type: Type.INTEGER },
                  verse: { type: Type.INTEGER },
                  reference: { type: Type.STRING },
                  summary: { type: Type.STRING },
                },
                required: ['bookId', 'bookName', 'chapter', 'verse', 'reference', 'summary'],
              },
            },
          },
        });
        const parsed = safeParseGeminiJson<typeof aiMatches>(resp.text, []);
        if (Array.isArray(parsed)) {
          aiMatches = parsed.filter((item) => BOOK_MAP[item.bookId]);
        }
      } catch (err) {
        console.warn('AI semantic search skipped:', err);
      }
    }

    res.json({ results: localResults, aiMatches });
  });

  app.get('/api/bible/:bookId/:chapter', async (req: Request, res: Response) => {
    const bookId = String(req.params.bookId || '').toUpperCase();
    const chapter = Math.max(1, Number(req.params.chapter || 1));
    const translation = (String(req.query.translation || store.user.preferences.translation || 'KJV') as TranslationId);

    const book = BOOK_MAP[bookId];
    if (!book) {
      return res.status(404).json({ error: 'Book not found in 66-book library.' });
    }
    if (chapter > book.chapterCount) {
      return res.status(400).json({ error: `${book.name} has ${book.chapterCount} chapters.` });
    }

    const cacheKey = `${translation}:${bookId}:${chapter}`;
    if (chapterCache.has(cacheKey)) {
      store.user.lastRead = { bookId, chapter };
      saveStore();
      return res.json({
        book,
        chapter,
        translation,
        verses: chapterCache.get(cacheKey),
        source: 'local',
      });
    }

    // Try live public-domain Bible API first for full chapter completeness, fallback to built-in corpus
    const liveVerses = await fetchChapterFromExternal(book.name, bookId, chapter, translation);
    if (liveVerses && liveVerses.length > 0) {
      chapterCache.set(cacheKey, liveVerses);
      store.user.lastRead = { bookId, chapter };
      saveStore();
      return res.json({ book, chapter, translation, verses: liveVerses, source: 'live' });
    }

    const builtin = getBuiltinChapter(bookId, book.name, chapter, translation);
    if (builtin) {
      store.user.lastRead = { bookId, chapter };
      saveStore();
      return res.json({ book, chapter, translation, verses: builtin, source: 'local' });
    }

    return res.status(503).json({
      error: `${book.name} ${chapter} could not be fetched while offline. Try Genesis 1, Exodus 14, Psalm 23, Proverbs 3, Isaiah 40, Matthew 5–6, John 1 & 3, Romans 5 & 8, 1 Corinthians 13, Philippians 4, James 1, 1 John 4, or Revelation 21 which are stored locally.`,
    });
  });

  // Reading progress, bookmarks, highlights
  app.get('/api/reading/progress', (_req: Request, res: Response) => {
    res.json({
      completedChapters: store.completedChapters,
      statistics: store.user.statistics,
      lastRead: store.user.lastRead,
    });
  });

  app.post('/api/reading/progress', (req: Request, res: Response) => {
    const { bookId, chapter, completed } = req.body ?? {};
    const key = `${String(bookId).toUpperCase()}:${Number(chapter)}`;
    if (!BOOK_MAP[String(bookId).toUpperCase()]) {
      return res.status(400).json({ error: 'Invalid bookId' });
    }
    if (completed && !store.completedChapters.includes(key)) {
      store.completedChapters.push(key);
    } else if (!completed) {
      store.completedChapters = store.completedChapters.filter((k) => k !== key);
    }
    const uniqueBooks = new Set(store.completedChapters.map((k) => k.split(':')[0]));
    store.user.statistics.chaptersCompleted = store.completedChapters.length;
    store.user.statistics.booksStarted = uniqueBooks.size;
    saveStore();
    res.json({ completedChapters: store.completedChapters, statistics: store.user.statistics });
  });

  app.post('/api/bookmarks', (req: Request, res: Response) => {
    const { bookId, bookName, chapter, verse, reference, text } = req.body ?? {};
    const existingIdx = store.bookmarks.findIndex((b) => b.reference === reference);
    if (existingIdx >= 0) {
      store.bookmarks.splice(existingIdx, 1);
    } else {
      const item: BookmarkItem = {
        id: `bm_${Date.now()}`,
        bookId,
        bookName,
        chapter,
        verse,
        reference,
        text,
        createdAt: new Date().toISOString(),
      };
      store.bookmarks.unshift(item);
    }
    saveStore();
    res.json({ bookmarks: store.bookmarks });
  });

  app.post('/api/highlights', (req: Request, res: Response) => {
    const { bookId, chapter, verse, color } = req.body ?? {};
    const idx = store.highlights.findIndex(
      (h) => h.bookId === bookId && h.chapter === chapter && h.verse === verse
    );
    if (idx >= 0) {
      if (store.highlights[idx].color === color) {
        store.highlights.splice(idx, 1);
      } else {
        store.highlights[idx].color = color;
      }
    } else {
      const item: HighlightItem = {
        id: `hl_${Date.now()}`,
        bookId,
        chapter,
        verse,
        color: color || 'gold',
        createdAt: new Date().toISOString(),
      };
      store.highlights.push(item);
    }
    saveStore();
    res.json({ highlights: store.highlights });
  });

  // BIBLETRON AI Gateway (Chat, Explain, Compare, Deep Study)
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'BIBLETRON AI requires a valid GEMINI_API_KEY configured in Settings > Secrets.',
      });
    }

    const {
      conversationId,
      question,
      mode = 'Explain',
      selectedBookId,
      selectedChapter,
      selectedVerses,
      selectedPassageText,
      translation = store.user.preferences.translation,
    } = req.body ?? {};

    if (!question || typeof question !== 'string') {
      return res.status(400).json({ error: 'Please provide a question or study request.' });
    }

    const readingLevel = store.user.preferences.readingLevel;
    const groundedContext = extractLocalKnowledgeContext(selectedBookId, selectedChapter, question);
    const validBookIds = BIBLE_BOOKS.map((b) => `${b.bookId} (${b.name})`).join(', ');

    const systemInstruction = `You are BIBLETRON AI, a scholarly yet accessible biblical study companion.
Follow these strict theological and factual safeguards:
1. Never fabricate scripture quotations or invent chapter/verse references. Only cite real books from the 66-book Bible (${validBookIds}).
2. Clearly distinguish verified Scripture text from historical/theological interpretation.
3. When Christian traditions hold differing interpretations, respectfully acknowledge multiple perspectives without claiming one view is universally accepted.
4. Identify uncertain historical claims honestly.
5. Never present AI-generated text as a direct revelation or voice of God, and never present medical, legal, or financial advice as religious certainty.
6. Adapt tone and depth to the user's reading level: "${readingLevel}".
7. Selected mode: "${mode}". Selected translation: "${translation}".`;

    const promptText = [
      selectedPassageText ? `Selected Scripture Passage:\n${selectedPassageText}` : '',
      groundedContext ? `Retrieved Knowledge Context:\n${groundedContext}` : '',
      `User Request (${mode} mode): ${question}`,
    ]
      .filter(Boolean)
      .join('\n\n');

    try {
      if (mode === 'Study') {
        const resp = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptText,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                summary: { type: Type.STRING },
                passageOverview: { type: Type.STRING },
                historicalContext: { type: Type.STRING },
                literaryStructure: { type: Type.STRING },
                importantWords: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      word: { type: Type.STRING },
                      original: { type: Type.STRING },
                      meaning: { type: Type.STRING },
                    },
                    required: ['word', 'original', 'meaning'],
                  },
                },
                interpretivePerspectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                practicalApplications: { type: Type.ARRAY, items: { type: Type.STRING } },
                furtherReading: { type: Type.ARRAY, items: { type: Type.STRING } },
                references: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      bookId: { type: Type.STRING },
                      bookName: { type: Type.STRING },
                      chapter: { type: Type.INTEGER },
                      verseStart: { type: Type.INTEGER },
                      label: { type: Type.STRING },
                    },
                    required: ['bookId', 'bookName', 'chapter', 'verseStart', 'label'],
                  },
                },
                followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                'title',
                'summary',
                'passageOverview',
                'historicalContext',
                'literaryStructure',
                'importantWords',
                'interpretivePerspectives',
                'practicalApplications',
                'furtherReading',
                'references',
                'followUpQuestions',
              ],
            },
          },
        });

        const parsed = safeParseGeminiJson<Record<string, any>>(resp.text, {});
        if (!parsed.passageOverview && !parsed.summary) {
          throw new Error('BIBLETRON AI returned an unexpected response format. Please retry.');
        }
        const refs = Array.isArray(parsed.references)
          ? parsed.references.filter((r: { bookId: string }) => BOOK_MAP[r.bookId])
          : [];

        const assistantMsg: AIMessage = {
          id: `msg_${Date.now()}_a`,
          role: 'assistant',
          mode: 'Study',
          engineMode: 'online',
          engineLabel: 'Online Mode · Full AI (Cloud)',
          content: parsed.summary || parsed.passageOverview || '',
          deepStudy: {
            passageOverview: parsed.passageOverview,
            historicalContext: parsed.historicalContext,
            literaryStructure: parsed.literaryStructure,
            importantWords: parsed.importantWords || [],
            interpretivePerspectives: parsed.interpretivePerspectives || [],
            practicalApplications: parsed.practicalApplications || [],
            furtherReading: parsed.furtherReading || [],
          },
          references: refs,
          followUpQuestions: parsed.followUpQuestions || [],
          selectedPassage: selectedPassageText,
          createdAt: new Date().toISOString(),
        };

        const conv = saveConversationTurn(conversationId, question, assistantMsg, selectedBookId, selectedChapter, selectedVerses);
        return res.json({ conversation: conv, message: assistantMsg });
      }

      const resp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction,
          thinkingConfig: {
            thinkingLevel: mode === 'Research' || mode === 'Compare' ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW,
          },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              simpleExplanation: { type: Type.STRING },
              context: { type: Type.STRING },
              deeperUnderstanding: { type: Type.STRING },
              realLifeApplication: { type: Type.STRING },
              perspectivesNote: { type: Type.STRING },
              references: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    bookId: { type: Type.STRING },
                    bookName: { type: Type.STRING },
                    chapter: { type: Type.INTEGER },
                    verseStart: { type: Type.INTEGER },
                    label: { type: Type.STRING },
                  },
                  required: ['bookId', 'bookName', 'chapter', 'verseStart', 'label'],
                },
              },
              followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'title',
              'simpleExplanation',
              'context',
              'deeperUnderstanding',
              'realLifeApplication',
              'references',
              'followUpQuestions',
            ],
          },
        },
      });

      const parsed = safeParseGeminiJson<Record<string, any>>(resp.text, {});
      if (!parsed.simpleExplanation && !parsed.title) {
        throw new Error('BIBLETRON AI returned an unexpected response format. Please retry.');
      }
      const refs = Array.isArray(parsed.references)
        ? parsed.references.filter((r: { bookId: string }) => BOOK_MAP[r.bookId])
        : [];

      const assistantMsg: AIMessage = {
        id: `msg_${Date.now()}_a`,
        role: 'assistant',
        mode: mode as AIMode,
        engineMode: 'online',
        engineLabel: 'Online Mode · Full AI (Cloud)',
        content: parsed.simpleExplanation || '',
        sections: {
          title: parsed.title,
          simpleExplanation: parsed.simpleExplanation,
          context: parsed.context,
          deeperUnderstanding: parsed.deeperUnderstanding,
          realLifeApplication: parsed.realLifeApplication,
          perspectivesNote: parsed.perspectivesNote,
        },
        references: refs,
        followUpQuestions: parsed.followUpQuestions || [],
        selectedPassage: selectedPassageText,
        createdAt: new Date().toISOString(),
      };

      const conv = saveConversationTurn(conversationId, question, assistantMsg, selectedBookId, selectedChapter, selectedVerses);
      return res.json({ conversation: conv, message: assistantMsg });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to reach BIBLETRON AI service.';
      console.error('AI error:', err);
      return res.status(502).json({ error: msg });
    }
  });

  // Prayer Room Generator & Journal
  app.post('/api/prayers/generate', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'Prayer generation requires a valid GEMINI_API_KEY configured in Settings > Secrets.',
      });
    }

    const { category = 'Wisdom', description = '', desiredLength = 'medium', scriptureRef = '' } = req.body ?? {};
    const validBooks = BIBLE_BOOKS.map((b) => `${b.bookId}:${b.name}`).join(', ');

    try {
      const resp = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Compose a thoughtful, reverent personal prayer.
Category: ${category}
Desired length: ${desiredLength}
User context: ${description || 'None provided'}
Optional scripture reference: ${scriptureRef || 'Choose 1-2 fitting real verses'}
Valid books: ${validBooks}

Safeguards:
- Do NOT claim this prayer guarantees a specific outcome.
- Do NOT claim to know God's specific hidden decision for the user's situation.
- Never fabricate scripture verses or references.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              prayer: { type: Type.STRING },
              reflection: { type: Type.STRING },
              supportingVerses: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    bookId: { type: Type.STRING },
                    bookName: { type: Type.STRING },
                    chapter: { type: Type.INTEGER },
                    verseStart: { type: Type.INTEGER },
                    label: { type: Type.STRING },
                  },
                  required: ['bookId', 'bookName', 'chapter', 'verseStart', 'label'],
                },
              },
            },
            required: ['title', 'prayer', 'reflection', 'supportingVerses'],
          },
        },
      });

      const parsed = safeParseGeminiJson<Record<string, any>>(resp.text, {});
      if (!parsed.prayer && !parsed.title) {
        throw new Error('Prayer service returned an unexpected response format. Please retry.');
      }
      const entry: PrayerEntry = {
        id: `pry_${Date.now()}`,
        category: category as PrayerCategory,
        title: parsed.title,
        prayer: parsed.prayer,
        reflection: parsed.reflection,
        supportingVerses: Array.isArray(parsed.supportingVerses)
          ? parsed.supportingVerses.filter((v: { bookId: string }) => BOOK_MAP[v.bookId])
          : [],
        isPrivate: true,
        createdAt: new Date().toISOString(),
      };

      res.json({ prayer: entry });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Prayer generation failed.';
      res.status(502).json({ error: msg });
    }
  });

  app.post('/api/prayers', (req: Request, res: Response) => {
    const prayer = req.body as PrayerEntry;
    if (!prayer || !prayer.title || !prayer.prayer) {
      return res.status(400).json({ error: 'Invalid prayer payload.' });
    }
    const saved: PrayerEntry = {
      ...prayer,
      id: prayer.id || `pry_${Date.now()}`,
      isPrivate: true,
      createdAt: prayer.createdAt || new Date().toISOString(),
    };
    store.savedPrayers.unshift(saved);
    saveStore();
    res.json({ savedPrayers: store.savedPrayers });
  });

  app.patch('/api/prayers/:id', (req: Request, res: Response) => {
    const id = req.params.id;
    const { personalNote } = req.body ?? {};
    const target = store.savedPrayers.find((p) => p.id === id);
    if (!target) return res.status(404).json({ error: 'Prayer not found.' });
    target.personalNote = typeof personalNote === 'string' ? personalNote : target.personalNote;
    saveStore();
    res.json({ savedPrayers: store.savedPrayers });
  });

  app.delete('/api/prayers/:id', (req: Request, res: Response) => {
    store.savedPrayers = store.savedPrayers.filter((p) => p.id !== req.params.id);
    saveStore();
    res.json({ savedPrayers: store.savedPrayers });
  });

  // Meditation Session Completion
  app.post('/api/meditation/complete', (req: Request, res: Response) => {
    const { mode, scriptureRef, durationMinutes, ambience, takeaway } = req.body ?? {};
    const record: MeditationSessionRecord = {
      id: `med_${Date.now()}`,
      mode,
      scriptureRef,
      durationMinutes: Number(durationMinutes || 5),
      ambience: ambience || 'Quiet Sanctuary',
      takeaway: takeaway || '',
      completedAt: new Date().toISOString(),
    };
    store.meditationHistory.unshift(record);
    store.user.statistics.meditationMinutes += record.durationMinutes;

    if (takeaway && typeof takeaway === 'string' && takeaway.trim()) {
      const entry: JournalEntry = {
        id: `jrn_${Date.now()}`,
        title: `Meditation Takeaway · ${mode}`,
        content: takeaway.trim(),
        tags: ['Meditation', mode],
        entryType: 'Meditation',
        isPrivate: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      store.journalEntries.unshift(entry);
    }
    saveStore();
    res.json({
      meditationHistory: store.meditationHistory,
      journalEntries: store.journalEntries,
      statistics: store.user.statistics,
    });
  });

  // Daily Quiz Engine (No answer leakage before submission)
  app.get('/api/quiz/today', (_req: Request, res: Response) => {
    const today = getTodayDateString();
    const quizId = `daily_${today}`;
    const existing = store.quizHistory.find((a) => a.quizId === quizId);

    const clientQuestions: QuizQuestionClient[] = QUIZ_QUESTION_BANK.slice(0, 20).map((q) => ({
      id: q.id,
      type: q.type,
      difficulty: q.difficulty,
      points: q.points,
      topic: q.topic,
      prompt: q.prompt,
      options: q.options,
      referenceHint: q.referenceHint,
    }));

    res.json({
      quizId,
      date: today,
      totalQuestions: clientQuestions.length,
      alreadyCompleted: Boolean(existing),
      previousAttempt: existing || null,
      questions: clientQuestions,
    });
  });

  app.post('/api/quiz/submit', (req: Request, res: Response) => {
    const { answers } = req.body ?? {};
    const today = getTodayDateString();
    const quizId = `daily_${today}`;
    const existing = store.quizHistory.find((a) => a.quizId === quizId);

    if (!answers || typeof answers !== 'object') {
      return res.status(400).json({ error: 'Answers object is required.' });
    }

    const questions = QUIZ_QUESTION_BANK.slice(0, 20);
    let score = 0;
    let maxScore = 0;
    let correctCount = 0;

    const breakdown = questions.map((q) => {
      maxScore += q.points;
      const selectedIndex = typeof answers[q.id] === 'number' ? answers[q.id] : -1;
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) {
        score += q.points;
        correctCount += 1;
      }
      return {
        questionId: q.id,
        prompt: q.prompt,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        pointsEarned: isCorrect ? q.points : 0,
        explanation: q.explanation,
        scriptureReference: q.scriptureReference,
      };
    });

    if (!existing) {
      const summary: QuizAttemptSummary = {
        quizId,
        date: today,
        score,
        maxScore,
        correctCount,
        totalQuestions: questions.length,
        submittedAt: new Date().toISOString(),
      };
      store.quizHistory.unshift(summary);
      store.user.statistics.quizPoints += score;
      store.user.statistics.currentStreak = Math.max(1, store.user.statistics.currentStreak);
      saveStore();
    }

    res.json({
      quizId,
      date: today,
      totalQuestions: questions.length,
      correctCount,
      score,
      maxScore,
      alreadySubmitted: Boolean(existing),
      breakdown,
      quizHistory: store.quizHistory,
      statistics: store.user.statistics,
    });
  });

  // 66-Book Bible Games API
  app.get('/api/games', (_req: Request, res: Response) => {
    const games = BIBLE_BOOKS.map((b) => ({
      gameId: b.gameId,
      bookId: b.bookId,
      bookName: b.name,
      testament: b.testament,
      category: b.category,
      bookNumber: b.bookNumber,
      title: b.gameTitle,
      template: b.gameTemplate,
      progress: store.gameProgress[b.gameId],
    }));
    res.json({ games });
  });

  app.get('/api/games/:bookId', (req: Request, res: Response) => {
    const bookId = String(req.params.bookId || '').toUpperCase();
    if (!BOOK_MAP[bookId]) {
      return res.status(404).json({ error: 'Book game not found.' });
    }
    const detail = getGameDetailForBook(bookId);
    res.json({
      game: detail,
      progress: store.gameProgress[detail.gameId],
    });
  });

  app.post('/api/games/:bookId/complete', (req: Request, res: Response) => {
    const bookId = String(req.params.bookId || '').toUpperCase();
    const book = BOOK_MAP[bookId];
    if (!book) return res.status(404).json({ error: 'Book not found.' });

    const { answers } = req.body ?? {};
    const detail = getGameDetailForBook(bookId);

    // Server-side answer verification
    let correct = 0;
    detail.challenges.forEach((ch) => {
      const userAns = answers?.[ch.id];
      if (userAns === ch.correctAnswer) {
        correct += 1;
      }
    });

    const total = detail.challenges.length;
    const score = Math.round((correct / total) * 100);
    const xpEarned = correct * 50 + (score === 100 ? 50 : 0);
    const prev = store.gameProgress[detail.gameId];
    const wasCompleted = prev?.completed;

    store.gameProgress[detail.gameId] = {
      gameId: detail.gameId,
      bookId,
      unlocked: true,
      completed: correct >= Math.ceil(total * 0.66),
      highestScore: Math.max(prev?.highestScore || 0, score),
      xpEarned: Math.max(prev?.xpEarned || 0, xpEarned),
      masteryLevel: score === 100 ? 3 : score >= 66 ? 2 : 1,
      updatedAt: new Date().toISOString(),
    };

    if (!wasCompleted && store.gameProgress[detail.gameId].completed) {
      store.user.statistics.gamesCompleted += 1;
    }
    saveStore();

    res.json({
      score,
      correct,
      total,
      xpEarned,
      progress: store.gameProgress[detail.gameId],
      statistics: store.user.statistics,
    });
  });

  // Bible World Explorer, Missions & Events
  app.get('/api/explorer', (_req: Request, res: Response) => {
    res.json({ locations: BIBLICAL_LOCATIONS, timeline: TIMELINE_PERIODS });
  });

  app.get('/api/bible-world', (_req: Request, res: Response) => {
    res.json({
      locations: BIBLE_WORLD_LOCATIONS,
      characters: BIBLICAL_CHARACTERS,
      events: BIBLICAL_EVENTS,
      timeline: TIMELINE_PERIODS,
      missions: DISCOVERY_MISSIONS,
      completedMissions: store.completedMissions || [],
    });
  });

  app.post('/api/bible-world/missions/complete', (req: Request, res: Response) => {
    const { missionId, answers } = req.body ?? {};
    const mission = DISCOVERY_MISSIONS.find((m) => m.id === missionId);
    if (!mission) {
      return res.status(404).json({ error: 'Discovery mission not found.' });
    }
    let correctCount = 0;
    const breakdown = mission.clues.map((clue) => {
      const chosen = answers?.[clue.id];
      const isCorrect = chosen === clue.correctIndex;
      if (isCorrect) correctCount += 1;
      return {
        clueId: clue.id,
        isCorrect,
        correctIndex: clue.correctIndex,
        explanation: clue.explanation,
        scriptureHint: clue.scriptureHint,
      };
    });
    const passed = correctCount === mission.clues.length;
    if (passed && !store.completedMissions.includes(mission.id)) {
      store.completedMissions.push(mission.id);
      saveStore();
    }
    res.json({
      passed,
      correctCount,
      totalClues: mission.clues.length,
      achievementTitle: passed ? mission.achievementTitle : null,
      completedMissions: store.completedMissions,
      breakdown,
    });
  });

  app.post('/api/bible-world/events/complete', (req: Request, res: Response) => {
    const { eventId, selectedIndex } = req.body ?? {};
    const ev = BIBLICAL_EVENTS.find((e) => e.id === eventId);
    if (!ev) {
      return res.status(404).json({ error: 'Biblical event not found.' });
    }
    const passed = selectedIndex === ev.challenge.correctIndex;
    const achievementKey = `event_${ev.id}`;
    if (passed && !store.completedMissions.includes(achievementKey)) {
      store.completedMissions.push(achievementKey);
      saveStore();
    }
    res.json({
      passed,
      correctIndex: ev.challenge.correctIndex,
      explanation: ev.challenge.explanation,
      achievementTitle: passed ? ev.achievementTitle : null,
      completedMissions: store.completedMissions,
    });
  });

  app.get('/api/courses', (_req: Request, res: Response) => {
    res.json({ courses: ACADEMY_COURSES, completedLessons: store.completedLessons });
  });

  app.post('/api/courses/complete-lesson', (req: Request, res: Response) => {
    const { lessonId } = req.body ?? {};
    if (typeof lessonId === 'string' && !store.completedLessons.includes(lessonId)) {
      store.completedLessons.push(lessonId);
      saveStore();
    }
    res.json({ completedLessons: store.completedLessons });
  });

  app.get('/api/videos/search', (req: Request, res: Response) => {
    const q = String(req.query.q || '').toLowerCase();
    const bookId = String(req.query.bookId || '').toUpperCase();
    const filtered = EDUCATIONAL_VIDEOS.filter((v) => {
      if (bookId && v.bookId !== bookId) return false;
      if (q && !v.title.toLowerCase().includes(q) && !v.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    res.json({ videos: filtered.length > 0 ? filtered : EDUCATIONAL_VIDEOS });
  });

  // Journal CRUD
  app.post('/api/journal', (req: Request, res: Response) => {
    const { id, title, content, attachedVerse, tags, entryType } = req.body ?? {};
    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required.' });
    }
    if (id) {
      const existing = store.journalEntries.find((j) => j.id === id);
      if (existing) {
        existing.title = title;
        existing.content = content;
        existing.attachedVerse = attachedVerse;
        existing.tags = Array.isArray(tags) ? tags : existing.tags;
        existing.entryType = entryType || existing.entryType;
        existing.updatedAt = new Date().toISOString();
        saveStore();
        return res.json({ journalEntries: store.journalEntries });
      }
    }
    const entry: JournalEntry = {
      id: `jrn_${Date.now()}`,
      title,
      content,
      attachedVerse,
      tags: Array.isArray(tags) ? tags : [],
      entryType: entryType || 'Note',
      isPrivate: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    store.journalEntries.unshift(entry);
    saveStore();
    res.json({ journalEntries: store.journalEntries });
  });

  app.delete('/api/journal/:id', (req: Request, res: Response) => {
    store.journalEntries = store.journalEntries.filter((j) => j.id !== req.params.id);
    saveStore();
    res.json({ journalEntries: store.journalEntries });
  });

  // BC — Bible Community Full Platform API
  const syncBC = (reason: string) => {
    saveStore();
    broadcastBC('bc:sync', { reason, bc: store.bc });
  };

  const resolveActor = (body?: Record<string, unknown>) => {
    const rawId = typeof body?.senderId === 'string' ? body.senderId.trim().slice(0, 64) : '';
    const rawName = typeof body?.senderName === 'string' ? body.senderName.trim().slice(0, 48) : '';
    return {
      actorId: rawId || store.user.id,
      actorName: rawName || store.user.displayName,
    };
  };

  const pushRealNotification = (
    category: 'message' | 'group' | 'reply' | 'event' | 'call' | 'community',
    title: string,
    bodyText: string,
    targetTab: 'chats' | 'groups' | 'community' | 'calls' | 'events',
    targetId: string
  ) => {
    store.bc.notifications.unshift({
      id: `bc_n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      category,
      title,
      body: bodyText,
      targetTab,
      targetId,
      read: false,
      createdAt: new Date().toISOString(),
    });
    if (store.bc.notifications.length > 30) {
      store.bc.notifications = store.bc.notifications.slice(0, 30);
    }
  };

  app.get('/api/bc', (_req: Request, res: Response) => {
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/conversations', (req: Request, res: Response) => {
    const { title, type = 'group_chat', participantName, subtitle } = req.body ?? {};
    const { actorId, actorName } = resolveActor(req.body);
    const cleanTitle = typeof title === 'string' && title.trim() ? title.trim() : '';
    const cleanPeer = typeof participantName === 'string' && participantName.trim() ? participantName.trim() : cleanTitle;
    if (!cleanPeer) return res.status(400).json({ error: 'Conversation title or recipient name is required.' });
    const conv: BCConversation = {
      id: `bc_conv_${Date.now()}`,
      type: type === 'direct' ? 'direct' : 'group_chat',
      title: cleanTitle || cleanPeer,
      subtitle:
        typeof subtitle === 'string' && subtitle.trim()
          ? subtitle.trim()
          : type === 'direct'
          ? 'Shared Conversation'
          : 'Open real-time chat — all messages are shared with everyone',
      participantIds: [actorId],
      participantNames: [actorName, ...(cleanPeer !== actorName ? [cleanPeer] : [])],
      muted: false,
      archived: false,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    store.bc.conversations.unshift(conv);
    syncBC('conversation:created');
    res.json({ conversation: conv, bc: store.bc });
  });

  app.patch('/api/bc/conversations/:id', (req: Request, res: Response) => {
    const conv = store.bc.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    const { muted, archived } = req.body ?? {};
    if (typeof muted === 'boolean') conv.muted = muted;
    if (typeof archived === 'boolean') conv.archived = archived;
    syncBC('conversation:updated');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/conversations/:id/messages', (req: Request, res: Response) => {
    const conv = store.bc.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    const {
      text = '',
      type = 'text',
      scriptureReference,
      scriptureVerseText,
      mediaName,
      mediaDataUrl,
      durationSeconds,
      replyToId,
      replyToPreview,
      forwardedFrom,
    } = req.body ?? {};

    if (!text && !scriptureReference && !mediaDataUrl && !mediaName) {
      return res.status(400).json({ error: 'Message content cannot be empty.' });
    }

    let resolvedVerseText = typeof scriptureVerseText === 'string' ? scriptureVerseText : undefined;
    if (scriptureReference?.bookId && scriptureReference?.chapter && !resolvedVerseText) {
      const book = BOOK_MAP[scriptureReference.bookId];
      if (book) {
        const verses = getBuiltinChapter(book.bookId, book.name, Number(scriptureReference.chapter), store.user.preferences.translation);
        const found = verses?.find((v) => v.verse === Number(scriptureReference.verseStart || 1));
        if (found) resolvedVerseText = found.text;
      }
    }

    if (!conv.participantIds.includes(actorId)) {
      conv.participantIds.push(actorId);
    }
    if (!conv.participantNames.includes(actorName)) {
      conv.participantNames.push(actorName);
    }

    const msg: BCMessage = {
      id: `bc_m_${Date.now()}`,
      conversationId: conv.id,
      senderId: actorId,
      senderName: actorName,
      type,
      text: String(text || '').trim(),
      scriptureReference,
      scriptureVerseText: resolvedVerseText,
      mediaName,
      mediaDataUrl,
      durationSeconds,
      replyToId,
      replyToPreview,
      forwardedFrom,
      reactions: {},
      readBy: [actorId],
      createdAt: new Date().toISOString(),
    };
    conv.messages.push(msg);
    conv.updatedAt = msg.createdAt;
    pushRealNotification(
      'message',
      `New message in ${conv.title}`,
      `${actorName}: ${(msg.text || msg.scriptureReference?.label || 'Shared an update').slice(0, 80)}`,
      'chats',
      conv.id
    );
    syncBC('message:created');
    res.json({ message: msg, bc: store.bc });
  });

  app.patch('/api/bc/conversations/:id/messages/:msgId', (req: Request, res: Response) => {
    const conv = store.bc.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    const msg = conv.messages.find((m) => m.id === req.params.msgId);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });

    const { actorId } = resolveActor(req.body);
    const { text, reactionEmoji, pinned } = req.body ?? {};
    if (typeof text === 'string' && text.trim()) {
      if (msg.senderId !== actorId && msg.senderId !== store.user.id) {
        return res.status(403).json({ error: 'You can only edit your own messages.' });
      }
      msg.text = text.trim();
      msg.editedAt = new Date().toISOString();
    }
    if (typeof reactionEmoji === 'string' && reactionEmoji) {
      const list = msg.reactions[reactionEmoji] || [];
      if (list.includes(actorId)) {
        msg.reactions[reactionEmoji] = list.filter((u) => u !== actorId);
      } else {
        msg.reactions[reactionEmoji] = [...list, actorId];
      }
    }
    if (typeof pinned === 'boolean') {
      msg.pinned = pinned;
    }
    syncBC('message:updated');
    res.json({ bc: store.bc });
  });

  app.delete('/api/bc/conversations/:id/messages/:msgId', (req: Request, res: Response) => {
    const conv = store.bc.conversations.find((c) => c.id === req.params.id);
    if (!conv) return res.status(404).json({ error: 'Conversation not found.' });
    const msg = conv.messages.find((m) => m.id === req.params.msgId);
    if (!msg) return res.status(404).json({ error: 'Message not found.' });
    const actorId =
      typeof req.query.senderId === 'string' && req.query.senderId.trim()
        ? req.query.senderId.trim()
        : resolveActor(req.body).actorId;
    if (msg.senderId !== actorId && msg.senderId !== store.user.id) {
      return res.status(403).json({ error: 'You can only unsend your own messages.' });
    }
    msg.deletedAt = new Date().toISOString();
    msg.text = 'This message was removed by the sender.';
    msg.scriptureReference = undefined;
    msg.scriptureVerseText = undefined;
    syncBC('message:deleted');
    res.json({ bc: store.bc });
  });

  // BC Groups
  app.post('/api/bc/groups', (req: Request, res: Response) => {
    const { actorId, actorName } = resolveActor(req.body);
    const {
      name,
      description,
      category = 'Bible study',
      language = 'English',
      ageAppropriateness = 'all',
      visibility = 'public',
      maxMembers = 100,
      requireApproval = false,
      rules = [],
    } = req.body ?? {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Group name is required.' });
    }
    const group: BCGroup = {
      id: `bc_grp_${Date.now()}`,
      name: String(name).trim(),
      description: String(description || 'Community Bible study & fellowship group.').trim(),
      category,
      language,
      ageAppropriateness,
      visibility,
      ownerId: actorId,
      maxMembers: Math.max(5, Math.min(5000, Number(maxMembers || 100))),
      requireApproval: Boolean(requireApproval || visibility === 'private'),
      allowFileSharing: ageAppropriateness !== 'youth',
      inviteCode: `BC-${Math.random().toString(36).slice(2, 7).toUpperCase()}`,
      rules:
        Array.isArray(rules) && rules.length > 0
          ? rules
          : ['Speak with grace and keep discussions respectful.'],
      members: [
        {
          userId: actorId,
          name: actorName,
          role: 'Owner',
          status: 'active',
          joinedAt: new Date().toISOString(),
        },
      ],
      messages: [],
      createdAt: new Date().toISOString(),
    };
    store.bc.groups.unshift(group);
    syncBC('group:created');
    res.json({ group, bc: store.bc });
  });

  app.post('/api/bc/groups/:id/join', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    const existing = grp.members.find((m) => m.userId === actorId);
    if (existing) return res.json({ bc: store.bc });
    const activeCount = grp.members.filter((m) => m.status === 'active').length;
    if (activeCount >= grp.maxMembers) {
      return res.status(400).json({ error: `This group has reached its capacity of ${grp.maxMembers} members.` });
    }
    const status = grp.requireApproval || grp.visibility === 'private' ? 'pending' : 'active';
    grp.members.push({
      userId: actorId,
      name: actorName,
      role: grp.members.length === 0 && !grp.ownerId ? 'Owner' : 'Member',
      status,
      joinedAt: new Date().toISOString(),
    });
    if (!grp.ownerId && status === 'active') grp.ownerId = actorId;
    syncBC('group:join');
    res.json({ status, bc: store.bc });
  });

  app.post('/api/bc/groups/:id/leave', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const { actorId } = resolveActor(req.body);
    grp.members = grp.members.filter((m) => m.userId !== actorId);
    syncBC('group:leave');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/groups/:id/members/:userId', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const { actorId } = resolveActor(req.body);
    const actor = grp.members.find((m) => m.userId === actorId);
    if (!actor || (actor.role !== 'Owner' && actor.role !== 'Admin' && actor.role !== 'Moderator')) {
      return res.status(403).json({ error: 'Owner, Admin, or Moderator permission required.' });
    }
    const target = grp.members.find((m) => m.userId === req.params.userId);
    if (!target) return res.status(404).json({ error: 'Member not found.' });
    const { action, role } = req.body ?? {};
    if (action === 'approve') target.status = 'active';
    if (action === 'decline' || action === 'remove') {
      grp.members = grp.members.filter((m) => m.userId !== req.params.userId);
    }
    if (action === 'role' && role && (actor.role === 'Owner' || actor.role === 'Admin')) {
      target.role = role;
    }
    syncBC('group:member:updated');
    res.json({ bc: store.bc });
  });

  app.patch('/api/bc/groups/:id/settings', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const { pinnedAnnouncement, maxMembers, requireApproval, visibility, allowFileSharing } = req.body ?? {};
    if (typeof pinnedAnnouncement === 'string') grp.pinnedAnnouncement = pinnedAnnouncement;
    if (typeof maxMembers === 'number') grp.maxMembers = Math.max(5, maxMembers);
    if (typeof requireApproval === 'boolean') grp.requireApproval = requireApproval;
    if (visibility) grp.visibility = visibility;
    if (typeof allowFileSharing === 'boolean') grp.allowFileSharing = allowFileSharing;
    syncBC('group:settings');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/groups/:id/messages', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    const {
      text = '',
      type = 'text',
      scriptureReference,
      scriptureVerseText,
      pollQuestion,
      pollCategory = 'Study time',
      pollOptions,
      allowMultiple = false,
    } = req.body ?? {};

    if (!grp.members.some((m) => m.userId === actorId) && grp.visibility === 'public') {
      grp.members.push({
        userId: actorId,
        name: actorName,
        role: grp.members.length === 0 && !grp.ownerId ? 'Owner' : 'Member',
        status: 'active',
        joinedAt: new Date().toISOString(),
      });
      if (!grp.ownerId) grp.ownerId = actorId;
    }

    if (type === 'poll') {
      const cleanQuestion = String(pollQuestion || text || '').trim();
      const cleanOptions = Array.isArray(pollOptions)
        ? pollOptions
            .map((opt: unknown, idx: number) => ({
              id: `gp_opt_${Date.now()}_${idx}`,
              text: String(opt || '').trim(),
              votes: [] as string[],
            }))
            .filter((opt) => opt.text.length > 0)
            .slice(0, 6)
        : [];
      if (!cleanQuestion || cleanOptions.length < 2) {
        return res.status(400).json({
          error: 'Group poll requires a question and at least two options.',
        });
      }
      const allowedCategory =
        pollCategory === 'Discussion topic' || pollCategory === 'Prayer request'
          ? pollCategory
          : 'Study time';

      const msg: BCMessage = {
        id: `bc_gm_${Date.now()}`,
        conversationId: grp.id,
        senderId: actorId,
        senderName: actorName,
        type: 'poll',
        text: `${allowedCategory} poll: ${cleanQuestion}`,
        poll: {
          question: cleanQuestion,
          category: allowedCategory,
          allowMultiple: Boolean(allowMultiple),
          closed: false,
          options: cleanOptions,
        },
        reactions: {},
        readBy: [actorId],
        createdAt: new Date().toISOString(),
      };
      grp.messages.push(msg);
      pushRealNotification('group', `New poll in ${grp.name}`, `${actorName}: ${cleanQuestion}`, 'groups', grp.id);
      syncBC('group:poll:created');
      return res.json({ message: msg, bc: store.bc });
    }

    if (!String(text).trim() && !scriptureReference) {
      return res.status(400).json({ error: 'Message content cannot be empty.' });
    }
    const msg: BCMessage = {
      id: `bc_gm_${Date.now()}`,
      conversationId: grp.id,
      senderId: actorId,
      senderName: actorName,
      type,
      text: String(text || '').trim(),
      scriptureReference,
      scriptureVerseText,
      reactions: {},
      readBy: [actorId],
      createdAt: new Date().toISOString(),
    };
    grp.messages.push(msg);
    pushRealNotification('group', `New message in ${grp.name}`, `${actorName}: ${msg.text.slice(0, 80)}`, 'groups', grp.id);
    syncBC('group:message');
    res.json({ message: msg, bc: store.bc });
  });

  app.post('/api/bc/groups/:id/messages/:msgId/vote', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const msg = grp.messages.find((m) => m.id === req.params.msgId);
    if (!msg || !msg.poll) return res.status(404).json({ error: 'Group poll not found.' });
    if (msg.poll.closed) {
      return res.status(400).json({ error: 'This group poll has been closed.' });
    }
    const { actorId, actorName } = resolveActor(req.body);
    if (!grp.members.some((m) => m.userId === actorId) && grp.visibility === 'public') {
      grp.members.push({
        userId: actorId,
        name: actorName,
        role: 'Member',
        status: 'active',
        joinedAt: new Date().toISOString(),
      });
    }
    const { optionId } = req.body ?? {};
    const targetOption = msg.poll.options.find((o) => o.id === optionId);
    if (!targetOption) {
      return res.status(400).json({ error: 'Invalid poll option.' });
    }

    if (msg.poll.allowMultiple) {
      const alreadyVoted = targetOption.votes.includes(actorId);
      targetOption.votes = alreadyVoted
        ? targetOption.votes.filter((u) => u !== actorId)
        : [...targetOption.votes, actorId];
    } else {
      const wasSelected = targetOption.votes.includes(actorId);
      msg.poll.options.forEach((opt) => {
        opt.votes = opt.votes.filter((u) => u !== actorId);
      });
      if (!wasSelected) {
        targetOption.votes.push(actorId);
      }
    }
    syncBC('group:poll:voted');
    res.json({ message: msg, bc: store.bc });
  });

  app.patch('/api/bc/groups/:id/messages/:msgId/poll', (req: Request, res: Response) => {
    const grp = store.bc.groups.find((g) => g.id === req.params.id);
    if (!grp) return res.status(404).json({ error: 'Group not found.' });
    const msg = grp.messages.find((m) => m.id === req.params.msgId);
    if (!msg || !msg.poll) return res.status(404).json({ error: 'Group poll not found.' });
    const { actorId } = resolveActor(req.body);
    const actor = grp.members.find((m) => m.userId === actorId);
    const canManage =
      msg.senderId === actorId ||
      msg.senderId === store.user.id ||
      (actor && ['Owner', 'Admin', 'Moderator'].includes(actor.role));
    if (!canManage) {
      return res.status(403).json({ error: 'Only the poll creator or a group leader can close or reopen this poll.' });
    }
    if (typeof req.body?.closed === 'boolean') {
      msg.poll.closed = req.body.closed;
    }
    syncBC('group:poll:updated');
    res.json({ message: msg, bc: store.bc });
  });

  // BC Community Feed
  app.post('/api/bc/posts', (req: Request, res: Response) => {
    const { actorId, actorName } = resolveActor(req.body);
    const {
      content,
      topic = 'Bible study',
      postType = 'text',
      scriptureReference,
      scriptureVerseText,
      mediaDataUrl,
      pollQuestion,
      pollOptions,
    } = req.body ?? {};
    if (!content || !String(content).trim()) {
      return res.status(400).json({ error: 'Post content is required.' });
    }
    const cleanOptions = Array.isArray(pollOptions)
      ? pollOptions
          .map((o: string, idx: number) => ({
            id: `opt_${Date.now()}_${idx}`,
            text: String(o || '').trim(),
            votes: [] as string[],
          }))
          .filter((o) => o.text.length > 0)
      : [];

    const post: BCPost = {
      id: `bc_post_${Date.now()}`,
      authorId: actorId,
      authorName: actorName,
      authorRole: 'Member',
      topic,
      feedSection: scriptureReference ? 'Scripture discussions' : 'Discover',
      postType,
      content: String(content).trim(),
      scriptureReference,
      scriptureVerseText,
      mediaDataUrl,
      poll:
        postType === 'poll' && cleanOptions.length >= 2
          ? { question: String(pollQuestion || content).trim(), options: cleanOptions }
          : undefined,
      reactions: {},
      comments: [],
      bookmarkedBy: [],
      createdAt: new Date().toISOString(),
    };
    store.bc.posts.unshift(post);
    pushRealNotification('community', 'New Community Post', `${actorName}: ${post.content.slice(0, 80)}`, 'community', post.id);
    syncBC('post:created');
    res.json({ post, bc: store.bc });
  });

  app.post('/api/bc/posts/:id/vote', (req: Request, res: Response) => {
    const post = store.bc.posts.find((p) => p.id === req.params.id);
    if (!post || !post.poll) return res.status(404).json({ error: 'Poll not found.' });
    const { actorId } = resolveActor(req.body);
    const { optionId } = req.body ?? {};
    post.poll.options.forEach((o) => {
      o.votes = o.votes.filter((u) => u !== actorId);
      if (o.id === optionId) o.votes.push(actorId);
    });
    syncBC('post:voted');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/posts/:id/react', (req: Request, res: Response) => {
    const post = store.bc.posts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const { actorId } = resolveActor(req.body);
    const { emoji = '❤️' } = req.body ?? {};
    const list = post.reactions[emoji] || [];
    post.reactions[emoji] = list.includes(actorId)
      ? list.filter((u) => u !== actorId)
      : [...list, actorId];
    syncBC('post:reacted');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/posts/:id/bookmark', (req: Request, res: Response) => {
    const post = store.bc.posts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const { actorId } = resolveActor(req.body);
    post.bookmarkedBy = post.bookmarkedBy.includes(actorId)
      ? post.bookmarkedBy.filter((u) => u !== actorId)
      : [...post.bookmarkedBy, actorId];
    syncBC('post:bookmarked');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/posts/:id/comments', (req: Request, res: Response) => {
    const post = store.bc.posts.find((p) => p.id === req.params.id);
    if (!post) return res.status(404).json({ error: 'Post not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    const { text } = req.body ?? {};
    if (!text || !String(text).trim()) return res.status(400).json({ error: 'Comment text required.' });
    post.comments.push({
      id: `bc_c_${Date.now()}`,
      authorId: actorId,
      authorName: actorName,
      text: String(text).trim(),
      createdAt: new Date().toISOString(),
    });
    syncBC('post:commented');
    res.json({ bc: store.bc });
  });

  // BC Calls & Live Rooms
  app.post('/api/bc/calls', (req: Request, res: Response) => {
    const { actorId, actorName } = resolveActor(req.body);
    const {
      title = 'Fellowship Study Call',
      mode = 'voice',
      scope = 'group',
      sharedScripture,
      recordingEnabledWithConsent = false,
    } = req.body ?? {};
    const session: BCCallSession = {
      id: `bc_call_${Date.now()}`,
      title: String(title).trim(),
      mode,
      scope,
      hostId: actorId,
      hostName: actorName,
      status: 'active',
      sharedScripture,
      recordingEnabledWithConsent: Boolean(recordingEnabledWithConsent),
      participants: [
        {
          userId: actorId,
          name: actorName,
          role: 'Host',
          muted: false,
          cameraOn: mode !== 'voice',
          screenSharing: false,
          handRaised: false,
        },
      ],
      speakerQueue: [],
      chatMessages: [],
      startedAt: new Date().toISOString(),
    };
    store.bc.calls.unshift(session);
    pushRealNotification('call', 'Live Session Started', `${actorName} opened ${session.title}.`, 'calls', session.id);
    syncBC('call:created');
    res.json({ call: session, bc: store.bc });
  });

  app.post('/api/bc/calls/:id/join', (req: Request, res: Response) => {
    const call = store.bc.calls.find((c) => c.id === req.params.id);
    if (!call) return res.status(404).json({ error: 'Call session not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    if (!call.participants.some((p) => p.userId === actorId)) {
      call.participants.push({
        userId: actorId,
        name: actorName,
        role: 'Participant',
        muted: call.mode === 'live_room',
        cameraOn: call.mode === 'video',
        screenSharing: false,
        handRaised: false,
      });
    }
    syncBC('call:joined');
    res.json({ call, bc: store.bc });
  });

  app.post('/api/bc/calls/:id/control', (req: Request, res: Response) => {
    const call = store.bc.calls.find((c) => c.id === req.params.id);
    if (!call) return res.status(404).json({ error: 'Call session not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    const { action, targetUserId, chatText, sharedScripture } = req.body ?? {};
    const me = call.participants.find((p) => p.userId === actorId);

    if (action === 'toggleMute' && me) me.muted = !me.muted;
    if (action === 'toggleCamera' && me) me.cameraOn = !me.cameraOn;
    if (action === 'toggleScreen' && me) me.screenSharing = !me.screenSharing;
    if (action === 'toggleHand' && me) {
      me.handRaised = !me.handRaised;
      if (me.handRaised && !call.speakerQueue.includes(me.userId)) {
        call.speakerQueue.push(me.userId);
      } else if (!me.handRaised) {
        call.speakerQueue = call.speakerQueue.filter((id) => id !== me.userId);
      }
    }
    if (action === 'admitSpeaker' && targetUserId) {
      const target = call.participants.find((p) => p.userId === targetUserId);
      if (target) {
        target.muted = false;
        target.handRaised = false;
      }
      call.speakerQueue = call.speakerQueue.filter((id) => id !== targetUserId);
    }
    if (action === 'chat' && typeof chatText === 'string' && chatText.trim()) {
      call.chatMessages.push({
        id: `bc_lc_${Date.now()}`,
        senderName: actorName,
        text: chatText.trim(),
        createdAt: new Date().toISOString(),
      });
    }
    if (action === 'setScripture' && sharedScripture) {
      call.sharedScripture = sharedScripture;
    }
    syncBC('call:control');
    res.json({ call, bc: store.bc });
  });

  app.post('/api/bc/calls/:id/end', (req: Request, res: Response) => {
    const call = store.bc.calls.find((c) => c.id === req.params.id);
    if (!call) return res.status(404).json({ error: 'Call session not found.' });
    call.status = 'ended';
    call.endedAt = new Date().toISOString();
    call.durationSeconds = Math.max(
      15,
      Math.round((new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000)
    );
    syncBC('call:ended');
    res.json({ bc: store.bc });
  });

  // BC Events
  app.post('/api/bc/events', (req: Request, res: Response) => {
    const { actorId, actorName } = resolveActor(req.body);
    const { title, description, category, date, time, groupId } = req.body ?? {};
    if (!title || !date || !time) {
      return res.status(400).json({ error: 'Title, date, and time are required.' });
    }
    const grp = groupId ? store.bc.groups.find((g) => g.id === groupId) : undefined;
    const evt: BCEvent = {
      id: `bc_evt_${Date.now()}`,
      title: String(title).trim(),
      description: String(description || 'Scheduled BC community gathering.').trim(),
      category: category || 'Sunday Bible study',
      date: String(date),
      time: String(time),
      hostName: actorName,
      groupId: grp?.id,
      groupName: grp?.name,
      attendees: [{ userId: actorId, name: actorName, status: 'going' }],
      createdAt: new Date().toISOString(),
    };
    store.bc.events.unshift(evt);
    pushRealNotification('event', `New Event: ${evt.title}`, `${actorName} scheduled ${evt.date} at ${evt.time}.`, 'events', evt.id);
    syncBC('event:created');
    res.json({ event: evt, bc: store.bc });
  });

  app.post('/api/bc/events/:id/rsvp', (req: Request, res: Response) => {
    const evt = store.bc.events.find((e) => e.id === req.params.id);
    if (!evt) return res.status(404).json({ error: 'Event not found.' });
    const { actorId, actorName } = resolveActor(req.body);
    const status = req.body?.status === 'interested' ? 'interested' : 'going';
    const existing = evt.attendees.find((a) => a.userId === actorId);
    if (existing) {
      existing.status = status;
    } else {
      evt.attendees.push({ userId: actorId, name: actorName, status });
    }
    syncBC('event:rsvp');
    res.json({ bc: store.bc });
  });

  // BC Profile, Safety, Notifications & Reports
  app.patch('/api/bc/profile', (req: Request, res: Response) => {
    const patch = req.body ?? {};
    if (typeof patch.displayName === 'string' && patch.displayName.trim()) {
      store.bc.profile.displayName = patch.displayName.trim();
      store.user.displayName = patch.displayName.trim();
    }
    if (typeof patch.bio === 'string') store.bc.profile.bio = patch.bio;
    if (patch.ageGroup === 'youth' || patch.ageGroup === 'adult') {
      store.bc.profile.ageGroup = patch.ageGroup;
      if (patch.ageGroup === 'youth') {
        store.bc.profile.isPrivateProfile = true;
        store.bc.profile.allowMessagesFrom = 'groups';
      }
    }
    if (typeof patch.isPrivateProfile === 'boolean') {
      store.bc.profile.isPrivateProfile = patch.isPrivateProfile;
    }
    if (patch.allowMessagesFrom) store.bc.profile.allowMessagesFrom = patch.allowMessagesFrom;
    if (typeof patch.showActivityStatus === 'boolean') {
      store.bc.profile.showActivityStatus = patch.showActivityStatus;
    }
    if (typeof patch.guidelinesAccepted === 'boolean') {
      store.bc.profile.guidelinesAccepted = patch.guidelinesAccepted;
    }
    if (Array.isArray(patch.followedTopics)) {
      store.bc.profile.followedTopics = patch.followedTopics;
    }
    if (typeof patch.toggleFollowUserId === 'string') {
      const uid = patch.toggleFollowUserId;
      store.bc.profile.followingIds = store.bc.profile.followingIds.includes(uid)
        ? store.bc.profile.followingIds.filter((id) => id !== uid)
        : [...store.bc.profile.followingIds, uid];
    }
    if (typeof patch.toggleBlockUserId === 'string') {
      const uid = patch.toggleBlockUserId;
      store.bc.profile.blockedUserIds = store.bc.profile.blockedUserIds.includes(uid)
        ? store.bc.profile.blockedUserIds.filter((id) => id !== uid)
        : [...store.bc.profile.blockedUserIds, uid];
    }
    syncBC('profile:updated');
    res.json({ bc: store.bc });
  });

  app.patch('/api/bc/notifications/prefs', (req: Request, res: Response) => {
    store.bc.notificationPrefs = {
      ...store.bc.notificationPrefs,
      ...(req.body ?? {}),
    };
    syncBC('notifications:prefs');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/notifications/read', (_req: Request, res: Response) => {
    store.bc.notifications.forEach((n) => {
      n.read = true;
    });
    syncBC('notifications:read');
    res.json({ bc: store.bc });
  });

  app.post('/api/bc/reports', (req: Request, res: Response) => {
    const { targetType = 'post', targetId = '', summary = '', reason = 'Safety review requested' } = req.body ?? {};
    const rep: BCReportItem = {
      id: `bc_rep_${Date.now()}`,
      targetType,
      targetId: String(targetId),
      summary: String(summary || targetId),
      reason: String(reason),
      reporterName: store.user.displayName,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.bc.reports.unshift(rep);
    store.auditLogs.unshift({
      id: `audit_${Date.now()}`,
      actor: store.user.displayName,
      action: `Submitted BC ${targetType} report (${rep.summary})`,
      module: 'BC Safety & Moderation',
      timestamp: new Date().toISOString(),
    });
    syncBC('report:created');
    res.json({ report: rep, bc: store.bc });
  });

  app.patch('/api/bc/reports/:id', (req: Request, res: Response) => {
    const rep = store.bc.reports.find((r) => r.id === req.params.id);
    if (!rep) return res.status(404).json({ error: 'Report not found.' });
    const { status = 'resolved', resolutionNote = '' } = req.body ?? {};
    rep.status = status;
    rep.resolutionNote = String(resolutionNote || 'Reviewed by moderator');
    store.auditLogs.unshift({
      id: `audit_${Date.now()}`,
      actor: store.user.displayName,
      action: `Marked BC report ${rep.id} as ${rep.status}`,
      module: 'BC Admin Console',
      timestamp: new Date().toISOString(),
    });
    syncBC('report:updated');
    res.json({ bc: store.bc });
  });

  // Fellowship Rooms (Legacy alias maintained for backward compatibility)
  app.post('/api/fellowship/:roomId/posts', (req: Request, res: Response) => {
    const { roomId } = req.params;
    const { content, scriptureRef } = req.body ?? {};
    const room = store.fellowshipRooms.find((r) => r.id === roomId);
    if (!room) return res.status(404).json({ error: 'Fellowship room not found.' });
    if (!content || typeof content !== 'string' || !content.trim()) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }
    room.posts.push({
      id: `fp_${Date.now()}`,
      authorName: store.user.displayName,
      authorRole: 'Member',
      content: content.trim(),
      scriptureRef: typeof scriptureRef === 'string' && scriptureRef.trim() ? scriptureRef.trim() : undefined,
      createdAt: new Date().toISOString(),
    });
    saveStore();
    res.json({ fellowshipRooms: store.fellowshipRooms });
  });

  app.post('/api/fellowship/:roomId/report', (req: Request, res: Response) => {
    const { roomId } = req.params;
    const { postId, reason } = req.body ?? {};
    store.reports.unshift({
      id: `rep_${Date.now()}`,
      roomId,
      postId,
      reason: reason || 'Community review requested',
      status: 'open',
      createdAt: new Date().toISOString(),
    });
    store.auditLogs.unshift({
      id: `audit_${Date.now()}`,
      actor: store.user.displayName,
      action: `Flagged post ${postId} in ${roomId}`,
      module: 'Fellowship Moderation',
      timestamp: new Date().toISOString(),
    });
    saveStore();
    res.json({ ok: true });
  });

  // Admin Overview & Audit Logs
  app.get('/api/admin/overview', (_req: Request, res: Response) => {
    res.json({
      stats: {
        booksCount: BIBLE_BOOKS.length,
        quizQuestionsCount: QUIZ_QUESTION_BANK.length,
        coursesCount: ACADEMY_COURSES.length,
        videosCount: EDUCATIONAL_VIDEOS.length,
        bcGroupsCount: store.bc.groups.length,
        bcPostsCount: store.bc.posts.length,
        openReportsCount: store.reports.filter((r) => r.status === 'open').length + store.bc.reports.filter((r) => r.status === 'open').length,
        aiConversationsCount: store.conversations.length,
      },
      reports: store.reports,
      auditLogs: store.auditLogs.slice(0, 20),
    });
  });

  // Ensure unknown /api/* routes and /api JSON parse errors always return JSON (never HTML fallback)
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      const status =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 400;
      const message =
        err instanceof SyntaxError
          ? 'Invalid JSON request payload.'
          : err instanceof Error
            ? err.message
            : 'Unexpected API server error.';
      return res.status(status).json({ error: message });
    }
    return next(err);
  });

  // Vite / Static Middleware
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = process.env.NODE_ENV === 'production' ? Number(process.env.PORT || 3000) : 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`BIBLETRON server listening on http://0.0.0.0:${port}`);
  });
}

function saveConversationTurn(
  conversationId: string | undefined,
  question: string,
  assistantMsg: AIMessage,
  bookId?: string,
  chapter?: number,
  verses?: number[]
): AIConversation {
  const userMsg: AIMessage = {
    id: `msg_${Date.now()}_u`,
    role: 'user',
    mode: assistantMsg.mode,
    content: question,
    references: [],
    followUpQuestions: [],
    selectedPassage: assistantMsg.selectedPassage,
    createdAt: new Date().toISOString(),
  };

  let conv = conversationId ? store.conversations.find((c) => c.id === conversationId) : undefined;
  if (!conv) {
    const contextLabel =
      bookId && BOOK_MAP[bookId]
        ? `${BOOK_MAP[bookId].name} ${chapter || 1}${verses && verses.length ? `:${verses.join(',')}` : ''}`
        : undefined;
    conv = {
      id: `conv_${Date.now()}`,
      title: question.length > 48 ? `${question.slice(0, 48)}…` : question,
      contextRef: contextLabel,
      messages: [],
      updatedAt: new Date().toISOString(),
    };
    store.conversations.unshift(conv);
  }

  conv.messages.push(userMsg, assistantMsg);
  conv.updatedAt = new Date().toISOString();
  if (store.conversations.length > 20) {
    store.conversations = store.conversations.slice(0, 20);
  }
  saveStore();
  return conv;
}

startServer().catch((err) => {
  console.error('Failed to start BIBLETRON server:', err);
  process.exit(1);
});
