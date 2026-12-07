export type TranslationId = 'KJV' | 'WEB' | 'ASV' | 'BBE';

export type ReadingLevel = 'beginner' | 'intermediate' | 'advanced';

export type ThemeMode = 'light' | 'dark';

export type AppModule =
  | 'home'
  | 'reader'
  | 'ai'
  | 'quiz'
  | 'games'
  | 'prayer'
  | 'meditation'
  | 'explorer'
  | 'academy'
  | 'videos'
  | 'journal'
  | 'fellowship'
  | 'profile'
  | 'settings';

export type GameTemplate =
  | 'Adventure'
  | 'Exploration'
  | 'Trivia'
  | 'Puzzle'
  | 'Timeline'
  | 'Strategy'
  | 'Matching'
  | 'Decision Making'
  | 'Word Game';

export interface BibleBook {
  bookId: string;
  name: string;
  testament: 'old' | 'new';
  category: string;
  bookNumber: number;
  chapterCount: number;
  author: string;
  era: string;
  description: string;
  historicalBackground: string;
  mainThemes: string[];
  keyCharacters: string[];
  gameId: string;
  gameTitle: string;
  gameTemplate: GameTemplate;
}

export interface BibleVerse {
  translationId: TranslationId;
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  text: string;
  reference: string;
}

export interface ChapterPayload {
  book: BibleBook;
  chapter: number;
  translation: TranslationId;
  verses: BibleVerse[];
  source: 'local' | 'live';
}

export interface ScriptureReference {
  bookId: string;
  bookName: string;
  chapter: number;
  verseStart: number;
  verseEnd?: number;
  label: string;
}

export type AIMode = 'Explain' | 'Interpret' | 'Compare' | 'Research' | 'Apply' | 'Study';

export type AIEngineMode = 'online' | 'offline';

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant';
  mode?: AIMode;
  engineMode?: AIEngineMode;
  engineLabel?: string;
  content: string;
  sections?: {
    title: string;
    simpleExplanation?: string;
    context?: string;
    deeperUnderstanding?: string;
    realLifeApplication?: string;
    perspectivesNote?: string;
  };
  deepStudy?: {
    passageOverview: string;
    historicalContext: string;
    literaryStructure: string;
    importantWords: { word: string; original: string; meaning: string }[];
    interpretivePerspectives: string[];
    practicalApplications: string[];
    furtherReading: string[];
  };
  references: ScriptureReference[];
  followUpQuestions: string[];
  selectedPassage?: string;
  createdAt: string;
}

export interface AIConversation {
  id: string;
  title: string;
  contextRef?: string;
  messages: AIMessage[];
  updatedAt: string;
}

export type QuizQuestionType =
  | 'multiple_choice'
  | 'true_false'
  | 'fill_blank'
  | 'scripture_id'
  | 'arrange_events'
  | 'match_characters';

export interface QuizQuestionClient {
  id: string;
  type: QuizQuestionType;
  testament?: 'old' | 'new';
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  points: number;
  topic: string;
  prompt: string;
  options: string[];
  referenceHint?: string;
  verified?: boolean;
}

export interface QuizQuestionServer extends QuizQuestionClient {
  correctIndex: number;
  explanation: string;
  scriptureReference: ScriptureReference;
}

export interface DailyQuizRecord {
  quizId: string;
  date: string;
  status: 'verified';
  source: 'ai_verified' | 'scripture_verified' | 'hybrid_verified';
  oldTestamentCount: number;
  newTestamentCount: number;
  verifiedAt: string;
  notice?: string;
  questions: QuizQuestionServer[];
}

export interface QuizSubmissionResult {
  quizId: string;
  date: string;
  totalQuestions: number;
  correctCount: number;
  score: number;
  maxScore: number;
  alreadySubmitted: boolean;
  breakdown: {
    questionId: string;
    prompt: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    pointsEarned: number;
    explanation: string;
    scriptureReference: ScriptureReference;
  }[];
}

export interface QuizAttemptSummary {
  quizId: string;
  date: string;
  score: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  submittedAt: string;
}

export interface GameChallenge {
  id: string;
  stageTitle: string;
  challengeType: 'order' | 'decision' | 'quiz' | 'match' | 'word';
  narrative: string;
  prompt: string;
  options: string[];
  correctAnswer: string | string[];
  explanation: string;
  scriptureRef: ScriptureReference;
}

