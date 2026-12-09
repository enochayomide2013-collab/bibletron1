import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  BarChart3,
  Bell,
  Bookmark,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Edit3,
  FileText,
  Flag,
  Forward,
  Hand,
  Image as ImageIcon,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  NotebookPen,
  Phone,
  PhoneOff,
  Pin,
  Plus,
  Radio,
  Reply,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BIBLE_BOOKS, BOOK_MAP } from '../data/bibleBooks.ts';
import { resilientFetch, safeJsonParse, safeParseResponseJson } from '../utils/safeJson.ts';
import {
  BCCallSession,
  BCCategory,
  BCConversation,
  BCEvent,
  BCFeedTopic,
  BCGroup,
  BCGroupPollCategory,
  BCMessage,
  BCPost,
  BCStatePayload,
  ScriptureReference,
} from '../types/bibletron.ts';

type BCTab = 'chats' | 'groups' | 'community' | 'calls' | 'events' | 'profile' | 'admin';

interface BCModuleProps {
  bc: BCStatePayload;
  userId: string;
  userName: string;
  onBCChange: (bc: BCStatePayload) => void;
  onOpenReference: (ref: ScriptureReference) => void;
  onAskAI: (question: string, ref?: ScriptureReference, passageText?: string) => void;
  onSaveBookmark?: (ref: ScriptureReference, text: string) => Promise<void>;
  onSaveToJournal: (title: string, content: string, ref?: ScriptureReference) => void;
  onOpenQuiz: () => void;
  pendingShare?: { title: string; text: string; ref?: ScriptureReference } | null;
  onClearPendingShare?: () => void;
}

const GROUP_CATEGORIES: BCCategory[] = [
  'Bible study',
  'Youth fellowship',
  'Families',
  'Church communities',
  'Prayer partnerships',
  'Bible World exploration',
  'General discussions',
  'Learning groups',
];

const FEED_TOPICS: BCFeedTopic[] = [
  'Bible study',
  'Prayer and encouragement',
  'Youth fellowship',
  'Christian learning',
  'Bible history',
  'Family fellowship',
  'General community',
];