export interface BibleGameDetail {
  gameId: string;
  bookId: string;
  bookName: string;
  title: string;
  template: GameTemplate;
  difficulty: 'Accessible' | 'Moderate' | 'Scholarly';
  objective: string;
  instructions: string;
  learningObjectives: string[];
  challenges: GameChallenge[];
}

export interface GameProgress {
  gameId: string;
  bookId: string;
  unlocked: boolean;
  completed: boolean;
  highestScore: number;
  xpEarned: number;
  masteryLevel: number;
  updatedAt: string;
}

export type PrayerCategory =
  | 'Gratitude'
  | 'Wisdom'
  | 'Family'
  | 'Forgiveness'
  | 'Strength'
  | 'Guidance'
  | 'Peace'
  | 'School and learning'
  | 'Personal growth'
  | 'General prayer';

export interface PrayerEntry {
  id: string;
  category: PrayerCategory;
  title: string;
  prayer: string;
  supportingVerses: ScriptureReference[];
  reflection: string;
  personalNote?: string;
  isPrivate: boolean;
  createdAt: string;
}

export type MeditationMode =
  | 'Stillness'
  | 'Gratitude'
  | 'Scripture Focus'
  | 'Character Reflection'
  | 'Silent Reflection';

export interface MeditationSessionRecord {
  id: string;
  mode: MeditationMode;
  scriptureRef: string;
  durationMinutes: number;
  ambience: string;
  takeaway: string;
  completedAt: string;
}

export interface BiblicalLocation {
  id: string;
  name: string;
  type?: 'City' | 'Mountain' | 'Region' | 'Water';
  region: string;
  era: string;
  xPercent: number;
  yPercent: number;
  summary: string;
  historicalContext: string;
  reconstructionImage?: string;
  reconstructionLabel?: string;
  eventsHere?: string[];
  relatedPeople: string[];
  scriptures: ScriptureReference[];
  aiQuestions?: string[];
}

export interface BiblicalCharacter {
  id: string;
  name: string;
  role: string;
  era: string;
  family: string;
  biography: string;
  importantEvents: string[];
  relationships: string[];
  lessons: string[];
  scriptures: ScriptureReference[];
  aiQuestions: string[];
}

export interface BiblicalEventStep {
  stepNumber: number;
  title: string;
  narrative: string;
  biblicalRecordNote: string;
  locationLabel?: string;
  scriptures: ScriptureReference[];
  aiPrompts: string[];
}

export interface BiblicalEvent {
  id: string;
  title: string;
  subtitle: string;
  era: string;
  locationIds: string[];
  characterIds: string[];
  summary: string;
  reconstructionImage?: string;
  reconstructionNotice: string;
  achievementTitle: string;
  steps: BiblicalEventStep[];
  challenge: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
    scriptureRef: ScriptureReference;
  };
}

export interface DiscoveryMission {
  id: string;
  title: string;
  theme: string;
  description: string;
  achievementTitle: string;
  xpReward: number;
  clues: {
    id: string;
    prompt: string;
    options: string[];
    correctIndex: number;
    scriptureHint: ScriptureReference;
    explanation: string;
  }[];
}

export interface TimelinePeriod {
  id: string;
  era: string;
  dateRange: string;
  title: string;
  summary: string;
  keyPeople: string[];
  associatedBooks: string[];
  scriptures: ScriptureReference[];
}

export interface AcademyLesson {
  id: string;
  title: string;
  durationMinutes: number;
  summary: string;
  content: string[];
  scriptureAnchor: ScriptureReference;
  knowledgeCheck: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  };
}

export interface AcademyCourse {
  id: string;
  title: string;
  level: ReadingLevel;
  estimatedMinutes: number;
  objectives: string[];
  description: string;
  lessons: AcademyLesson[];
}

export interface EducationalVideo {
  id: string;
  title: string;
  creator: string;
  source: string;
  category:
    | 'Bible Book Videos'
    | 'Character Documentaries'
    | 'Scripture Explanations'
    | 'History & Archaeology'
    | 'Animated Bible Education';
  duration: string;
  description: string;
  bookId: string;
  relatedRef: ScriptureReference;
  externalUrl: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  attachedVerse?: {
    reference: string;
    text: string;
    bookId: string;
    chapter: number;
    verse: number;
  };
  tags: string[];
  entryType: 'Note' | 'Reflection' | 'Prayer' | 'Meditation';
  isPrivate: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FellowshipPost {
  id: string;
  authorName: string;
  authorRole: string;
  content: string;
  scriptureRef?: string;
  createdAt: string;
  reported?: boolean;
}

export interface FellowshipRoom {
  id: string;
  name: string;
  topic: string;
  readingPlan: string;
  groupScripture: ScriptureReference;
  moderator: string;
  memberCount: number;
  discussionQuestions: string[];
  posts: FellowshipPost[];
}

export interface BookmarkItem {
  id: string;
  bookId: string;
  bookName: string;
  chapter: number;
  verse: number;
  reference: string;
  text: string;
  createdAt: string;
}

export interface HighlightItem {
  id: string;
  bookId: string;
  chapter: number;
  verse: number;
  color: 'gold' | 'sage' | 'amber';
  createdAt: string;
}

export interface UserPreferences {
  translation: TranslationId;
  theme: ThemeMode;
  fontSize: number;
  readingLevel: ReadingLevel;
  interests: string[];
  dailyReminder: boolean;
  reminderTime: string;
  reducedMotion: boolean;
}

export interface UserProfile {
  id: string;
  displayName: string;
  email: string;
  isGuest: boolean;
  onboarded: boolean;
  role: 'user' | 'Super Administrator' | 'Content Administrator' | 'Community Moderator';
  preferences: UserPreferences;
  statistics: {
    chaptersCompleted: number;
    booksStarted: number;
    quizPoints: number;
    currentStreak: number;
    gamesCompleted: number;
    meditationMinutes: number;
  };
  lastRead: {
    bookId: string;
    chapter: number;
    verse?: number;
  };
}

export type BCCategory =
  | 'Bible study'
  | 'Youth fellowship'
  | 'Families'
  | 'Church communities'
  | 'Prayer partnerships'
  | 'Bible World exploration'
  | 'General discussions'
  | 'Learning groups';

export type BCFeedTopic =
  | 'Bible study'
  | 'Prayer and encouragement'
  | 'Youth fellowship'
  | 'Christian learning'
  | 'Bible history'
  | 'Family fellowship'
  | 'General community';

export interface BCProfile {
  userId: string;
  displayName: string;
  bio: string;
  ageGroup: 'adult' | 'youth';
  isPrivateProfile: boolean;
  allowMessagesFrom: 'everyone' | 'groups' | 'followers';
  showActivityStatus: boolean;
  guidelinesAccepted: boolean;
  interests: string[];
  followedTopics: BCFeedTopic[];
  visibleCommunities: string[];
  followingIds: string[];
  followersCount: number;
  blockedUserIds: string[];
  mutedConversationIds: string[];
}

export type BCGroupPollCategory = 'Study time' | 'Discussion topic' | 'Prayer request';

export interface BCGroupPoll {
  question: string;
  category: BCGroupPollCategory;
  allowMultiple?: boolean;
  closed?: boolean;
  options: BCPostPollOption[];
}

export interface BCMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  type: 'text' | 'scripture' | 'voice' | 'media' | 'document' | 'poll';
  text: string;
  scriptureReference?: ScriptureReference;
  scriptureVerseText?: string;
  poll?: BCGroupPoll;
  mediaName?: string;
  mediaDataUrl?: string;
  durationSeconds?: number;
  replyToId?: string;
  replyToPreview?: string;
  forwardedFrom?: string;
  reactions: Record<string, string[]>;
  pinned?: boolean;
  readBy: string[];
  createdAt: string;
  editedAt?: string;
  deletedAt?: string;
}

export interface BCConversation {
  id: string;
  type: 'direct' | 'group_chat';
  title: string;
  subtitle?: string;
  participantIds: string[];
  participantNames: string[];
  muted: boolean;
  archived: boolean;
  messages: BCMessage[];
  updatedAt: string;
}

export interface BCGroupMember {
  userId: string;
  name: string;
  role: 'Owner' | 'Admin' | 'Moderator' | 'Member';
  status: 'active' | 'pending';
  joinedAt: string;
}