const REACTION_EMOJIS = ['❤️', '🙏', '📖', '👍', '🙌'];

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export const BCModule: React.FC<BCModuleProps> = ({
  bc,
  userId,
  userName,
  onBCChange,
  onOpenReference,
  onAskAI,
  onSaveBookmark,
  onSaveToJournal,
  onOpenQuiz,
  pendingShare,
  onClearPendingShare,
}) => {
  const [activeTab, setActiveTab] = useState<BCTab>('chats');
  const [globalSearch, setGlobalSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string>('');
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [typingInfo, setTypingInfo] = useState<{ conversationId: string; senderName: string } | null>(null);

  // Per-browser real user identity so multiple connected visitors can post and see each other's messages clearly
  const [localActorId] = useState<string>(() => {
    try {
      const existing = localStorage.getItem('bibletron_bc_client_id');
      if (existing) return existing;
      const created = `bc_user_${Math.random().toString(36).slice(2, 10)}`;
      localStorage.setItem('bibletron_bc_client_id', created);
      return created;
    } catch {
      return userId;
    }
  });
  const [localDisplayName, setLocalDisplayName] = useState<string>(() => {
    try {
      return localStorage.getItem('bibletron_bc_display_name') || userName;
    } catch {
      return userName;
    }
  });
  const [editingDisplayName, setEditingDisplayName] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState(localDisplayName);
  const effectiveUserId = localActorId || userId;
  const effectiveUserName = localDisplayName.trim() || userName;

  // WebSocket Ref
  const wsRef = useRef<WebSocket | null>(null);

  // Chats state
  const [selectedConvId, setSelectedConvId] = useState<string>(bc.conversations[0]?.id || '');
  const [convFilter, setConvFilter] = useState<'active' | 'archived'>('active');
  const [msgSearch, setMsgSearch] = useState('');
  const [msgText, setMsgText] = useState('');
  const [replyingTo, setReplyingTo] = useState<BCMessage | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editMsgDraft, setEditMsgDraft] = useState('');
  const [forwardingMsg, setForwardingMsg] = useState<BCMessage | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatPeer, setNewChatPeer] = useState('');
  const [showScripturePicker, setShowScripturePicker] = useState(false);
  const [pickBookId, setPickBookId] = useState('ROM');
  const [pickChapter, setPickChapter] = useState(8);
  const [pickVerse, setPickVerse] = useState(28);
  const [attachedRef, setAttachedRef] = useState<ScriptureReference | null>(null);
  const [attachedMedia, setAttachedMedia] = useState<{ name: string; dataUrl: string } | null>(null);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Groups state
  const [selectedGroupId, setSelectedGroupId] = useState<string>(bc.groups[0]?.id || '');
  const [groupSubTab, setGroupSubTab] = useState<'chat' | 'members' | 'settings'>('chat');
  const [groupCategoryFilter, setGroupCategoryFilter] = useState<string>('All');
  const [groupVisFilter, setGroupVisFilter] = useState<'all' | 'public' | 'private'>('all');
  const [groupMsgText, setGroupMsgText] = useState('');
  const [groupChatFilter, setGroupChatFilter] = useState<'all' | 'polls'>('all');
  const [showGroupPollComposer, setShowGroupPollComposer] = useState(false);
  const [grpPollCategory, setGrpPollCategory] = useState<BCGroupPollCategory>('Study time');
  const [grpPollQuestion, setGrpPollQuestion] = useState('');
  const [grpPollOptions, setGrpPollOptions] = useState<string[]>(['', '']);
  const [grpPollAllowMultiple, setGrpPollAllowMultiple] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [newGrpName, setNewGrpName] = useState('');
  const [newGrpDesc, setNewGrpDesc] = useState('');
  const [newGrpCat, setNewGrpCat] = useState<BCCategory>('Bible study');
  const [newGrpVis, setNewGrpVis] = useState<'public' | 'private' | 'invite-only'>('public');
  const [newGrpMax, setNewGrpMax] = useState(100);
  const [newGrpAge, setNewGrpAge] = useState<'all' | 'youth' | 'adult'>('all');
  const [grpAnnouncementDraft, setGrpAnnouncementDraft] = useState('');

  // Community Feed state
  const [feedSection, setFeedSection] = useState<
    'All' | 'Following' | 'Discover' | 'Trending discussions' | 'Scripture discussions' | 'Community announcements' | 'Saved'
  >('All');
  const [feedTopicFilter, setFeedTopicFilter] = useState<string>('All');
  const [postType, setPostType] = useState<'text' | 'verse' | 'question' | 'poll'>('text');
  const [postContent, setPostContent] = useState('');
  const [postTopic, setPostTopic] = useState<BCFeedTopic>('Bible study');
  const [postRef, setPostRef] = useState<ScriptureReference | null>(null);
  const [pollOpt1, setPollOpt1] = useState('');
  const [pollOpt2, setPollOpt2] = useState('');
  const [pollOpt3, setPollOpt3] = useState('');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);

  // Calls & Live Rooms state
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [showCreateCall, setShowCreateCall] = useState(false);
  const [newCallTitle, setNewCallTitle] = useState('');
  const [newCallMode, setNewCallMode] = useState<'voice' | 'video' | 'live_room'>('live_room');
  const [newCallConsent, setNewCallConsent] = useState(false);
  const [liveChatDraft, setLiveChatDraft] = useState('');
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [localMediaNotice, setLocalMediaNotice] = useState('');

  // Events state
  const [showCreateEvent, setShowCreateEvent] = useState(false);
  const [evtTitle, setEvtTitle] = useState('');
  const [evtDesc, setEvtDesc] = useState('');
  const [evtCategory, setEvtCategory] = useState<BCEvent['category']>('Sunday Bible study');
  const [evtDate, setEvtDate] = useState(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [evtTime, setEvtTime] = useState('6:30 PM');
  const [evtGroupId, setEvtGroupId] = useState(bc.groups[0]?.id || '');

  // Profile edit state
  const [bioDraft, setBioDraft] = useState(bc.profile.bio);

  // BC Admin lock gate (token held in React memory only)
  const [adminToken, setAdminToken] = useState('');
  const [adminPasswordDraft, setAdminPasswordDraft] = useState('');
  const [adminError, setAdminError] = useState('');
  const [adminUnlocking, setAdminUnlocking] = useState(false);
  const [adminOverview, setAdminOverview] = useState<{
    stats: {
      booksCount: number;
      quizQuestionsCount: number;
      coursesCount: number;
      videosCount: number;
      bcGroupsCount: number;
      bcPostsCount: number;
      openReportsCount: number;
      aiConversationsCount: number;
    };
    auditLogs: { id: string; actor: string; action: string; module: string; timestamp: string }[];
  } | null>(null);

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(''), 3200);
  };

  const refreshBCState = async () => {
    try {
      const r = await resilientFetch('/api/bc');
      if (r.ok) {
        const d = await safeParseResponseJson(r);
        if (d?.bc) onBCChange(d.bc);
      }
    } catch {
      // ignore offline refresh failure
    }
  };

  const loadAdminOverview = async (token: string) => {
    try {
      const r = await resilientFetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (r.status === 401) {
        setAdminToken('');
        setAdminOverview(null);
        setAdminError('Administrator session expired. Please unlock again.');
        return;
      }
      const d = await safeParseResponseJson(r);
      if (r.ok && d.stats) {
        setAdminOverview({
          stats: d.stats,
          auditLogs: Array.isArray(d.auditLogs) ? d.auditLogs : [],
        });
      }
    } catch {
      // Transient fetch issue
    }
  };

  useEffect(() => {
    if (activeTab === 'admin' && adminToken) {
      loadAdminOverview(adminToken);
    }
  }, [activeTab, adminToken]);

  const handleUnlockAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPasswordDraft.trim() || adminUnlocking) return;
    setAdminUnlocking(true);
    setAdminError('');
    try {
      const r = await resilientFetch('/api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPasswordDraft }),
      });
      const d = await safeParseResponseJson(r);
      if (!r.ok || !d.ok || !d.token) {
        setAdminError(d.error || 'Incorrect administrator password.');
        return;
      }
      const tokenStr = String(d.token);
      setAdminToken(tokenStr);
      setAdminPasswordDraft('');
      setAdminError('');
      await loadAdminOverview(tokenStr);
    } catch {
      setAdminError('Unable to verify administrator password right now. Please try again.');
    } finally {
      setAdminUnlocking(false);
    }
  };

  // Real-time WebSocket connection on /ws/bc
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = () => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws/bc`);
      wsRef.current = ws;

      ws.onmessage = (event) => {
        try {
          const parsed = safeJsonParse<{ type?: string; payload?: Record<string, unknown> } | null>(event.data, null);
          if (!parsed) return;
          if (parsed.type === 'bc:sync' && parsed.payload?.bc) {
            onBCChange(parsed.payload.bc as BCStatePayload);
          } else if (parsed.type === 'bc:presence' && typeof parsed.payload?.onlineCount === 'number') {
            setOnlineCount(parsed.payload.onlineCount);
          } else if (parsed.type === 'bc:typing' && parsed.payload) {
            const p = parsed.payload as { conversationId: string; senderName: string; senderId: string; isTyping: boolean };
            if (p.senderId !== effectiveUserId && p.isTyping) {
              setTypingInfo({ conversationId: p.conversationId, senderName: p.senderName });
            } else {
              setTypingInfo(null);
            }
          }
        } catch {
          // ignore malformed ws payload
        }
      };

      ws.onclose = () => {
        if (!closedByCleanup) {
          reconnectTimer = setTimeout(connect, 2500);
        }
      };
    };

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [onBCChange, effectiveUserId]);

  // Handle cross-module share handoff (e.g. from Bible Reader, AI, Bible World, Journal)
  useEffect(() => {
    if (pendingShare) {
      setActiveTab('chats');
      setMsgText(pendingShare.text);
      if (pendingShare.ref) {
        setAttachedRef(pendingShare.ref);
      }
      onClearPendingShare?.();
      flashNotice(`Ready to share "${pendingShare.title}" into BC.`);
    }
  }, [pendingShare, onClearPendingShare]);

  // Helper to resolve current active media devices safely when entering call
  useEffect(() => {
    if (!activeCallId) {
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop());
        localStreamRef.current = null;
      }
      return;
    }
    const call = bc.calls.find((c) => c.id === activeCallId);
    if (!call || call.status !== 'active') return;
    if (call.mode === 'video' && navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ audio: true, video: true })
        .then((stream) => {
          localStreamRef.current = stream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
          }
          setLocalMediaNotice('');
        })
        .catch(() => {
          setLocalMediaNotice('Camera/microphone permission unavailable in preview — running in audio-ready session stage.');
        });
    }
  }, [activeCallId, bc.calls]);

  const unreadNotifications = bc.notifications.filter((n) => !n.read).length;

  const filteredConversations = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bc.conversations.filter((c) => {
      if (convFilter === 'active' && c.archived) return false;
      if (convFilter === 'archived' && !c.archived) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
      );
    });
  }, [bc.conversations, convFilter, globalSearch]);

  const activeConversation: BCConversation | undefined =
    bc.conversations.find((c) => c.id === selectedConvId) ?? filteredConversations[0];

  const activeGroup: BCGroup | undefined =
    bc.groups.find((g) => g.id === selectedGroupId) ?? bc.groups[0];

  const activeCall: BCCallSession | undefined =
    bc.calls.find((c) => c.id === activeCallId && c.status === 'active');

  const filteredGroups = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bc.groups.filter((g) => {
      if (bc.profile.ageGroup === 'youth' && g.ageAppropriateness === 'adult') return false;
      if (groupCategoryFilter !== 'All' && g.category !== groupCategoryFilter) return false;
      if (groupVisFilter !== 'all' && g.visibility !== groupVisFilter) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q)
      );
    });
  }, [bc.groups, bc.profile.ageGroup, groupCategoryFilter, groupVisFilter, globalSearch]);

  const filteredPosts = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bc.posts.filter((p) => {
      if (bc.profile.blockedUserIds.includes(p.authorId)) return false;
      if (feedSection === 'Following' && !bc.profile.followingIds.includes(p.authorId) && p.authorId !== effectiveUserId && p.authorId !== userId) {
        return false;
      }
      if (feedSection === 'Saved' && !p.bookmarkedBy.includes(effectiveUserId) && !p.bookmarkedBy.includes(userId)) return false;
      if (
        feedSection !== 'All' &&
        feedSection !== 'Following' &&
        feedSection !== 'Saved' &&
        p.feedSection !== feedSection
      ) {
        return false;
      }
      if (feedTopicFilter !== 'All' && p.topic !== feedTopicFilter) return false;
      if (!q) return true;
      return (
        p.content.toLowerCase().includes(q) ||
        p.authorName.toLowerCase().includes(q) ||
        p.topic.toLowerCase().includes(q)
      );
    });
  }, [bc.posts, bc.profile.blockedUserIds, bc.profile.followingIds, feedSection, feedTopicFilter, globalSearch, effectiveUserId, userId]);

  const emitTyping = (isTyping: boolean) => {
    if (wsRef.current?.readyState === WebSocket.OPEN && activeConversation) {
      wsRef.current.send(
        JSON.stringify({
          type: 'bc:typing',
          payload: {
            conversationId: activeConversation.id,
            senderId: effectiveUserId,
            senderName: effectiveUserName,
            isTyping,
          },
        })
      );
    }
  };

  const buildPickedRef = (): ScriptureReference => {
    const b = BOOK_MAP[pickBookId] || BIBLE_BOOKS[0];
    return {
      bookId: b.bookId,
      bookName: b.name,
      chapter: Math.max(1, Math.min(b.chapterCount, pickChapter)),
      verseStart: Math.max(1, pickVerse),
      label: `${b.name} ${Math.max(1, Math.min(b.chapterCount, pickChapter))}:${Math.max(1, pickVerse)}`,
    };
  };

  // Chats handlers
  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    if (!msgText.trim() && !attachedRef && !attachedMedia) return;
    emitTyping(false);

    const payload: Record<string, unknown> = {
      senderId: effectiveUserId,
      senderName: effectiveUserName,
      text: msgText.trim(),
      type: attachedRef ? 'scripture' : attachedMedia ? 'media' : 'text',
      scriptureReference: attachedRef || undefined,
      mediaName: attachedMedia?.name,
      mediaDataUrl: attachedMedia?.dataUrl,
      replyToId: replyingTo?.id,
      replyToPreview: replyingTo ? replyingTo.text.slice(0, 80) : undefined,
    };

    try {
      const r = await resilientFetch(`/api/bc/conversations/${activeConversation.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await safeParseResponseJson(r);
      if (!r.ok) {
        if (r.status === 404) await refreshBCState();
        flashNotice(data?.error || 'Could not send message.');
        return;
      }
      if (data.bc) onBCChange(data.bc);
      setMsgText('');
      setAttachedRef(null);
      setAttachedMedia(null);
      setReplyingTo(null);
    } catch (err: unknown) {
      flashNotice(err instanceof Error ? err.message : 'Unable to send message right now.');
    }
  };

  const handleToggleVoiceRecord = async () => {
    if (recordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingAudio(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      flashNotice('Audio recording is unavailable in this browser; sending a voice note summary or type directly.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      audioChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = async () => {
          if (activeConversation && typeof reader.result === 'string') {
            const r = await fetch(`/api/bc/conversations/${activeConversation.id}/messages`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                senderId: effectiveUserId,
                senderName: effectiveUserName,
                text: 'Voice Note',
                type: 'voice',
                mediaName: `voice-note-${Date.now()}.webm`,
                mediaDataUrl: reader.result,
                durationSeconds: 8,
              }),
            });
            const d = await safeParseResponseJson(r);
            if (d.bc) onBCChange(d.bc);
          }
        };
        reader.readAsDataURL(blob);
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecordingAudio(true);
    } catch {
      flashNotice('Microphone access declined; voice recording canceled.');
    }
  };

  const handleFileAttach = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      flashNotice('Please keep attachments under 1.5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setAttachedMedia({ name: file.name, dataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePatchMessage = async (msgId: string, body: Record<string, unknown>) => {
    if (!activeConversation) return;
    try {
      const r = await resilientFetch(`/api/bc/conversations/${activeConversation.id}/messages/${msgId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...body, senderId: effectiveUserId, senderName: effectiveUserName }),
      });
      const d = await safeParseResponseJson(r);
      if (!r.ok) {
        if (r.status === 404) await refreshBCState();
        flashNotice(d?.error || 'Could not update message.');
        return;
      }
      if (d.bc) onBCChange(d.bc);
    } catch (err: unknown) {
      flashNotice(err instanceof Error ? err.message : 'Could not update message.');
    }
  };

  const handleDeleteMessage = async (msgId: string) => {
    if (!activeConversation) return;
    try {
      const r = await resilientFetch(
        `/api/bc/conversations/${activeConversation.id}/messages/${msgId}?senderId=${encodeURIComponent(effectiveUserId)}`,
        {
          method: 'DELETE',
        }
      );
      const d = await safeParseResponseJson(r);
      if (!r.ok) {
        if (r.status === 404) await refreshBCState();
        flashNotice(d?.error || 'Could not remove message.');
        return;
      }
      if (d.bc) onBCChange(d.bc);
    } catch (err: unknown) {
      flashNotice(err instanceof Error ? err.message : 'Could not remove message.');
    }
  };

  const handleForwardMessage = async (targetConvId: string) => {
    if (!forwardingMsg) return;
    try {
      const r = await resilientFetch(`/api/bc/conversations/${targetConvId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderId: effectiveUserId,
          senderName: effectiveUserName,
          text: forwardingMsg.text,
          type: forwardingMsg.type,
          scriptureReference: forwardingMsg.scriptureReference,
          scriptureVerseText: forwardingMsg.scriptureVerseText,
          forwardedFrom: forwardingMsg.senderName,
        }),
      });
      const d = await safeParseResponseJson(r);
      if (!r.ok) {
        if (r.status === 404) await refreshBCState();
        flashNotice(d?.error || 'Could not forward message.');
        return;
      }
      if (d.bc) onBCChange(d.bc);
      setForwardingMsg(null);
      flashNotice('Message forwarded with attribution.');
    } catch (err: unknown) {
      flashNotice(err instanceof Error ? err.message : 'Could not forward message.');
    }
  };

  const handleReportTarget = async (
    targetType: 'message' | 'group' | 'post' | 'user',
    targetId: string,
    summary: string
  ) => {
    const r = await fetch('/api/bc/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetType,
        targetId,
        summary,
        reason: 'Member safety/moderation review requested',
      }),
    });
    const d = await safeParseResponseJson(r);
    if (d.bc) onBCChange(d.bc);
    flashNotice('Submitted for moderator safety review.');
  };

  // Interactive Bible Scripture Card Renderer
  const renderScriptureCard = (ref: ScriptureReference, verseText?: string) => (
    <div className="mt-2 p-3.5 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/30 bg-[#F6F1E6]/90 dark:bg-[#09271E]/90 space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-[#D5AD59]">
        <span>Bible Scripture Card · BC Bible Integration</span>
      </div>
      <div className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">{ref.label}</div>
      {verseText && (
        <blockquote className="font-scripture text-sm leading-relaxed text-[#171C19] dark:text-[#DCE8DF]">
          “{verseText}”
        </blockquote>
      )}
      <p className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
        Illustrative wording; exact text depends on your selected Bible translation.
      </p>
      <div className="flex flex-wrap gap-2 pt-1">
        <button
          type="button"
          onClick={() => onOpenReference(ref)}
          className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Open in Bible Reader</span>
        </button>
        <button
          type="button"
          onClick={() =>
            onAskAI(
              `Explain ${ref.label} in historical context and clearly separate biblical text from interpretation.`,
              ref,
              verseText
            )
          }
          className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5 text-[#D5AD59]" />
          <span>Ask Bibletron AI</span>
        </button>
        {onSaveBookmark && verseText && (
          <button
            type="button"
            onClick={async () => {
              await onSaveBookmark(ref, verseText);
              flashNotice(`Saved ${ref.label} to bookmarks.`);
            }}
            className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Save Bookmark</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-12 space-y-5">
      {/* BC Hub Header */}
      <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#D5AD59]">
              BC — Bible Community · Connect. Share. Grow. · {onlineCount} active connection
              {onlineCount === 1 ? '' : 's'}
            </div>
            <h1 className="mt-0.5 text-2xl sm:text-3xl font-bold tracking-tight text-[#103B2D] dark:text-[#F6F1E6]">
              Messaging, Fellowship & Scripture Study
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {editingDisplayName ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={displayNameDraft}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  placeholder="Your display name…"
                  className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs w-36"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = displayNameDraft.trim();
                    if (clean) {
                      setLocalDisplayName(clean);
                      try {
                        localStorage.setItem('bibletron_bc_display_name', clean);
                      } catch {
                        // ignore storage quota errors
                      }
                      flashNotice(`Posting in BC as ${clean}.`);
                    }
                    setEditingDisplayName(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  Save
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDisplayNameDraft(effectiveUserName);
                  setEditingDisplayName(true);
                }}
                className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#D5AD59]" />
                <span>Name: {effectiveUserName}</span>
              </button>
            )}

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#4C5B53] dark:text-[#B8C8BE]" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search BC chats, groups, posts…"
                className="pl-8 pr-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#F6F1E6]/60 dark:bg-[#09271E] text-xs w-56 sm:w-64"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Notifications ({unreadNotifications})</span>
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/30 bg-[#FFFDF8] dark:bg-[#09271E] shadow-xl p-4 z-30 space-y-3">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>BC Notifications</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await fetch('/api/bc/notifications/read', { method: 'POST' });
                        const d = await safeParseResponseJson(r);
                        if (d.bc) onBCChange(d.bc);
                      }}
                      className="underline font-normal cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {bc.notifications.length === 0 ? (
                      <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                        No notifications yet.
                      </p>
                    ) : (
                      bc.notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(n.targetTab);
                            setNotifOpen(false);
                          }}
                          className={`w-full text-left p-2.5 rounded-lg border text-xs cursor-pointer ${
                            n.read
                              ? 'border-[#103B2D]/10 dark:border-[#D5AD59]/15 opacity-75'
                              : 'border-[#D5AD59] bg-[#DCE8DF]/60 dark:bg-[#103B2D]'
                          }`}
                        >
                          <div className="font-bold">{n.title}</div>
                          <div className="text-[#4C5B53] dark:text-[#DCE8DF] mt-0.5">{n.body}</div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BC Primary Destinations Navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-3 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15">
          {(
            [
              { id: 'chats', label: 'Chats', icon: MessageSquare },
              { id: 'groups', label: 'Groups', icon: Users },
              { id: 'community', label: 'Community', icon: BookOpen },
              { id: 'calls', label: 'Calls & Live Rooms', icon: Phone },
              { id: 'events', label: 'Events', icon: Calendar },
              { id: 'profile', label: 'Profile & Safety', icon: Shield },
              { id: 'admin', label: 'BC Admin', icon: ShieldAlert },
            ] as { id: BCTab; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                    : 'text-[#171C19] dark:text-[#DCE8DF] hover:bg-[#DCE8DF]/60 dark:hover:bg-[#09271E]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {statusNotice && (
          <div className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
            {statusNotice}
          </div>
        )}
      </div>

      {/* Onboarding Community Guidelines Banner if not yet accepted */}
      {!bc.profile.guidelinesAccepted && (
        <div className="rounded-xl border border-[#D5AD59] bg-[#DCE8DF]/70 dark:bg-[#103B2D] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 text-xs">
            <div className="font-bold text-[#103B2D] dark:text-[#D5AD59]">
              BC Community Guidelines & Member Safety
            </div>
            <p className="text-[#171C19] dark:text-[#DCE8DF]">
              Communicate respectfully, protect personal privacy, distinguish Scripture from opinion, and report harmful content.
            </p>
          </div>
          <button
            type="button"
            onClick={async () => {
              const r = await fetch('/api/bc/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ guidelinesAccepted: true }),
              });
              const d = await safeParseResponseJson(r);
              if (d.bc) onBCChange(d.bc);
            }}
            className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
          >
            Accept Guidelines
          </button>
        </div>
      )}

      {/* TAB 1: CHATS */}
      {activeTab === 'chats' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Conversation List */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#DCE8DF]/70 dark:bg-[#09271E]">
                <button
                  type="button"
                  onClick={() => setConvFilter('active')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    convFilter === 'active'
                      ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                      : ''
                  }`}
                >
                  Active
                </button>
                <button
                  type="button"
                  onClick={() => setConvFilter('archived')}
                  className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                    convFilter === 'archived'
                      ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                      : ''
                  }`}
                >
                  Archived
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowNewChat((s) => !s)}
                className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New Chat</span>
              </button>
            </div>

            {showNewChat && (
              <div className="p-3 rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 space-y-2">
                <input
                  type="text"
                  value={newChatPeer}
                  onChange={(e) => setNewChatPeer(e.target.value)}
                  placeholder="Member name or chat title…"
                  className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewChat(false)}
                    className="text-xs px-2.5 py-1 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!newChatPeer.trim()) return;
                      const r = await fetch('/api/bc/conversations', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          senderId: effectiveUserId,
                          senderName: effectiveUserName,
                          participantName: newChatPeer.trim(),
                          type: 'group_chat',
                        }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                      if (d.conversation) setSelectedConvId(d.conversation.id);
                      setNewChatPeer('');
                      setShowNewChat(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                  >
                    Create
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2 max-h-[520px] overflow-y-auto">
              {filteredConversations.map((c) => {
                const last = c.messages[c.messages.length - 1];
                const active = activeConversation?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedConvId(c.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      active
                        ? 'border-[#D5AD59] bg-[#DCE8DF]/65 dark:bg-[#09271E]'
                        : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6] truncate">
                        {c.title}
                      </span>
                      <span className="text-[11px] font-mono-num text-[#4C5B53] dark:text-[#B8C8BE] shrink-0">
                        {formatTime(c.updatedAt)}
                      </span>
                    </div>
                    <div className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] truncate">
                      {c.muted ? 'Muted · ' : ''}
                      {last ? `${last.senderName}: ${last.text}` : c.subtitle || 'No messages yet'}
                    </div>
                  </button>
                );
              })}
              {filteredConversations.length === 0 && (
                <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE] p-3">
                  No conversations match this filter.
                </p>
              )}
            </div>
          </aside>

          {/* Active Conversation Thread */}
          {activeConversation && (
            <section className="lg:col-span-8 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] flex flex-col">
              {/* Conversation Header Controls */}
              <div className="p-5 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#D5AD59] font-semibold">
                    {activeConversation.type === 'direct' ? 'Shared Conversation' : 'Open Community Chat'}
                    {activeConversation.participantNames.length > 0
                      ? ` · ${activeConversation.participantNames.join(', ')}`
                      : ' · Visible to everyone'}
                  </div>
                  <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {activeConversation.title}
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="search"
                    value={msgSearch}
                    onChange={(e) => setMsgSearch(e.target.value)}
                    placeholder="Find message…"
                    className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs w-36"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch(`/api/bc/conversations/${activeConversation.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ muted: !activeConversation.muted }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    {activeConversation.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                    <span>{activeConversation.muted ? 'Unmute' : 'Mute'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch(`/api/bc/conversations/${activeConversation.id}`, {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ archived: !activeConversation.archived }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5" />
                    <span>{activeConversation.archived ? 'Unarchive' : 'Archive'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch('/api/bc/calls', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          title: `${activeConversation.title} Call`,
                          mode: 'video',
                          scope: activeConversation.type === 'direct' ? 'direct' : 'group',
                        }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                      if (d.call) {
                        setActiveCallId(d.call.id);
                        setActiveTab('calls');
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Start Call</span>
                  </button>
                </div>
              </div>

              {/* Pinned Message Strip */}
              {activeConversation.messages.some((m) => m.pinned) && (
                <div className="px-5 py-2.5 bg-[#DCE8DF]/65 dark:bg-[#09271E] border-b border-[#103B2D]/10 dark:border-[#D5AD59]/15 text-xs flex items-center gap-2">
                  <Pin className="w-3.5 h-3.5 text-[#D5AD59] shrink-0" />
                  <span className="font-semibold">Pinned:</span>
                  <span className="truncate">
                    {activeConversation.messages.find((m) => m.pinned)?.text}
                  </span>
                </div>
              )}

              {/* Messages List */}
              <div className="p-5 space-y-4 max-h-[460px] overflow-y-auto">
                {activeConversation.messages.length === 0 && (
                  <div className="p-5 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
                    No messages yet. Write the first message below — every connected user in BC will see it in real time.
                  </div>
                )}
                {activeConversation.messages
                  .filter(
                    (m) =>
                      !msgSearch.trim() ||
                      m.text.toLowerCase().includes(msgSearch.toLowerCase()) ||
                      m.senderName.toLowerCase().includes(msgSearch.toLowerCase())
                  )
                  .map((m) => {
                    const isMine = m.senderId === effectiveUserId || m.senderId === userId;
                    const reactionEntries = Object.entries(m.reactions || {}).filter(
                      ([, users]) => users.length > 0
                    );
                    return (
                      <div
                        key={m.id}
                        className={`p-4 rounded-xl border space-y-2 ${
                          isMine
                            ? 'border-[#D5AD59]/45 bg-[#DCE8DF]/55 dark:bg-[#09271E]/90'
                            : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#F6F1E6]/45 dark:bg-[#09271E]/45'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                              {m.senderName}
                            </span>
                            <span className="font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                              {formatTime(m.createdAt)}
                            </span>
                            {m.editedAt && (
                              <span className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                                · Edited
                              </span>
                            )}
                            {m.forwardedFrom && (
                              <span className="text-[11px] text-[#D5AD59]">
                                · Forwarded from {m.forwardedFrom}
                              </span>
                            )}
                            {isMine && !m.deletedAt && (
                              <span className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE] inline-flex items-center gap-0.5">
                                <Check className="w-3 h-3" /> Read
                              </span>
                            )}
                          </div>

                          {!m.deletedAt && (
                            <div className="flex items-center gap-1.5 text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                              <button
                                type="button"
                                onClick={() => setReplyingTo(m)}
                                className="hover:text-[#103B2D] dark:hover:text-[#D5AD59] inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Reply className="w-3 h-3" /> Reply
                              </button>
                              <button
                                type="button"
                                onClick={() => setForwardingMsg(m)}
                                className="hover:text-[#103B2D] dark:hover:text-[#D5AD59] inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Forward className="w-3 h-3" /> Forward
                              </button>
                              <button
                                type="button"
                                onClick={() => handlePatchMessage(m.id, { pinned: !m.pinned })}
                                className="hover:text-[#103B2D] dark:hover:text-[#D5AD59] inline-flex items-center gap-0.5 cursor-pointer"
                              >
                                <Pin className="w-3 h-3" /> {m.pinned ? 'Unpin' : 'Pin'}
                              </button>
                              {isMine && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingMsgId(m.id);
                                      setEditMsgDraft(m.text);
                                    }}
                                    className="hover:text-[#103B2D] dark:hover:text-[#D5AD59] inline-flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <Edit3 className="w-3 h-3" /> Edit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMessage(m.id)}
                                    className="hover:text-red-600 inline-flex items-center gap-0.5 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" /> Unsend
                                  </button>
                                </>
                              )}
                              {!isMine && (
                                <button
                                  type="button"
                                  onClick={() => handleReportTarget('message', m.id, m.text.slice(0, 60))}
                                  className="hover:text-red-600 inline-flex items-center gap-0.5 cursor-pointer"
                                >
                                  <Flag className="w-3 h-3" /> Report
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {m.replyToPreview && (
                          <div className="px-3 py-1.5 rounded-lg bg-[#103B2D]/8 dark:bg-[#F6F1E6]/8 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                            Replying to: “{m.replyToPreview}”
                          </div>
                        )}

                        {editingMsgId === m.id ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={editMsgDraft}
                              onChange={(e) => setEditMsgDraft(e.target.value)}
                              className="flex-1 px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 bg-transparent text-sm"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                await handlePatchMessage(m.id, { text: editMsgDraft });
                                setEditingMsgId(null);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              className="text-xs px-2 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <p
                            className={`text-sm leading-relaxed ${
                              m.deletedAt ? 'italic text-[#4C5B53] dark:text-[#B8C8BE]' : ''
                            }`}
                          >
                            {m.text}
                          </p>
                        )}

                        {m.type === 'voice' && m.mediaDataUrl && (
                          <audio controls src={m.mediaDataUrl} className="w-full max-w-sm h-9" />
                        )}

                        {m.type === 'media' && m.mediaDataUrl && (
                          <div className="space-y-1">
                            {m.mediaDataUrl.startsWith('data:image') ? (
                              <img
                                src={m.mediaDataUrl}
                                alt={m.mediaName || 'Shared attachment'}
                                className="max-h-56 rounded-lg border border-[#103B2D]/15"
                              />
                            ) : (
                              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#103B2D] dark:text-[#D5AD59]">
                                <FileText className="w-4 h-4" />
                                <span>Attached File: {m.mediaName}</span>
                              </div>
                            )}
                          </div>
                        )}

                        {m.scriptureReference &&
                          renderScriptureCard(m.scriptureReference, m.scriptureVerseText)}

                        {!m.deletedAt && (
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {REACTION_EMOJIS.map((emoji) => {
                              const count = (m.reactions[emoji] || []).length;
                              const active = (m.reactions[emoji] || []).includes(effectiveUserId) || (m.reactions[emoji] || []).includes(userId);
                              return (
                                <button
                                  key={emoji}
                                  type="button"
                                  onClick={() => handlePatchMessage(m.id, { reactionEmoji: emoji })}
                                  className={`px-2 py-0.5 rounded-md text-xs cursor-pointer transition-colors ${
                                    active
                                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                                      : 'hover:bg-[#103B2D]/10 dark:hover:bg-[#F6F1E6]/10'
                                  }`}
                                >
                                  {emoji} {count > 0 ? count : ''}
                                </button>
                              );
                            })}
                            {reactionEntries.length === 0 && (
                              <span className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                                Tap to react
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>

              {/* Typing Indicator from real WS */}
              {typingInfo && typingInfo.conversationId === activeConversation.id && (
                <div className="px-5 py-1 text-xs text-[#D5AD59]">
                  {typingInfo.senderName} is typing…
                </div>
              )}

              {/* Forward Drawer */}
              {forwardingMsg && (
                <div className="mx-5 mb-2 p-3 rounded-xl border border-[#D5AD59] bg-[#DCE8DF]/60 dark:bg-[#09271E] text-xs space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span>Forward message from {forwardingMsg.senderName} to:</span>
                    <button type="button" onClick={() => setForwardingMsg(null)} className="cursor-pointer">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {bc.conversations
                      .filter((c) => c.id !== activeConversation.id)
                      .map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => handleForwardMessage(c.id)}
                          className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer"
                        >
                          {c.title}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Composer */}
              <form
                onSubmit={handleSendChat}
                className="p-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-3"
              >
                {replyingTo && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#DCE8DF]/60 dark:bg-[#09271E] text-xs">
                    <span>Replying to {replyingTo.senderName}: “{replyingTo.text.slice(0, 50)}”</span>
                    <button type="button" onClick={() => setReplyingTo(null)} className="cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {attachedRef && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#DCE8DF]/60 dark:bg-[#09271E] text-xs">
                    <span>Attached Scripture Card: {attachedRef.label}</span>
                    <button type="button" onClick={() => setAttachedRef(null)} className="cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {attachedMedia && (
                  <div className="flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#DCE8DF]/60 dark:bg-[#09271E] text-xs">
                    <span>Attachment ready: {attachedMedia.name}</span>
                    <button type="button" onClick={() => setAttachedMedia(null)} className="cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {showScripturePicker && (
                  <div className="p-3 rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#F6F1E6]/70 dark:bg-[#09271E]/80 flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={pickBookId}
                      onChange={(e) => setPickBookId(e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D]"
                    >
                      {BIBLE_BOOKS.map((b) => (
                        <option key={b.bookId} value={b.bookId}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={pickChapter}
                      onChange={(e) => setPickChapter(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent"
                      aria-label="Chapter"
                    />
                    <input
                      type="number"
                      min={1}
                      value={pickVerse}
                      onChange={(e) => setPickVerse(Number(e.target.value))}
                      className="w-16 px-2 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent"
                      aria-label="Verse"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setAttachedRef(buildPickedRef());
                        setShowScripturePicker(false);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer"
                    >
                      Attach Verse Card
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowScripturePicker((s) => !s)}
                    className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Scripture Card</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleVoiceRecord}
                    className={`px-3 py-2 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 cursor-pointer ${
                      recordingAudio
                        ? 'border-red-500 text-red-600'
                        : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                    }`}
                  >
                    <Mic className="w-3.5 h-3.5" />
                    <span>{recordingAudio ? 'Stop Voice' : 'Voice Note'}</span>
                  </button>
                  <label className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                    <ImageIcon className="w-3.5 h-3.5" />
                    <span>Media/File</span>
                    <input type="file" onChange={handleFileAttach} className="hidden" />
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => {
                      setMsgText(e.target.value);
                      emitTyping(e.target.value.length > 0);
                    }}
                    placeholder="Write a message or share a Scripture reflection…"
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
                  />
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: GROUPS */}
      {activeTab === 'groups' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', ...GROUP_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setGroupCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    groupCategoryFilter === cat
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'bg-[#FFFDF8] dark:bg-[#103B2D] border border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={groupVisFilter}
                onChange={(e) => setGroupVisFilter(e.target.value as 'all' | 'public' | 'private')}
                className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs"
              >
                <option value="all">All Visibility</option>
                <option value="public">Public Groups</option>
                <option value="private">Private Groups</option>
              </select>
              <button
                type="button"
                onClick={() => setShowCreateGroup((s) => !s)}
                className="px-3.5 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Group</span>
              </button>
            </div>
          </div>

          {showCreateGroup && (
            <div className="rounded-2xl border border-[#D5AD59] bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
              <h2 className="text-lg font-bold">Create a BC Community Group</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newGrpName}
                  onChange={(e) => setNewGrpName(e.target.value)}
                  placeholder="Group Name (e.g., Acts Study Circle)"
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
                />
                <select
                  value={newGrpCat}
                  onChange={(e) => setNewGrpCat(e.target.value as BCCategory)}
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
                >
                  {GROUP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={newGrpVis}
                  onChange={(e) => setNewGrpVis(e.target.value as 'public' | 'private' | 'invite-only')}
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
                >
                  <option value="public">Public</option>
                  <option value="private">Private (Approval Required)</option>
                  <option value="invite-only">Invite-Only</option>
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newGrpDesc}
                  onChange={(e) => setNewGrpDesc(e.target.value)}
                  placeholder="Group description and study focus…"
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={5}
                    max={5000}
                    value={newGrpMax}
                    onChange={(e) => setNewGrpMax(Number(e.target.value))}
                    className="w-24 px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
                    aria-label="Member limit"
                  />
                  <select
                    value={newGrpAge}
                    onChange={(e) => setNewGrpAge(e.target.value as 'all' | 'youth' | 'adult')}
                    className="flex-1 px-2.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
                  >
                    <option value="all">All Ages</option>
                    <option value="youth">Youth Safe</option>
                    <option value="adult">Adult</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateGroup(false)}
                  className="px-4 py-2 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!newGrpName.trim()) return;
                    const r = await fetch('/api/bc/groups', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        senderId: effectiveUserId,
                        senderName: effectiveUserName,
                        name: newGrpName,
                        description: newGrpDesc,
                        category: newGrpCat,
                        visibility: newGrpVis,
                        maxMembers: newGrpMax,
                        ageAppropriateness: newGrpAge,
                      }),
                    });
                    const d = await safeParseResponseJson(r);
                    if (d.bc) onBCChange(d.bc);
                    if (d.group) setSelectedGroupId(d.group.id);
                    setNewGrpName('');
                    setNewGrpDesc('');
                    setShowCreateGroup(false);
                    flashNotice('Group created.');
                  }}
                  className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  Create Group
                </button>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <aside className="lg:col-span-4 space-y-2.5">
              {filteredGroups.map((g) => {
                const active = activeGroup?.id === g.id;
                const activeMembers = g.members.filter((m) => m.status === 'active').length;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setSelectedGroupId(g.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer space-y-1 ${
                      active
                        ? 'border-[#D5AD59] bg-[#DCE8DF]/65 dark:bg-[#09271E]'
                        : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D]'
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-[#D5AD59]">
                      {g.category} · {g.visibility} · {activeMembers}/{g.maxMembers} members
                    </div>
                    <div className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">{g.name}</div>
                    <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] line-clamp-2">{g.description}</p>
                  </button>
                );
              })}
            </aside>

            {activeGroup && (() => {
              const myMembership = activeGroup.members.find((m) => m.userId === effectiveUserId || m.userId === userId);
              const isLeader = myMembership && ['Owner', 'Admin', 'Moderator'].includes(myMembership.role);
              const activeMembers = activeGroup.members.filter((m) => m.status === 'active');
              const pendingMembers = activeGroup.members.filter((m) => m.status === 'pending');

              return (
                <section className="lg:col-span-8 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
                    <div>
                      <div className="text-xs font-semibold text-[#D5AD59]">
                        {activeGroup.category} · {activeGroup.visibility} · Invite Code: {activeGroup.inviteCode}
                      </div>
                      <h2 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                        {activeGroup.name}
                      </h2>
                      <p className="mt-1 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">{activeGroup.description}</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {!myMembership && (
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await fetch(`/api/bc/groups/${activeGroup.id}/join`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ senderId: effectiveUserId, senderName: effectiveUserName }),
                            });
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                            flashNotice(
                              d.status === 'pending'
                                ? 'Join request submitted for group approval.'
                                : 'Joined group!'
                            );
                          }}
                          className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{activeGroup.requireApproval ? 'Request to Join' : 'Join Group'}</span>
                        </button>
                      )}
                      {myMembership?.status === 'pending' && (
                        <span className="text-xs font-semibold text-[#D5AD59]">Membership Pending Approval</span>
                      )}
                      {myMembership?.status === 'active' && (
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await fetch(`/api/bc/groups/${activeGroup.id}/leave`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ senderId: effectiveUserId }),
                            });
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold cursor-pointer"
                        >
                          Leave Group
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReportTarget('group', activeGroup.id, activeGroup.name)}
                        className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report</span>
                      </button>
                    </div>
                  </div>

                  {/* Reading Plan & Pinned Announcement */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {activeGroup.pinnedAnnouncement && (
                      <div className="p-3.5 rounded-xl bg-[#DCE8DF]/60 dark:bg-[#09271E] space-y-1">
                        <div className="font-bold text-[#103B2D] dark:text-[#D5AD59]">Pinned Announcement</div>
                        <p>{activeGroup.pinnedAnnouncement}</p>
                      </div>
                    )}
                    {activeGroup.readingPlanTitle && (
                      <div className="p-3.5 rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 flex items-center justify-between gap-2">
                        <div>
                          <div className="font-bold text-[#103B2D] dark:text-[#D5AD59]">
                            {activeGroup.readingPlanTitle}
                          </div>
                          <div>Group Study & Quiz Integration</div>
                        </div>
                        <div className="flex gap-1.5">
                          {activeGroup.readingPlanRef && (
                            <button
                              type="button"
                              onClick={() => onOpenReference(activeGroup.readingPlanRef!)}
                              className="px-2.5 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer"
                            >
                              Read Chapter
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={onOpenQuiz}
                            className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 font-semibold cursor-pointer"
                          >
                            Quiz
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Group Sub-tabs */}
                  <div className="flex items-center gap-2 border-b border-[#103B2D]/10 dark:border-[#D5AD59]/15 pb-3">
                    {(['chat', 'members', 'settings'] as const).map((sub) => (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setGroupSubTab(sub)}
                        className={`px-3 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                          groupSubTab === sub
                            ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                            : 'border border-[#103B2D]/15 dark:border-[#D5AD59]/25'
                        }`}
                      >
                        {sub === 'members'
                          ? `Members (${activeMembers.length})${pendingMembers.length ? ` · ${pendingMembers.length} Pending` : ''}`
                          : sub === 'chat'
                          ? 'Group Chat'
                          : 'Rules & Settings'}
                      </button>
                    ))}
                  </div>

                  {groupSubTab === 'chat' && (() => {
                    const groupPollsCount = activeGroup.messages.filter((m) => m.type === 'poll' && m.poll).length;
                    const visibleGroupMessages = activeGroup.messages.filter((m) =>
                      groupChatFilter === 'polls' ? m.type === 'poll' && Boolean(m.poll) : true
                    );

                    return (
                      <div className="space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#DCE8DF]/65 dark:bg-[#09271E]">
                            <button
                              type="button"
                              onClick={() => setGroupChatFilter('all')}
                              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                groupChatFilter === 'all'
                                  ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                                  : ''
                              }`}
                            >
                              All Messages (<span className="font-mono-num">{activeGroup.messages.length}</span>)
                            </button>
                            <button
                              type="button"
                              onClick={() => setGroupChatFilter('polls')}
                              className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                groupChatFilter === 'polls'
                                  ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                                  : ''
                              }`}
                            >
                              Polls (<span className="font-mono-num">{groupPollsCount}</span>)
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => setShowGroupPollComposer((s) => !s)}
                            className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-[#D5AD59] cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <BarChart3 className="w-3.5 h-3.5 text-[#D5AD59]" />
                            <span>{showGroupPollComposer ? 'Close Poll Builder' : 'Create Group Poll'}</span>
                          </button>
                        </div>

                        {showGroupPollComposer && (
                          <form
                            onSubmit={async (e) => {
                              e.preventDefault();
                              const cleanOpts = grpPollOptions.map((o) => o.trim()).filter(Boolean);
                              if (!grpPollQuestion.trim() || cleanOpts.length < 2) {
                                flashNotice('Please enter a poll question and at least two options.');
                                return;
                              }
                              const r = await fetch(`/api/bc/groups/${activeGroup.id}/messages`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  senderId: effectiveUserId,
                                  senderName: effectiveUserName,
                                  type: 'poll',
                                  pollCategory: grpPollCategory,
                                  pollQuestion: grpPollQuestion.trim(),
                                  pollOptions: cleanOpts,
                                  allowMultiple: grpPollAllowMultiple,
                                }),
                              });
                              const d = await safeParseResponseJson(r);
                              if (!r.ok) {
                                flashNotice(d.error || 'Could not create group poll.');
                                return;
                              }
                              if (d.bc) onBCChange(d.bc);
                              setGrpPollQuestion('');
                              setGrpPollOptions(['', '']);
                              setGrpPollAllowMultiple(false);
                              setShowGroupPollComposer(false);
                              flashNotice('Group poll posted.');
                            }}
                            className="p-4 rounded-xl border border-[#D5AD59]/60 bg-[#F6F1E6]/70 dark:bg-[#09271E]/85 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#103B2D] dark:text-[#D5AD59]">
                                New Group Poll
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {(['Study time', 'Discussion topic', 'Prayer request'] as BCGroupPollCategory[]).map(
                                  (cat) => (
                                    <button
                                      key={cat}
                                      type="button"
                                      onClick={() => setGrpPollCategory(cat)}
                                      className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
                                        grpPollCategory === cat
                                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                                          : 'border border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                                      }`}
                                    >
                                      {cat}
                                    </button>
                                  )
                                )}
                              </div>
                            </div>

                            <input
                              type="text"
                              value={grpPollQuestion}
                              onChange={(e) => setGrpPollQuestion(e.target.value)}
                              placeholder={
                                grpPollCategory === 'Study time'
                                  ? 'e.g., What day and time works best for this week’s study?'
                                  : grpPollCategory === 'Discussion topic'
                                  ? 'e.g., Which chapter or theme should we discuss next?'
                                  : 'e.g., Which prayer focus should our group lift up together?'
                              }
                              className="w-full px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
                            />

                            <div className="space-y-2">
                              {grpPollOptions.map((opt, idx) => (
                                <div key={idx} className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={opt}
                                    onChange={(e) => {
                                      const next = [...grpPollOptions];
                                      next[idx] = e.target.value;
                                      setGrpPollOptions(next);
                                    }}
                                    placeholder={`Option ${idx + 1}`}
                                    className="flex-1 px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
                                  />
                                  {grpPollOptions.length > 2 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setGrpPollOptions((prev) => prev.filter((_, i) => i !== idx))
                                      }
                                      className="p-1.5 text-[#4C5B53] hover:text-red-600 cursor-pointer"
                                      aria-label={`Remove option ${idx + 1}`}
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              ))}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                              <div className="flex flex-wrap items-center gap-3 text-xs">
                                {grpPollOptions.length < 6 && (
                                  <button
                                    type="button"
                                    onClick={() => setGrpPollOptions((prev) => [...prev, ''])}
                                    className="inline-flex items-center gap-1 font-semibold text-[#103B2D] dark:text-[#D5AD59] underline cursor-pointer"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>Add Option</span>
                                  </button>
                                )}
                                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={grpPollAllowMultiple}
                                    onChange={(e) => setGrpPollAllowMultiple(e.target.checked)}
                                  />
                                  <span>Allow multiple choices</span>
                                </label>
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setShowGroupPollComposer(false)}
                                  className="px-3 py-1.5 text-xs font-semibold cursor-pointer"
                                >
                                  Cancel
                                </button>
                                <button
                                  type="submit"
                                  className="px-4 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  Post Poll
                                </button>
                              </div>
                            </div>
                          </form>
                        )}

                        <div className="space-y-3 max-h-[380px] overflow-y-auto">
                          {visibleGroupMessages.map((gm) => (
                            <div
                              key={gm.id}
                              className="p-3.5 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2"
                            >
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                                  {gm.senderName}
                                </span>
                                <span className="font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                                  {formatTime(gm.createdAt)}
                                </span>
                              </div>

                              {gm.type === 'poll' && gm.poll ? (() => {
                                const poll = gm.poll;
                                const totalVotes = poll.options.reduce((sum, o) => sum + o.votes.length, 0);
                                const uniqueVoters = new Set(poll.options.flatMap((o) => o.votes));
                                const canManagePoll = gm.senderId === effectiveUserId || gm.senderId === userId || isLeader;
                                const resolveVoterNames = (voterIds: string[]) =>
                                  voterIds.map((vid) => {
                                    if (vid === effectiveUserId || vid === userId) return effectiveUserName;
                                    return activeGroup.members.find((m) => m.userId === vid)?.name || 'Member';
                                  });

                                return (
                                  <div className="space-y-2.5 pt-0.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                                      <span>
                                        <span className="font-semibold text-[#D5AD59]">{poll.category}</span>
                                        <span aria-hidden="true"> · </span>
                                        <span className="font-mono-num">{totalVotes}</span>{' '}
                                        {totalVotes === 1 ? 'vote' : 'votes'}
                                        <span aria-hidden="true"> · </span>
                                        {poll.allowMultiple ? 'Multiple choice' : 'Single choice'}
                                        {poll.closed ? ' · Closed' : ''}
                                      </span>
                                      {canManagePoll && (
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            const r = await fetch(
                                              `/api/bc/groups/${activeGroup.id}/messages/${gm.id}/poll`,
                                              {
                                                method: 'PATCH',
                                                headers: { 'Content-Type': 'application/json' },
                                                body: JSON.stringify({ closed: !poll.closed, senderId: effectiveUserId }),
                                              }
                                            );
                                            const d = await safeParseResponseJson(r);
                                            if (d.bc) onBCChange(d.bc);
                                          }}
                                          className="underline font-semibold text-[#103B2D] dark:text-[#D5AD59] cursor-pointer"
                                        >
                                          {poll.closed ? 'Reopen Poll' : 'Close Poll'}
                                        </button>
                                      )}
                                    </div>

                                    <div className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                                      {poll.question}
                                    </div>

                                    <div className="space-y-1.5">
                                      {poll.options.map((opt) => {
                                        const pct = totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                                        const votedByMe = opt.votes.includes(effectiveUserId) || opt.votes.includes(userId);
                                        const voterNames = resolveVoterNames(opt.votes);
                                        return (
                                          <button
                                            key={opt.id}
                                            type="button"
                                            disabled={poll.closed}
                                            onClick={async () => {
                                              const r = await fetch(
                                                `/api/bc/groups/${activeGroup.id}/messages/${gm.id}/vote`,
                                                {
                                                  method: 'POST',
                                                  headers: { 'Content-Type': 'application/json' },
                                                  body: JSON.stringify({
                                                    optionId: opt.id,
                                                    senderId: effectiveUserId,
                                                    senderName: effectiveUserName,
                                                  }),
                                                }
                                              );
                                              const d = await safeParseResponseJson(r);
                                              if (!r.ok) {
                                                flashNotice(d.error || 'Could not record vote.');
                                                return;
                                              }
                                              if (d.bc) onBCChange(d.bc);
                                            }}
                                            className={`relative w-full text-left px-3.5 py-2.5 rounded-lg border overflow-hidden transition-colors ${
                                              poll.closed ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'
                                            } ${
                                              votedByMe
                                                ? 'border-[#D5AD59] bg-[#DCE8DF]/65 dark:bg-[#09271E]'
                                                : 'border-[#103B2D]/15 dark:border-[#D5AD59]/20 hover:border-[#D5AD59]/70'
                                            }`}
                                          >
                                            <div
                                              className="absolute inset-y-0 left-0 bg-[#D5AD59]/18 transition-all"
                                              style={{ width: `${pct}%` }}
                                              aria-hidden="true"
                                            />
                                            <div className="relative flex items-center justify-between gap-3 text-xs">
                                              <span className="font-medium inline-flex items-center gap-1.5">
                                                {votedByMe && (
                                                  <CheckCircle2 className="w-3.5 h-3.5 text-[#103B2D] dark:text-[#D5AD59] shrink-0" />
                                                )}
                                                <span>{opt.text}</span>
                                              </span>
                                              <span className="font-mono-num font-semibold shrink-0">
                                                {pct}% ({opt.votes.length})
                                              </span>
                                            </div>
                                            {voterNames.length > 0 && (
                                              <div className="relative mt-1 text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                                                Voted: {voterNames.join(', ')}
                                              </div>
                                            )}
                                          </button>
                                        );
                                      })}
                                    </div>

                                    <div className="text-[11px] text-[#4C5B53] dark:text-[#B8C8BE]">
                                      <span className="font-mono-num">{uniqueVoters.size}</span>{' '}
                                      {uniqueVoters.size === 1 ? 'member participated' : 'members participated'}
                                    </div>
                                  </div>
                                );
                              })() : (
                                <>
                                  <p className="text-sm">{gm.text}</p>
                                  {gm.scriptureReference &&
                                    renderScriptureCard(gm.scriptureReference, gm.scriptureVerseText)}
                                </>
                              )}
                            </div>
                          ))}
                          {visibleGroupMessages.length === 0 && (
                            <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                              {groupChatFilter === 'polls'
                                ? 'No group polls yet. Use "Create Group Poll" to vote on study times, discussion topics, or prayer requests.'
                                : 'No messages yet. Share a reflection, Scripture card, or group poll to begin!'}
                            </p>
                          )}
                        </div>

                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!groupMsgText.trim()) return;
                            const r = await fetch(`/api/bc/groups/${activeGroup.id}/messages`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                text: groupMsgText,
                                senderId: effectiveUserId,
                                senderName: effectiveUserName,
                              }),
                            });
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                            setGroupMsgText('');
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={groupMsgText}
                            onChange={(e) => setGroupMsgText(e.target.value)}
                            placeholder="Message this fellowship group…"
                            className="flex-1 px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            Send
                          </button>
                        </form>
                      </div>
                    );
                  })()}

                  {groupSubTab === 'members' && (
                    <div className="space-y-4 text-xs">
                      {pendingMembers.length > 0 && isLeader && (
                        <div className="p-4 rounded-xl border border-[#D5AD59] space-y-2">
                          <div className="font-bold text-[#D5AD59]">Pending Join Requests</div>
                          {pendingMembers.map((pm) => (
                            <div key={pm.userId} className="flex items-center justify-between py-1">
                              <span className="font-semibold">{pm.name}</span>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const r = await fetch(`/api/bc/groups/${activeGroup.id}/members/${pm.userId}`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ action: 'approve' }),
                                    });
                                    const d = await safeParseResponseJson(r);
                                    if (d.bc) onBCChange(d.bc);
                                  }}
                                  className="px-2.5 py-1 rounded bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const r = await fetch(`/api/bc/groups/${activeGroup.id}/members/${pm.userId}`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ action: 'decline' }),
                                    });
                                    const d = await safeParseResponseJson(r);
                                    if (d.bc) onBCChange(d.bc);
                                  }}
                                  className="px-2.5 py-1 rounded border border-[#103B2D]/20 font-semibold cursor-pointer"
                                >
                                  Decline
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="divide-y divide-[#103B2D]/10 dark:divide-[#D5AD59]/15">
                        {activeMembers.map((mem) => (
                          <div key={mem.userId} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-bold">{mem.name}</span> ·{' '}
                              <span className="text-[#D5AD59] font-semibold">{mem.role}</span>
                            </div>
                            {isLeader && mem.userId !== activeGroup.ownerId && mem.userId !== userId && (
                              <div className="flex items-center gap-2">
                                <select
                                  value={mem.role}
                                  onChange={async (e) => {
                                    const r = await fetch(`/api/bc/groups/${activeGroup.id}/members/${mem.userId}`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ action: 'role', role: e.target.value }),
                                    });
                                    const d = await safeParseResponseJson(r);
                                    if (d.bc) onBCChange(d.bc);
                                  }}
                                  className="px-2 py-1 rounded border border-[#103B2D]/20 bg-transparent"
                                >
                                  <option value="Member">Member</option>
                                  <option value="Moderator">Moderator</option>
                                  <option value="Admin">Admin</option>
                                </select>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const r = await fetch(`/api/bc/groups/${activeGroup.id}/members/${mem.userId}`, {
                                      method: 'POST',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ action: 'remove' }),
                                    });
                                    const d = await safeParseResponseJson(r);
                                    if (d.bc) onBCChange(d.bc);
                                  }}
                                  className="text-red-600 font-semibold cursor-pointer"
                                >
                                  Remove
                                </button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {groupSubTab === 'settings' && (
                    <div className="space-y-4 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-bold text-[#103B2D] dark:text-[#D5AD59]">Group Rules & Guidelines</div>
                        <ul className="list-disc pl-4 space-y-1 text-[#4C5B53] dark:text-[#DCE8DF]">
                          {activeGroup.rules.map((rule, i) => (
                            <li key={i}>{rule}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="text-[#4C5B53] dark:text-[#B8C8BE]">
                        Membership Cap: {activeGroup.maxMembers} · File Sharing:{' '}
                        {activeGroup.allowFileSharing ? 'Permitted' : 'Disabled'} · Age Setting:{' '}
                        {activeGroup.ageAppropriateness}
                      </div>
                      {isLeader && (
                        <div className="flex gap-2 pt-2">
                          <input
                            type="text"
                            value={grpAnnouncementDraft}
                            onChange={(e) => setGrpAnnouncementDraft(e.target.value)}
                            placeholder="Update pinned group announcement…"
                            className="flex-1 px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!grpAnnouncementDraft.trim()) return;
                              const r = await fetch(`/api/bc/groups/${activeGroup.id}/settings`, {
                                method: 'PATCH',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ pinnedAnnouncement: grpAnnouncementDraft }),
                              });
                              const d = await safeParseResponseJson(r);
                              if (d.bc) onBCChange(d.bc);
                              setGrpAnnouncementDraft('');
                            }}
                            className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer"
                          >
                            Update Pin
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })()}
          </div>
        </div>
      )}

      {/* TAB 3: PUBLIC COMMUNITY FEED */}
      {activeTab === 'community' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Feed Composer & Filters */}
          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-3.5">
              <h2 className="text-base font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Share with Community
              </h2>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#DCE8DF]/65 dark:bg-[#09271E]">
                {(['text', 'verse', 'question', 'poll'] as const).map((pt) => (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => setPostType(pt)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-semibold capitalize cursor-pointer ${
                      postType === pt
                        ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                        : ''
                    }`}
                  >
                    {pt}
                  </button>
                ))}
              </div>
              <select
                value={postTopic}
                onChange={(e) => setPostTopic(e.target.value as BCFeedTopic)}
                className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
              >
                {FEED_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                value={postContent}
                onChange={(e) => setPostContent(e.target.value)}
                placeholder="Share a reflection, study question, or encouragement…"
                className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
              />
              {postType === 'verse' && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    value={pickBookId}
                    onChange={(e) => setPickBookId(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border border-[#103B2D]/20 bg-[#FFFDF8] dark:bg-[#09271E]"
                  >
                    {BIBLE_BOOKS.map((b) => (
                      <option key={b.bookId} value={b.bookId}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={pickChapter}
                    onChange={(e) => setPickChapter(Number(e.target.value))}
                    className="w-14 px-2 py-1.5 rounded-lg border border-[#103B2D]/20 bg-transparent"
                  />
                  <input
                    type="number"
                    min={1}
                    value={pickVerse}
                    onChange={(e) => setPickVerse(Number(e.target.value))}
                    className="w-14 px-2 py-1.5 rounded-lg border border-[#103B2D]/20 bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setPostRef(buildPickedRef())}
                    className="px-2.5 py-1.5 rounded-lg border border-[#103B2D]/20 font-semibold cursor-pointer"
                  >
                    {postRef ? `Attached: ${postRef.label}` : 'Attach Verse'}
                  </button>
                </div>
              )}
              {postType === 'poll' && (
                <div className="space-y-1.5">
                  <input
                    type="text"
                    value={pollOpt1}
                    onChange={(e) => setPollOpt1(e.target.value)}
                    placeholder="Poll option 1"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    value={pollOpt2}
                    onChange={(e) => setPollOpt2(e.target.value)}
                    placeholder="Poll option 2"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    value={pollOpt3}
                    onChange={(e) => setPollOpt3(e.target.value)}
                    placeholder="Poll option 3 (optional)"
                    className="w-full px-3 py-1.5 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                  />
                </div>
              )}
              <button
                type="button"
                onClick={async () => {
                  if (!postContent.trim()) return;
                  const refToSend = postType === 'verse' ? postRef || buildPickedRef() : postRef;
                  const r = await fetch('/api/bc/posts', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                      senderId: effectiveUserId,
                      senderName: effectiveUserName,
                      content: postContent,
                      topic: postTopic,
                      postType,
                      scriptureReference: refToSend || undefined,
                      pollQuestion: postContent,
                      pollOptions: [pollOpt1, pollOpt2, pollOpt3],
                    }),
                  });
                  const d = await safeParseResponseJson(r);
                  if (d.bc) onBCChange(d.bc);
                  setPostContent('');
                  setPostRef(null);
                  setPollOpt1('');
                  setPollOpt2('');
                  setPollOpt3('');
                }}
                className="w-full py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
              >
                Publish Post
              </button>
            </div>

            <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-2.5 text-xs">
              <div className="font-bold text-[#103B2D] dark:text-[#D5AD59]">Follow Topics</div>
              <div className="flex flex-wrap gap-1.5">
                {FEED_TOPICS.map((topic) => {
                  const followed = bc.profile.followedTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={async () => {
                        const next = followed
                          ? bc.profile.followedTopics.filter((t) => t !== topic)
                          : [...bc.profile.followedTopics, topic];
                        const r = await fetch('/api/bc/profile', {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ followedTopics: next }),
                        });
                        const d = await safeParseResponseJson(r);
                        if (d.bc) onBCChange(d.bc);
                      }}
                      className={`px-2.5 py-1.5 rounded-md font-semibold cursor-pointer ${
                        followed
                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'border border-[#103B2D]/15 dark:border-[#D5AD59]/25'
                      }`}
                    >
                      {followed ? `Following · ${topic}` : `+ ${topic}`}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Feed Stream */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  'All',
                  'Following',
                  'Discover',
                  'Trending discussions',
                  'Scripture discussions',
                  'Community announcements',
                  'Saved',
                ] as const
              ).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setFeedSection(sec)}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                    feedSection === sec
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'bg-[#FFFDF8] dark:bg-[#103B2D] border border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                  }`}
                >
                  {sec}
                </button>
              ))}
              <select
                value={feedTopicFilter}
                onChange={(e) => setFeedTopicFilter(e.target.value)}
                className="px-3 py-1.5 rounded-md border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-xs"
              >
                <option value="All">All Topics</option>
                {FEED_TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            {filteredPosts.length === 0 && (
              <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
                No community posts yet. Publish a reflection, verse, question, or poll on the left — everyone in BC will see it.
              </div>
            )}

            {filteredPosts.map((post: BCPost) => {
              const bookmarked = post.bookmarkedBy.includes(effectiveUserId) || post.bookmarkedBy.includes(userId);
              const following = bc.profile.followingIds.includes(post.authorId);
              const totalVotes = post.poll
                ? post.poll.options.reduce((sum, o) => sum + o.votes.length, 0)
                : 0;
              return (
                <article
                  key={post.id}
                  className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                    <div>
                      <span className="font-bold text-sm text-[#103B2D] dark:text-[#F6F1E6]">
                        {post.authorName}
                      </span>{' '}
                      <span className="text-[#4C5B53] dark:text-[#B8C8BE]">
                        · {post.authorRole} · {post.topic} · {formatTime(post.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      {post.authorId !== userId && (
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await fetch('/api/bc/profile', {
                              method: 'PATCH',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ toggleFollowUserId: post.authorId }),
                            });
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                          }}
                          className="font-semibold underline cursor-pointer"
                        >
                          {following ? 'Following' : 'Follow'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleReportTarget('post', post.id, post.content.slice(0, 60))}
                        className="text-[#4C5B53] dark:text-[#B8C8BE] hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Flag className="w-3.5 h-3.5" />
                        <span>Report</span>
                      </button>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base leading-relaxed text-[#171C19] dark:text-[#DCE8DF]">
                    {post.content}
                  </p>

                  {post.scriptureReference &&
                    renderScriptureCard(post.scriptureReference, post.scriptureVerseText)}

                  {post.poll && (
                    <div className="space-y-2 pt-1">
                      {post.poll.options.map((opt) => {
                        const pct = totalVotes > 0 ? Math.round((opt.votes.length / totalVotes) * 100) : 0;
                        const voted = opt.votes.includes(effectiveUserId) || opt.votes.includes(userId);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={async () => {
                              const r = await fetch(`/api/bc/posts/${post.id}/vote`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  optionId: opt.id,
                                  senderId: effectiveUserId,
                                  senderName: effectiveUserName,
                                }),
                              });
                              const d = await safeParseResponseJson(r);
                              if (d.bc) onBCChange(d.bc);
                            }}
                            className={`w-full text-left px-4 py-2.5 rounded-xl border text-xs flex items-center justify-between cursor-pointer ${
                              voted
                                ? 'border-[#D5AD59] bg-[#DCE8DF]/65 dark:bg-[#09271E] font-bold'
                                : 'border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                            }`}
                          >
                            <span>{opt.text}</span>
                            <span className="font-mono-num">
                              {opt.votes.length} ({pct}%)
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Actions Row */}
                  <div className="pt-2 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {(['❤️', '🙏', '📖'] as const).map((emoji) => {
                        const count = (post.reactions[emoji] || []).length;
                        const active =
                          (post.reactions[emoji] || []).includes(effectiveUserId) ||
                          (post.reactions[emoji] || []).includes(userId);
                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={async () => {
                              const r = await fetch(`/api/bc/posts/${post.id}/react`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  emoji,
                                  senderId: effectiveUserId,
                                  senderName: effectiveUserName,
                                }),
                              });
                              const d = await safeParseResponseJson(r);
                              if (d.bc) onBCChange(d.bc);
                            }}
                            className={`px-2.5 py-1 rounded-md cursor-pointer ${
                              active
                                ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                                : 'border border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                            }`}
                          >
                            {emoji} {count}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() =>
                          setOpenCommentsPostId((cur) => (cur === post.id ? null : post.id))
                        }
                        className="px-2.5 py-1 rounded-md border border-[#103B2D]/15 dark:border-[#D5AD59]/20 font-semibold cursor-pointer"
                      >
                        Comments ({post.comments.length})
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const r = await fetch(`/api/bc/posts/${post.id}/bookmark`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              senderId: effectiveUserId,
                              senderName: effectiveUserName,
                            }),
                          });
                          const d = await safeParseResponseJson(r);
                          if (d.bc) onBCChange(d.bc);
                        }}
                        className="px-2.5 py-1 rounded-md border border-[#103B2D]/15 dark:border-[#D5AD59]/20 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        <span>{bookmarked ? 'Saved' : 'Save'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onSaveToJournal(
                            `BC Community Note · ${post.topic}`,
                            `${post.authorName}: ${post.content}`,
                            post.scriptureReference
                          )
                        }
                        className="px-2.5 py-1 rounded-md border border-[#103B2D]/15 dark:border-[#D5AD59]/20 font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <NotebookPen className="w-3.5 h-3.5" />
                        <span>Journal</span>
                      </button>
                    </div>
                  </div>

                  {openCommentsPostId === post.id && (
                    <div className="pt-3 space-y-2.5">
                      {post.comments.map((cm) => (
                        <div
                          key={cm.id}
                          className="p-3 rounded-lg bg-[#F6F1E6]/65 dark:bg-[#09271E] text-xs space-y-0.5"
                        >
                          <div className="font-bold">
                            {cm.authorName}{' '}
                            <span className="font-mono-num font-normal text-[#4C5B53] dark:text-[#B8C8BE]">
                              · {formatTime(cm.createdAt)}
                            </span>
                          </div>
                          <p>{cm.text}</p>
                        </div>
                      ))}
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={commentDrafts[post.id] || ''}
                          onChange={(e) =>
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Add a thoughtful reply…"
                          className="flex-1 px-3 py-1.5 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const txt = (commentDrafts[post.id] || '').trim();
                            if (!txt) return;
                            const r = await fetch(`/api/bc/posts/${post.id}/comments`, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                text: txt,
                                senderId: effectiveUserId,
                                senderName: effectiveUserName,
                              }),
                            });
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                            setCommentDrafts((prev) => ({ ...prev, [post.id]: '' }));
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                        >
                          Reply
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: VOICE, VIDEO CALLS & BC LIVE ROOMS */}
      {activeTab === 'calls' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Calls & BC Live Rooms
              </h2>
              <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                Voice calls, video gatherings, and hosted Bible study sessions with speaker queues and live text chat.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateCall((s) => !s)}
              className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Start Call / Live Room</span>
            </button>
          </div>

          {showCreateCall && (
            <div className="rounded-2xl border border-[#D5AD59] bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={newCallTitle}
                  onChange={(e) => setNewCallTitle(e.target.value)}
                  placeholder="Session title (e.g., Psalm 23 Fellowship)"
                  className="md:col-span-2 px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
                />
                <select
                  value={newCallMode}
                  onChange={(e) => setNewCallMode(e.target.value as 'voice' | 'video' | 'live_room')}
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
                >
                  <option value="live_room">BC Live Room (Hosted Session)</option>
                  <option value="video">Group / 1:1 Video Call</option>
                  <option value="voice">Group / 1:1 Voice Call</option>
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={newCallConsent}
                  onChange={(e) => setNewCallConsent(e.target.checked)}
                />
                <span>
                  Enable session replay recording notice (only stored with explicit participant consent)
                </span>
              </label>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateCall(false)} className="text-xs px-3 py-1.5 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await fetch('/api/bc/calls', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        senderId: effectiveUserId,
                        senderName: effectiveUserName,
                        title: newCallTitle || 'BC Fellowship Live Room',
                        mode: newCallMode,
                        scope: newCallMode === 'live_room' ? 'live_room' : 'group',
                        recordingEnabledWithConsent: newCallConsent,
                      }),
                    });
                    const d = await safeParseResponseJson(r);
                    if (d.bc) onBCChange(d.bc);
                    if (d.call) setActiveCallId(d.call.id);
                    setNewCallTitle('');
                    setShowCreateCall(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  Launch Session
                </button>
              </div>
            </div>
          )}

          {/* Active Call Stage */}
          {activeCall && (() => {
            const me = activeCall.participants.find((p) => p.userId === effectiveUserId || p.userId === userId);
            const control = async (action: string, extra?: Record<string, unknown>) => {
              const r = await fetch(`/api/bc/calls/${activeCall.id}/control`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  action,
                  senderId: effectiveUserId,
                  senderName: effectiveUserName,
                  ...extra,
                }),
              });
              const d = await safeParseResponseJson(r);
              if (d.bc) onBCChange(d.bc);
            };

            return (
              <div className="rounded-2xl border border-[#D5AD59] bg-[#09271E] text-[#F6F1E6] p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#D5AD59]">
                      {activeCall.mode === 'live_room' ? 'BC Live Room' : `${activeCall.mode} call`} · Host: {activeCall.hostName}
                      {activeCall.recordingEnabledWithConsent ? ' · Recording Notice Active' : ''}
                    </div>
                    <h3 className="mt-0.5 text-xl font-bold">{activeCall.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch(`/api/bc/calls/${activeCall.id}/end`, { method: 'POST' });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                      setActiveCallId(null);
                    }}
                    className="px-4 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <PhoneOff className="w-3.5 h-3.5" />
                    <span>End / Leave Session</span>
                  </button>
                </div>

                {localMediaNotice && (
                  <p className="text-xs text-[#DCE8DF]">{localMediaNotice}</p>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                  <div className="lg:col-span-8 space-y-4">
                    {activeCall.mode === 'video' && (
                      <video
                        ref={localVideoRef}
                        autoPlay
                        muted
                        playsInline
                        className="w-full h-52 object-cover rounded-xl bg-[#103B2D] border border-[#D5AD59]/25"
                      />
                    )}

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {activeCall.participants.map((p) => (
                        <div
                          key={p.userId}
                          className="p-3.5 rounded-xl bg-[#103B2D] border border-[#D5AD59]/25 space-y-1 text-xs"
                        >
                          <div className="font-bold flex items-center justify-between">
                            <span>{p.name}</span>
                            {p.handRaised && <Hand className="w-3.5 h-3.5 text-[#D5AD59]" />}
                          </div>
                          <div className="text-[#DCE8DF]">
                            {p.role} · {p.muted ? 'Muted' : 'Mic Live'}
                            {p.screenSharing ? ' · Sharing Screen' : ''}
                          </div>
                        </div>
                      ))}
                    </div>

                    {activeCall.speakerQueue.length > 0 && (
                      <div className="p-3 rounded-xl bg-[#103B2D] border border-[#D5AD59]/30 text-xs flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#D5AD59]">Speaker Queue:</span>
                        {activeCall.speakerQueue.map((uid) => {
                          const p = activeCall.participants.find((part) => part.userId === uid);
                          return (
                            <button
                              key={uid}
                              type="button"
                              onClick={() => control('admitSpeaker', { targetUserId: uid })}
                              className="px-2.5 py-1 rounded bg-[#D5AD59] text-[#09271E] font-semibold cursor-pointer"
                            >
                              Admit {p?.name || uid}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Call Controls */}
                    <div className="flex flex-wrap items-center gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => control('toggleMute')}
                        className="px-3.5 py-2 rounded-lg bg-[#103B2D] border border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {me?.muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                        <span>{me?.muted ? 'Unmute Mic' : 'Mute Mic'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => control('toggleCamera')}
                        className="px-3.5 py-2 rounded-lg bg-[#103B2D] border border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {me?.cameraOn ? <Video className="w-3.5 h-3.5" /> : <VideoOff className="w-3.5 h-3.5" />}
                        <span>{me?.cameraOn ? 'Camera Off' : 'Camera On'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSpeakerEnabled((s) => !s)}
                        className="px-3.5 py-2 rounded-lg bg-[#103B2D] border border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{speakerEnabled ? 'Speaker On' : 'Speaker Muted'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => control('toggleScreen')}
                        className="px-3.5 py-2 rounded-lg bg-[#103B2D] border border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <MonitorUp className="w-3.5 h-3.5" />
                        <span>{me?.screenSharing ? 'Stop Share' : 'Share Screen'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => control('toggleHand')}
                        className="px-3.5 py-2 rounded-lg bg-[#D5AD59] text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Hand className="w-3.5 h-3.5" />
                        <span>{me?.handRaised ? 'Lower Hand' : 'Raise Hand'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Live Room Chat & Shared Scripture */}
                  <div className="lg:col-span-4 rounded-xl bg-[#103B2D] border border-[#D5AD59]/25 p-4 flex flex-col justify-between space-y-3">
                    {activeCall.sharedScripture && (
                      <div className="pb-2 border-b border-[#D5AD59]/20 flex items-center justify-between text-xs">
                        <span>Spotlight: {activeCall.sharedScripture.label}</span>
                        <button
                          type="button"
                          onClick={() => onOpenReference(activeCall.sharedScripture!)}
                          className="underline text-[#D5AD59] font-semibold cursor-pointer"
                        >
                          Open Reader
                        </button>
                      </div>
                    )}
                    <div className="space-y-2 max-h-48 overflow-y-auto text-xs">
                      {activeCall.chatMessages.map((cm) => (
                        <div key={cm.id}>
                          <span className="font-bold text-[#D5AD59]">{cm.senderName}: </span>
                          <span>{cm.text}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={liveChatDraft}
                        onChange={(e) => setLiveChatDraft(e.target.value)}
                        placeholder="Session text chat…"
                        className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#09271E] border border-[#D5AD59]/25 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (!liveChatDraft.trim()) return;
                          control('chat', { chatText: liveChatDraft });
                          setLiveChatDraft('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#D5AD59] text-[#09271E] text-xs font-semibold cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Active & Historical Rooms Directory */}
          {bc.calls.length === 0 ? (
            <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
              No live rooms or calls yet. Click <strong>Start Call / Live Room</strong> above to start a real voice, video, or study session for everyone.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {bc.calls.map((c) => (
                <div
                  key={c.id}
                  className="rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 flex items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-[#D5AD59] flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5" />
                      <span>
                        {c.status === 'active' ? 'Live Now' : 'Completed'} · {c.mode.replace('_', ' ')} ·{' '}
                        {c.participants.length} participant{c.participants.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="text-base font-bold">{c.title}</div>
                    <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                      Host: {c.hostName}
                      {c.durationSeconds ? ` · ${Math.round(c.durationSeconds / 60)}m duration` : ''}
                    </div>
                  </div>
                  {c.status === 'active' && (
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await fetch(`/api/bc/calls/${c.id}/join`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ senderId: effectiveUserId, senderName: effectiveUserName }),
                        });
                        const d = await safeParseResponseJson(r);
                        if (d.bc) onBCChange(d.bc);
                        setActiveCallId(c.id);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer shrink-0"
                    >
                      Join Room
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: BC EVENTS */}
      {activeTab === 'events' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                BC Events & Fellowship Calendar
              </h2>
              <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                Scheduled Sunday studies, prayer gatherings, youth nights, and group Bible quiz challenges.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCreateEvent((s) => !s)}
              className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Schedule Event</span>
            </button>
          </div>

          {showCreateEvent && (
            <div className="rounded-2xl border border-[#D5AD59] bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={evtTitle}
                  onChange={(e) => setEvtTitle(e.target.value)}
                  placeholder="Event title…"
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                />
                <select
                  value={evtCategory}
                  onChange={(e) => setEvtCategory(e.target.value as BCEvent['category'])}
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
                >
                  <option value="Sunday Bible study">Sunday Bible study</option>
                  <option value="Weekly prayer gathering">Weekly prayer gathering</option>
                  <option value="Youth fellowship">Youth fellowship</option>
                  <option value="Bible quiz competition">Bible quiz competition</option>
                  <option value="Group reading challenge">Group reading challenge</option>
                </select>
                <select
                  value={evtGroupId}
                  onChange={(e) => setEvtGroupId(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-[#FFFDF8] dark:bg-[#09271E] text-xs"
                >
                  {bc.groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input
                  type="date"
                  value={evtDate}
                  onChange={(e) => setEvtDate(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                />
                <input
                  type="text"
                  value={evtTime}
                  onChange={(e) => setEvtTime(e.target.value)}
                  placeholder="e.g., 7:00 PM"
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                />
                <input
                  type="text"
                  value={evtDesc}
                  onChange={(e) => setEvtDesc(e.target.value)}
                  placeholder="Description…"
                  className="px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-transparent text-xs"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreateEvent(false)} className="text-xs px-3 py-1.5 cursor-pointer">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!evtTitle.trim()) return;
                    const r = await fetch('/api/bc/events', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        senderId: effectiveUserId,
                        senderName: effectiveUserName,
                        title: evtTitle,
                        description: evtDesc,
                        category: evtCategory,
                        date: evtDate,
                        time: evtTime,
                        groupId: evtGroupId,
                      }),
                    });
                    const d = await safeParseResponseJson(r);
                    if (d.bc) onBCChange(d.bc);
                    setEvtTitle('');
                    setEvtDesc('');
                    setShowCreateEvent(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                >
                  Create Event
                </button>
              </div>
            </div>
          )}

          {bc.events.length === 0 ? (
            <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
              No scheduled events yet. Click <strong>Schedule Event</strong> above to create a gathering visible to everyone in BC.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bc.events.map((ev) => {
                const myRsvp = ev.attendees.find((a) => a.userId === effectiveUserId || a.userId === userId)?.status;
              return (
                <div
                  key={ev.id}
                  className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-[#D5AD59]">
                      {ev.category} · {ev.date} · {ev.time}
                    </div>
                    <h3 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                      {ev.title}
                    </h3>
                    <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                      {ev.description}
                    </p>
                    <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                      Host: {ev.hostName}
                      {ev.groupName ? ` · ${ev.groupName}` : ''} · {ev.attendees.length} attending
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 text-xs">
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await fetch(`/api/bc/events/${ev.id}/rsvp`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            status: 'going',
                            senderId: effectiveUserId,
                            senderName: effectiveUserName,
                          }),
                        });
                        const d = await safeParseResponseJson(r);
                        if (d.bc) onBCChange(d.bc);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        myRsvp === 'going'
                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'border border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                      }`}
                    >
                      Going
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const r = await fetch(`/api/bc/events/${ev.id}/rsvp`, {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            status: 'interested',
                            senderId: effectiveUserId,
                            senderName: effectiveUserName,
                          }),
                        });
                        const d = await safeParseResponseJson(r);
                        if (d.bc) onBCChange(d.bc);
                      }}
                      className={`px-3 py-1.5 rounded-lg font-semibold cursor-pointer ${
                        myRsvp === 'interested'
                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'border border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                      }`}
                    >
                      Interested
                    </button>
                    {ev.category === 'Bible quiz competition' && (
                      <button
                        type="button"
                        onClick={onOpenQuiz}
                        className="px-3 py-1.5 rounded-lg border border-[#D5AD59] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trophy className="w-3.5 h-3.5" /> Quiz
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
          )}
        </div>
      )}

      {/* TAB 6: PROFILE, PRIVACY, NOTIFICATIONS & SAFETY */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-6 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
              <Lock className="w-4 h-4" />
              <span>BC Member Profile & Safety Defaults</span>
            </div>
            <h2 className="text-xl font-bold">{bc.profile.displayName}</h2>
            <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
              Following: {bc.profile.followingIds.length} · Followers: {bc.profile.followersCount}
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Short Biography</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={bioDraft}
                    onChange={(e) => setBioDraft(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      const r = await fetch('/api/bc/profile', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ bio: bioDraft }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                      flashNotice('BC profile bio saved.');
                    }}
                    className="px-3 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Age-Appropriate Safety Tier</label>
                  <select
                    value={bc.profile.ageGroup}
                    onChange={async (e) => {
                      const r = await fetch('/api/bc/profile', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ageGroup: e.target.value }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-[#FFFDF8] dark:bg-[#09271E]"
                  >
                    <option value="adult">Adult Member</option>
                    <option value="youth">Youth (Private by default · Restricted DMs)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold mb-1">Who Can Message Me</label>
                  <select
                    value={bc.profile.allowMessagesFrom}
                    onChange={async (e) => {
                      const r = await fetch('/api/bc/profile', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ allowMessagesFrom: e.target.value }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 bg-[#FFFDF8] dark:bg-[#09271E]"
                  >
                    <option value="everyone">Everyone in BC</option>
                    <option value="groups">Shared Group Members Only</option>
                    <option value="followers">People I Follow Only</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  checked={bc.profile.isPrivateProfile}
                  onChange={async (e) => {
                    const r = await fetch('/api/bc/profile', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ isPrivateProfile: e.target.checked }),
                    });
                    const d = await safeParseResponseJson(r);
                    if (d.bc) onBCChange(d.bc);
                  }}
                />
                <span>Private Profile (hide personal activity from non-followers)</span>
              </label>

              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={bc.profile.showActivityStatus}
                  onChange={async (e) => {
                    const r = await fetch('/api/bc/profile', {
                      method: 'PATCH',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ showActivityStatus: e.target.checked }),
                    });
                    const d = await safeParseResponseJson(r);
                    if (d.bc) onBCChange(d.bc);
                  }}
                />
                <span>Show active status & read receipts</span>
              </label>
            </div>
          </section>

          <section className="lg:col-span-6 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4 text-xs">
            <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              Notification Controls & Quiet Hours
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  ['messages', 'Direct & Group Messages'],
                  ['groups', 'Group Invites & Approvals'],
                  ['replies', 'Replies & Mentions'],
                  ['events', 'Event Reminders'],
                  ['calls', 'Call & Live Room Invites'],
                  ['community', 'Community Feed Posts'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={bc.notificationPrefs[key]}
                    onChange={async (e) => {
                      const r = await fetch('/api/bc/notifications/prefs', {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ [key]: e.target.checked }),
                      });
                      const d = await safeParseResponseJson(r);
                      if (d.bc) onBCChange(d.bc);
                    }}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <label className="flex items-center gap-2 pt-2 border-t border-[#103B2D]/10">
              <input
                type="checkbox"
                checked={bc.notificationPrefs.quietHoursEnabled}
                onChange={async (e) => {
                  const r = await fetch('/api/bc/notifications/prefs', {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ quietHoursEnabled: e.target.checked }),
                  });
                  const d = await safeParseResponseJson(r);
                  if (d.bc) onBCChange(d.bc);
                }}
              />
              <span>
                Enable Quiet Hours ({bc.notificationPrefs.quietStart} – {bc.notificationPrefs.quietEnd})
              </span>
            </label>
          </section>
        </div>
      )}

      {/* TAB 7: BC ADMIN CONSOLE */}
      {activeTab === 'admin' && !adminToken && (
        <div className="max-w-md mx-auto py-8">
          <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
              <Lock className="w-4 h-4" />
              <span>Protected Console</span>
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                BC Admin Access
              </h2>
              <p className="mt-1 text-xs text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                Enter your administrator password to open moderation controls, safety reports, and governance logs.
              </p>
            </div>
            <form onSubmit={handleUnlockAdmin} className="space-y-4">
              <div>
                <label htmlFor="bc-admin-password" className="block text-xs font-semibold mb-1.5">
                  Administrator Password
                </label>
                <input
                  id="bc-admin-password"
                  type="password"
                  value={adminPasswordDraft}
                  onChange={(e) => {
                    setAdminPasswordDraft(e.target.value);
                    if (adminError) setAdminError('');
                  }}
                  placeholder="Password"
                  autoComplete="current-password"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
                />
              </div>
              {adminError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-300">{adminError}</p>
              )}
              <button
                type="submit"
                disabled={adminUnlocking || !adminPasswordDraft.trim()}
                className="w-full py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>{adminUnlocking ? 'Verifying…' : 'Unlock BC Admin'}</span>
              </button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'admin' && adminToken && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#D5AD59]">
                  BC Admin Console · Safety, Moderation & Community Health
                </div>
                <h2 className="mt-1 text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  Governance Overview
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAdminToken('');
                  setAdminOverview(null);
                  setAdminPasswordDraft('');
                  setAdminError('');
                }}
                className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Admin</span>
              </button>
            </div>
            <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
              Privacy safeguard: Administrators do not have unrestricted access to private direct messages. Moderation reviews apply strictly to submitted safety reports and logged administrative actions.
            </p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: 'Active Chats', val: bc.conversations.length },
              { label: 'BC Groups', val: bc.groups.length },
              { label: 'Community Posts', val: bc.posts.length },
              { label: 'Live & Past Calls', val: bc.calls.length },
              { label: 'Open Safety Reports', val: bc.reports.filter((r) => r.status === 'open').length },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-4"
              >
                <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">{stat.label}</div>
                <div className="mt-1 text-2xl font-bold font-mono-num">{stat.val}</div>
              </div>
            ))}
          </div>

          {adminOverview?.stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Bible Books Indexed', val: adminOverview.stats.booksCount },
                { label: 'Quiz Bank Questions', val: adminOverview.stats.quizQuestionsCount },
                { label: 'Academy Courses', val: adminOverview.stats.coursesCount },
                { label: 'AI Study Threads', val: adminOverview.stats.aiConversationsCount },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-4"
                >
                  <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">{item.label}</div>
                  <div className="mt-1 text-xl font-bold font-mono-num">{item.val}</div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
            <h3 className="text-base font-bold">Safety Reports Queue</h3>
            {bc.reports.length === 0 ? (
              <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                No open or historical safety reports. Reports submitted from Chats, Groups, or Community Feed appear here.
              </p>
            ) : (
              <div className="divide-y divide-[#103B2D]/10 dark:divide-[#D5AD59]/15 text-xs">
                {bc.reports.map((rep) => (
                  <div key={rep.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="font-bold">
                        {rep.targetType.toUpperCase()} · {rep.summary}{' '}
                        <span className="text-[#D5AD59]">({rep.status})</span>
                      </div>
                      <div className="text-[#4C5B53] dark:text-[#B8C8BE]">
                        Reported by {rep.reporterName} · Reason: {rep.reason}
                      </div>
                    </div>
                    {rep.status === 'open' && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await fetch(`/api/bc/reports/${rep.id}`, {
                              method: 'PATCH',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${adminToken}`,
                              },
                              body: JSON.stringify({ status: 'resolved', resolutionNote: 'Actioned by BC Moderator' }),
                            });
                            if (r.status === 401) {
                              setAdminToken('');
                              setAdminOverview(null);
                              setAdminError('Administrator session expired. Please unlock again.');
                              return;
                            }
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                            await loadAdminOverview(adminToken);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const r = await fetch(`/api/bc/reports/${rep.id}`, {
                              method: 'PATCH',
                              headers: {
                                'Content-Type': 'application/json',
                                Authorization: `Bearer ${adminToken}`,
                              },
                              body: JSON.stringify({ status: 'dismissed', resolutionNote: 'No violation found' }),
                            });
                            if (r.status === 401) {
                              setAdminToken('');
                              setAdminOverview(null);
                              setAdminError('Administrator session expired. Please unlock again.');
                              return;
                            }
                            const d = await safeParseResponseJson(r);
                            if (d.bc) onBCChange(d.bc);
                            await loadAdminOverview(adminToken);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 font-semibold cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {adminOverview && adminOverview.auditLogs.length > 0 && (
            <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-3">
              <h3 className="text-base font-bold">Recent Audit Logs</h3>
              <div className="divide-y divide-[#103B2D]/10 dark:divide-[#D5AD59]/15 text-xs">
                {adminOverview.auditLogs.map((log) => (
                  <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold">{log.actor}</span> · {log.action}
                    </div>
                    <div className="text-[#4C5B53] dark:text-[#B8C8BE] font-mono-num">
                      {log.module} · {new Date(log.timestamp).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