export interface BCGroup {
  id: string;
  name: string;
  description: string;
  category: BCCategory;
  language: string;
  ageAppropriateness: 'all' | 'youth' | 'adult';
  visibility: 'public' | 'private' | 'invite-only';
  ownerId: string;
  maxMembers: number;
  requireApproval: boolean;
  allowFileSharing: boolean;
  inviteCode: string;
  rules: string[];
  pinnedAnnouncement?: string;
  readingPlanTitle?: string;
  readingPlanRef?: ScriptureReference;
  members: BCGroupMember[];
  messages: BCMessage[];
  createdAt: string;
}

export interface BCPostPollOption {
  id: string;
  text: string;
  votes: string[];
}

export interface BCPostComment {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface BCPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  topic: BCFeedTopic;
  feedSection: 'Discover' | 'Trending discussions' | 'Scripture discussions' | 'Community announcements';
  postType: 'text' | 'verse' | 'question' | 'poll';
  content: string;
  scriptureReference?: ScriptureReference;
  scriptureVerseText?: string;
  mediaDataUrl?: string;
  poll?: {
    question: string;
    options: BCPostPollOption[];
  };
  reactions: Record<string, string[]>;
  comments: BCPostComment[];
  bookmarkedBy: string[];
  createdAt: string;
}

export interface BCCallParticipant {
  userId: string;
  name: string;
  role: 'Host' | 'Co-Host' | 'Participant';
  muted: boolean;
  cameraOn: boolean;
  screenSharing: boolean;
  handRaised: boolean;
}

export interface BCCallSession {
  id: string;
  title: string;
  mode: 'voice' | 'video' | 'live_room';
  scope: 'direct' | 'group' | 'live_room';
  hostId: string;
  hostName: string;
  status: 'active' | 'ended';
  sharedScripture?: ScriptureReference;
  recordingEnabledWithConsent: boolean;
  participants: BCCallParticipant[];
  speakerQueue: string[];
  chatMessages: { id: string; senderName: string; text: string; createdAt: string }[];
  startedAt: string;
  endedAt?: string;
  durationSeconds?: number;
}

export interface BCEvent {
  id: string;
  title: string;
  description: string;
  category:
    | 'Sunday Bible study'
    | 'Weekly prayer gathering'
    | 'Youth fellowship'
    | 'Bible quiz competition'
    | 'Group reading challenge';
  date: string;
  time: string;
  hostName: string;
  groupId?: string;
  groupName?: string;
  callRoomId?: string;
  attendees: { userId: string; name: string; status: 'going' | 'interested' }[];
  createdAt: string;
}

export interface BCNotification {
  id: string;
  category: 'message' | 'group' | 'reply' | 'event' | 'call' | 'community';
  title: string;
  body: string;
  targetTab: 'chats' | 'groups' | 'community' | 'calls' | 'events';
  targetId?: string;
  read: boolean;
  createdAt: string;
}

export interface BCNotificationPrefs {
  messages: boolean;
  groups: boolean;
  replies: boolean;
  events: boolean;
  calls: boolean;
  community: boolean;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  muteAll: boolean;
}

export interface BCReportItem {
  id: string;
  targetType: 'message' | 'group' | 'post' | 'user';
  targetId: string;
  summary: string;
  reason: string;
  reporterName: string;
  status: 'open' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: string;
}

export interface BCStatePayload {
  profile: BCProfile;
  conversations: BCConversation[];
  groups: BCGroup[];
  posts: BCPost[];
  calls: BCCallSession[];
  events: BCEvent[];
  notifications: BCNotification[];
  notificationPrefs: BCNotificationPrefs;
  reports: BCReportItem[];
}

export interface AppStatePayload {
  user: UserProfile;
  completedChapters: string[];
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  journalEntries: JournalEntry[];
  savedPrayers: PrayerEntry[];
  meditationHistory: MeditationSessionRecord[];
  quizHistory: QuizAttemptSummary[];
  gameProgress: Record<string, GameProgress>;
  completedLessons: string[];
  generatedCourseLessons?: Record<string, AcademyLesson[]>;
  academyCourses?: AcademyCourse[];
  completedMissions: string[];
  conversations: AIConversation[];
  fellowshipRooms: FellowshipRoom[];
  bc: BCStatePayload;
}
