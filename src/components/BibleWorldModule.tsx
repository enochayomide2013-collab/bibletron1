import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flag,
  Info,
  MapPin,
  Minus,
  NotebookPen,
  Plus,
  RotateCcw,
  Sparkles,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import {
  BIBLE_WORLD_LOCATIONS,
  BIBLICAL_CHARACTERS,
  BIBLICAL_EVENTS,
  DISCOVERY_MISSIONS,
} from '../data/bibleWorldData.ts';
import { TIMELINE_PERIODS } from '../data/ecosystemData.ts';
import { resilientFetch, safeParseResponseJson } from '../utils/safeJson.ts';
import {
  BiblicalCharacter,
  BiblicalEvent,
  BiblicalLocation,
  DiscoveryMission,
  ScriptureReference,
} from '../types/bibletron.ts';

type WorldSection = 'locations' | 'characters' | 'events' | 'timeline' | 'missions';

interface BibleWorldModuleProps {
  completedMissions: string[];
  onMissionsUpdated: (completedMissions: string[]) => void;
  onOpenReference: (ref: ScriptureReference) => void;
  onAskAI: (question: string, ref?: ScriptureReference) => void;
  onWatchVideos: (bookId?: string) => void;
  onGoToQuiz: () => void;
  onSaveToJournal: (title: string, content: string, ref?: ScriptureReference) => void;
}

const ZOOM_LEVELS = [1, 1.35, 1.75];

export const BibleWorldModule: React.FC<BibleWorldModuleProps> = ({
  completedMissions,
  onMissionsUpdated,
  onOpenReference,
  onAskAI,
  onWatchVideos,
  onGoToQuiz,
  onSaveToJournal,
}) => {
  const [section, setSection] = useState<WorldSection>('locations');

  // A. Locations state
  const [locationFilter, setLocationFilter] = useState<'All' | 'City' | 'Mountain' | 'Water' | 'Region'>('All');
  const [selectedLocationId, setSelectedLocationId] = useState<string>(BIBLE_WORLD_LOCATIONS[0].id);
  const [zoomIdx, setZoomIdx] = useState<number>(0);

  // B. Characters state
  const [selectedCharacterId, setSelectedCharacterId] = useState<string>(BIBLICAL_CHARACTERS[0].id);

  // C. Events state
  const [selectedEventId, setSelectedEventId] = useState<string>('moses_exodus');
  const [eventStepIdx, setEventStepIdx] = useState<number>(0);
  const [eventChallengeChoice, setEventChallengeChoice] = useState<number | null>(null);
  const [eventChallengeResult, setEventChallengeResult] = useState<{
    passed: boolean;
    explanation: string;
    achievementTitle: string | null;
  } | null>(null);
  const [submittingEvent, setSubmittingEvent] = useState(false);

  // D. Timeline filter
  const [timelineFilter, setTimelineFilter] = useState<string>('');

  // E. Missions state
  const [selectedMissionId, setSelectedMissionId] = useState<string>(DISCOVERY_MISSIONS[0].id);
  const [missionAnswers, setMissionAnswers] = useState<Record<string, number>>({});
  const [missionResult, setMissionResult] = useState<{
    passed: boolean;
    correctCount: number;
    totalClues: number;
    achievementTitle: string | null;
    breakdown: {
      clueId: string;
      isCorrect: boolean;
      correctIndex: number;
      explanation: string;
      scriptureHint: ScriptureReference;
    }[];
  } | null>(null);
  const [submittingMission, setSubmittingMission] = useState(false);

  const visibleLocations = useMemo(() => {
    if (locationFilter === 'All') return BIBLE_WORLD_LOCATIONS;
    return BIBLE_WORLD_LOCATIONS.filter((l) => l.type === locationFilter);
  }, [locationFilter]);

  const selectedLocation: BiblicalLocation =
    BIBLE_WORLD_LOCATIONS.find((l) => l.id === selectedLocationId) ?? BIBLE_WORLD_LOCATIONS[0];

  const selectedCharacter: BiblicalCharacter =
    BIBLICAL_CHARACTERS.find((c) => c.id === selectedCharacterId) ?? BIBLICAL_CHARACTERS[0];

  const selectedEvent: BiblicalEvent =
    BIBLICAL_EVENTS.find((e) => e.id === selectedEventId) ?? BIBLICAL_EVENTS[0];

  const selectedMission: DiscoveryMission =
    DISCOVERY_MISSIONS.find((m) => m.id === selectedMissionId) ?? DISCOVERY_MISSIONS[0];

  const filteredTimeline = useMemo(() => {
    const q = timelineFilter.trim().toLowerCase();
    if (!q) return TIMELINE_PERIODS;
    return TIMELINE_PERIODS.filter(
      (tp) =>
        tp.era.toLowerCase().includes(q) ||
        tp.title.toLowerCase().includes(q) ||
        tp.summary.toLowerCase().includes(q) ||
        tp.keyPeople.some((p) => p.toLowerCase().includes(q)) ||
        tp.associatedBooks.some((b) => b.toLowerCase().includes(q))
    );
  }, [timelineFilter]);

  const unlockedCount = completedMissions.length;
  const zoomScale = ZOOM_LEVELS[zoomIdx] ?? 1;

  const findCharacterIdByName = (name: string): string | undefined => {
    const lower = name.toLowerCase();
    return BIBLICAL_CHARACTERS.find(
      (c) => c.id === lower || c.name.toLowerCase().includes(lower)
    )?.id;
  };

  const handleSelectEvent = (evId: string) => {
    setSelectedEventId(evId);
    setEventStepIdx(0);
    setEventChallengeChoice(null);
    setEventChallengeResult(null);
  };

  const handleSubmitEventChallenge = async () => {
    if (eventChallengeChoice === null) return;
    setSubmittingEvent(true);
    try {
      const r = await resilientFetch('/api/bible-world/events/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          selectedIndex: eventChallengeChoice,
        }),
      });
      const data = await safeParseResponseJson(r);
      if (!r.ok) {
        throw new Error(data?.error || 'Could not evaluate event challenge.');
      }
      setEventChallengeResult({
        passed: Boolean(data.passed),
        explanation: data.explanation || selectedEvent.challenge.explanation,
        achievementTitle: data.achievementTitle || null,
      });
      if (Array.isArray(data.completedMissions)) {
        onMissionsUpdated(data.completedMissions);
      }
    } catch (err: unknown) {
      setEventChallengeResult({
        passed: false,
        explanation: err instanceof Error ? err.message : 'Unable to check answer right now.',
        achievementTitle: null,
      });
    } finally {
      setSubmittingEvent(false);
    }
  };

  const handleSubmitMission = async () => {
    setSubmittingMission(true);
    try {
      const r = await resilientFetch('/api/bible-world/missions/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          missionId: selectedMission.id,
          answers: missionAnswers,
        }),
      });
      const data = await safeParseResponseJson(r);
      if (!r.ok) {
        throw new Error(data?.error || 'Could not verify discovery mission.');
      }
      setMissionResult(data);
      if (Array.isArray(data.completedMissions)) {
        onMissionsUpdated(data.completedMissions);
      }
    } catch {
      // keep existing UI ready for retry without throwing unhandled rejection
    } finally {
      setSubmittingMission(false);
    }
  };

  const currentStep = selectedEvent.steps[eventStepIdx] ?? selectedEvent.steps[0];
  const isEventFinished = completedMissions.includes(`event_${selectedEvent.id}`);
  const isMissionFinished = completedMissions.includes(selectedMission.id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      {/* Header & Section Switcher */}
      <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
              <Compass className="w-4 h-4" />
              <span>BIBLETRON — BIBLE WORLD · Interactive Atlas & Learning Museum</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#103B2D] dark:text-[#F6F1E6]">
              Explore Locations, People, Events & Timelines
            </h1>
            <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF] max-w-3xl">
              Step into the geography and history behind Scripture. Historical reconstructions are explicitly labeled to separate verified biblical text from artistic interpretation.
            </p>
          </div>
          <div className="text-xs font-mono-num text-[#103B2D] dark:text-[#D5AD59] font-semibold shrink-0">
            Achievements Unlocked: {unlockedCount}
          </div>
        </div>

        {/* 5 Primary Sections */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 pt-4">
          {(
            [
              { id: 'locations', label: 'A. Location Explorer', icon: MapPin },
              { id: 'characters', label: 'B. Character Explorer', icon: Users },
              { id: 'events', label: 'C. Event Explorer', icon: Flag },
              { id: 'timeline', label: 'D. Biblical Timeline', icon: Clock },
              { id: 'missions', label: 'E. Discovery Missions', icon: Award },
            ] as { id: WorldSection; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                    : 'border border-[#103B2D]/15 dark:border-[#D5AD59]/25 text-[#171C19] dark:text-[#DCE8DF] hover:bg-[#DCE8DF]/60 dark:hover:bg-[#09271E]/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION A: LOCATION EXPLORER */}
      {section === 'locations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            {/* Map Toolbar: Filter + Zoom */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {(['All', 'City', 'Mountain', 'Water', 'Region'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setLocationFilter(cat)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      locationFilter === cat
                        ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                        : 'bg-[#FFFDF8] dark:bg-[#103B2D] border border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomIdx((z) => Math.max(0, z - 1))}
                  disabled={zoomIdx === 0}
                  aria-label="Zoom out map"
                  className="p-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] disabled:opacity-40 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono-num px-2">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomIdx((z) => Math.min(ZOOM_LEVELS.length - 1, z + 1))}
                  disabled={zoomIdx === ZOOM_LEVELS.length - 1}
                  aria-label="Zoom in map"
                  className="p-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] disabled:opacity-40 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                {zoomIdx > 0 && (
                  <button
                    type="button"
                    onClick={() => setZoomIdx(0)}
                    aria-label="Reset map zoom"
                    className="p-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Interactive Zoomable Map Container */}
            <div className="rounded-2xl overflow-auto border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#DCE8DF] dark:bg-[#09271E] max-h-[540px]">
              <div
                style={{
                  transform: `scale(${zoomScale})`,
                  transformOrigin: 'center center',
                }}
                className="relative transition-transform duration-200 min-h-[380px] sm:min-h-[470px]"
              >
                <img
                  src="/src/assets/images/world_explorer_map_1796567475295.jpg"
                  alt="Interactive biblical world map covering Egypt, Sinai, Judea, Galilee, and Syria"
                  referrerPolicy="no-referrer"
                  className="w-full h-[380px] sm:h-[470px] object-cover block"
                />
                {visibleLocations.map((loc) => {
                  const active = selectedLocation.id === loc.id;
                  return (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => setSelectedLocationId(loc.id)}
                      style={{ left: `${loc.xPercent}%`, top: `${loc.yPercent}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 shadow-md whitespace-nowrap cursor-pointer transition-transform ${
                        active
                          ? 'bg-[#D5AD59] text-[#09271E] scale-110 z-20 ring-2 ring-[#FFFDF8]'
                          : 'bg-[#103B2D]/95 text-[#F6F1E6] hover:scale-105 z-10'
                      }`}
                    >
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span>{loc.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Location Directory Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {visibleLocations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => setSelectedLocationId(loc.id)}
                  className={`text-left px-3 py-2.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                    selectedLocation.id === loc.id
                      ? 'border-[#D5AD59] bg-[#DCE8DF]/65 dark:bg-[#09271E] font-semibold'
                      : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D]'
                  }`}
                >
                  <div className="text-[11px] text-[#4C5B53] dark:text-[#D5AD59]">
                    {loc.type || 'Location'} · {loc.region}
                  </div>
                  <div className="mt-0.5 text-[#103B2D] dark:text-[#F6F1E6] truncate">
                    {loc.name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right Museum Panel for Selected Location */}
          <aside className="lg:col-span-5 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] overflow-hidden">
            {selectedLocation.reconstructionImage && (
              <div className="border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
                <img
                  src={selectedLocation.reconstructionImage}
                  alt={`Artistic historical reconstruction of ${selectedLocation.name}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-48 object-cover"
                />
                <div className="px-5 py-2.5 bg-[#DCE8DF]/65 dark:bg-[#09271E]/85 text-[11px] leading-snug text-[#171C19] dark:text-[#DCE8DF] flex items-start gap-2">
                  <Info className="w-3.5 h-3.5 text-[#D5AD59] shrink-0 mt-0.5" />
                  <span>{selectedLocation.reconstructionLabel}</span>
                </div>
              </div>
            )}

            <div className="p-6 space-y-5">
              <div>
                <div className="text-xs font-semibold text-[#D5AD59]">
                  {selectedLocation.type || 'Site'} · {selectedLocation.region} · {selectedLocation.era}
                </div>
                <h2 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {selectedLocation.name}
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-[#171C19] dark:text-[#DCE8DF]">
                {selectedLocation.summary}
              </p>

              <div className="p-3.5 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#F6F1E6]/70 dark:bg-[#09271E]/50 text-xs leading-relaxed text-[#4C5B53] dark:text-[#DCE8DF]">
                <span className="font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Historical Background:{' '}
                </span>
                {selectedLocation.historicalContext}
              </div>

              {selectedLocation.eventsHere && selectedLocation.eventsHere.length > 0 && (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                    Important Events at This Location
                  </h3>
                  <ul className="space-y-1 text-xs text-[#4C5B53] dark:text-[#DCE8DF] list-disc pl-4">
                    {selectedLocation.eventsHere.map((ev, i) => (
                      <li key={i}>{ev}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Connected Characters */}
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Key People Connected Here
                </h3>
                <div className="flex flex-wrap gap-2 text-xs">
                  {selectedLocation.relatedPeople.map((person) => {
                    const charId = findCharacterIdByName(person);
                    if (charId) {
                      return (
                        <button
                          key={person}
                          type="button"
                          onClick={() => {
                            setSelectedCharacterId(charId);
                            setSection('characters');
                          }}
                          className="underline font-semibold text-[#103B2D] dark:text-[#D5AD59] hover:opacity-80 cursor-pointer"
                        >
                          {person}
                        </button>
                      );
                    }
                    return (
                      <span key={person} className="text-[#4C5B53] dark:text-[#DCE8DF]">
                        {person}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Related Scriptures */}
              <div className="pt-3 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2">
                <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Related Bible Passages
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedLocation.scriptures.map((ref, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onOpenReference(ref)}
                      className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#DCE8DF]/50 dark:hover:bg-[#09271E] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{ref.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Ask Bibletron AI Prompts */}
              <div className="pt-3 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                    Ask Bibletron AI about {selectedLocation.name}
                  </h3>
                </div>
                <div className="space-y-1.5">
                  {(selectedLocation.aiQuestions && selectedLocation.aiQuestions.length > 0
                    ? selectedLocation.aiQuestions
                    : [`Tell me about the biblical significance and history of ${selectedLocation.name}.`]
                  ).map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onAskAI(q, selectedLocation.scriptures[0])}
                      className="w-full text-left px-3.5 py-2 rounded-lg border border-[#103B2D]/15 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center justify-between gap-2 hover:border-[#D5AD59] cursor-pointer"
                    >
                      <span>{q}</span>
                      <Sparkles className="w-3.5 h-3.5 text-[#D5AD59] shrink-0" />
                    </button>
                  ))}
                </div>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSaveToJournal(
                        `Bible World Study · ${selectedLocation.name}`,
                        `${selectedLocation.summary}\n\nHistorical note: ${selectedLocation.historicalContext}`,
                        selectedLocation.scriptures[0]
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <NotebookPen className="w-3.5 h-3.5" />
                    <span>Save to Journal</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSection('timeline')}
                    className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>View Era Timeline</span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* SECTION B: CHARACTER EXPLORER */}
      {section === 'characters' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 space-y-2.5">
            {BIBLICAL_CHARACTERS.map((char) => {
              const active = selectedCharacter.id === char.id;
              return (
                <button
                  key={char.id}
                  type="button"
                  onClick={() => setSelectedCharacterId(char.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'border-[#D5AD59] bg-[#DCE8DF]/70 dark:bg-[#09271E]'
                      : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D]'
                  }`}
                >
                  <div className="text-xs font-semibold text-[#D5AD59]">{char.era}</div>
                  <div className="mt-0.5 text-base font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {char.name}
                  </div>
                  <div className="text-xs text-[#4C5B53] dark:text-[#DCE8DF]">{char.role}</div>
                </button>
              );
            })}
          </aside>

          <article className="lg:col-span-8 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
              <div>
                <div className="text-xs font-semibold text-[#D5AD59]">
                  {selectedCharacter.role} · {selectedCharacter.era}
                </div>
                <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {selectedCharacter.name}
                </h2>
                <p className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                  Family: {selectedCharacter.family}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onSaveToJournal(
                    `Character Study · ${selectedCharacter.name}`,
                    `${selectedCharacter.biography}\n\nKey Lessons:\n- ${selectedCharacter.lessons.join('\n- ')}`,
                    selectedCharacter.scriptures[0]
                  )
                }
                className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <NotebookPen className="w-3.5 h-3.5" />
                <span>Save Character Note</span>
              </button>
            </div>

            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                Biography & Biblical Calling
              </h3>
              <p className="text-sm sm:text-base leading-relaxed text-[#171C19] dark:text-[#DCE8DF]">
                {selectedCharacter.biography}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2">
                <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Important Events
                </h3>
                <ul className="space-y-1.5 text-xs text-[#4C5B53] dark:text-[#DCE8DF] list-disc pl-4">
                  {selectedCharacter.importantEvents.map((ev, i) => (
                    <li key={i}>{ev}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2">
                <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Relationships & Lessons
                </h3>
                <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                  Key Relationships: {selectedCharacter.relationships.join(' · ')}
                </p>
                <ul className="space-y-1.5 text-xs text-[#171C19] dark:text-[#DCE8DF] list-disc pl-4 pt-1">
                  {selectedCharacter.lessons.map((lesson, i) => (
                    <li key={i}>{lesson}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Read Related Scriptures
                </h3>
                <div className="flex flex-wrap gap-2">
                  {selectedCharacter.scriptures.map((ref, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onOpenReference(ref)}
                      className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{ref.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  Continue Studying with Bibletron AI
                </h3>
                <div className="space-y-1.5">
                  {selectedCharacter.aiQuestions.map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onAskAI(q, selectedCharacter.scriptures[0])}
                      className="w-full text-left px-3 py-2 rounded-lg border border-[#103B2D]/15 dark:border-[#D5AD59]/25 text-xs font-medium inline-flex items-center justify-between gap-2 hover:border-[#D5AD59] cursor-pointer"
                    >
                      <span>{q}</span>
                      <Sparkles className="w-3.5 h-3.5 text-[#D5AD59] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </article>
        </div>
      )}

      {/* SECTION C: EVENT EXPLORER (Interactive 6-step Exodus & other major accounts) */}
      {section === 'events' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {BIBLICAL_EVENTS.map((ev) => {
              const active = selectedEvent.id === ev.id;
              const done = completedMissions.includes(`event_${ev.id}`);
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => handleSelectEvent(ev.id)}
                  className={`text-left p-4 rounded-xl border transition-colors cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'border-[#D5AD59] bg-[#DCE8DF]/70 dark:bg-[#09271E]'
                      : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D]'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#D5AD59]">
                      <span>{ev.steps.length}-Step Experience</span>
                      {done && <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#D5AD59]" />}
                    </div>
                    <div className="mt-1 text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                      {ev.title}
                    </div>
                    <p className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE] line-clamp-2">
                      {ev.subtitle}
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] text-[#4C5B53] dark:text-[#D5AD59]">
                    Reward: {ev.achievementTitle}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] overflow-hidden">
            {selectedEvent.reconstructionImage && (
              <div className="relative">
                <img
                  src={selectedEvent.reconstructionImage}
                  alt={selectedEvent.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-52 sm:h-64 object-cover"
                />
                <div className="px-6 py-2.5 bg-[#09271E] text-[#F6F1E6] text-xs flex items-start gap-2">
                  <Info className="w-4 h-4 text-[#D5AD59] shrink-0 mt-0.5" />
                  <span>{selectedEvent.reconstructionNotice}</span>
                </div>
              </div>
            )}

            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-[#D5AD59]">
                    {selectedEvent.era} · Reward: {selectedEvent.achievementTitle}
                    {isEventFinished ? ' · Unlocked' : ''}
                  </div>
                  <h2 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {selectedEvent.title}
                  </h2>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {selectedEvent.steps.map((s, idx) => (
                    <button
                      key={s.stepNumber}
                      type="button"
                      onClick={() => setEventStepIdx(idx)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono-num font-semibold cursor-pointer ${
                        eventStepIdx === idx
                          ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                          : 'border border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                      }`}
                    >
                      Step {s.stepNumber}
                    </button>
                  ))}
                </div>
              </div>

              {/* Active Step Body */}
              <div className="p-5 sm:p-6 rounded-xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#F6F1E6]/60 dark:bg-[#09271E]/60 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#4C5B53] dark:text-[#D5AD59]">
                  <span className="font-mono-num font-bold">
                    STEP {currentStep.stepNumber} OF {selectedEvent.steps.length}
                    {currentStep.locationLabel ? ` · ${currentStep.locationLabel}` : ''}
                  </span>
                  <span>{currentStep.biblicalRecordNote}</span>
                </div>
                <h3 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {currentStep.title}
                </h3>
                <p className="text-sm sm:text-base leading-relaxed text-[#171C19] dark:text-[#DCE8DF]">
                  {currentStep.narrative}
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {currentStep.scriptures.map((ref, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onOpenReference(ref)}
                      className="px-3.5 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Read {ref.label}</span>
                    </button>
                  ))}
                  {currentStep.aiPrompts.map((prompt, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => onAskAI(prompt, currentStep.scriptures[0])}
                      className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#D5AD59]" />
                      <span>Ask Bibletron: {prompt}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Step Controls */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={eventStepIdx === 0}
                  onClick={() => setEventStepIdx((i) => Math.max(0, i - 1))}
                  className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous Step</span>
                </button>
                <button
                  type="button"
                  disabled={eventStepIdx >= selectedEvent.steps.length - 1}
                  onClick={() => setEventStepIdx((i) => Math.min(selectedEvent.steps.length - 1, i + 1))}
                  className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
                >
                  <span>Next Step</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Knowledge Challenge & Cross-Module Connections */}
              <div className="pt-6 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    Test Your Knowledge · Unlock {selectedEvent.achievementTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onOpenReference(selectedEvent.challenge.scriptureRef)}
                    className="text-xs font-semibold underline cursor-pointer"
                  >
                    Inspect {selectedEvent.challenge.scriptureRef.label}
                  </button>
                </div>

                <p className="text-sm font-semibold">{selectedEvent.challenge.question}</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {selectedEvent.challenge.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setEventChallengeChoice(idx)}
                      className={`text-left p-3.5 rounded-xl border text-xs font-medium cursor-pointer ${
                        eventChallengeChoice === idx
                          ? 'border-[#D5AD59] bg-[#DCE8DF]/70 dark:bg-[#09271E] font-semibold'
                          : 'border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                      }`}
                    >
                      {opt}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={eventChallengeChoice === null || submittingEvent}
                    onClick={handleSubmitEventChallenge}
                    className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    {submittingEvent ? 'Checking Answer…' : 'Submit Challenge Answer'}
                  </button>
                  {eventChallengeResult && (
                    <span
                      className={`text-xs font-semibold ${
                        eventChallengeResult.passed
                          ? 'text-emerald-700 dark:text-[#D5AD59]'
                          : 'text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {eventChallengeResult.passed
                        ? `Unlocked: ${eventChallengeResult.achievementTitle}! `
                        : 'Try again after checking the passage: '}
                      {eventChallengeResult.explanation}
                    </span>
                  )}
                </div>

                {/* Ecosystem Connection Row */}
                <div className="pt-4 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 flex flex-wrap items-center gap-2.5 text-xs">
                  <span className="font-semibold text-[#4C5B53] dark:text-[#B8C8BE]">
                    Continue Exploring:
                  </span>
                  <button
                    type="button"
                    onClick={() => onWatchVideos(selectedEvent.challenge.scriptureRef.bookId)}
                    className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>Watch Related Videos</span>
                  </button>
                  <button
                    type="button"
                    onClick={onGoToQuiz}
                    className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Take Daily Quiz</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveToJournal(
                        `Event Reflection · ${selectedEvent.title}`,
                        `${selectedEvent.summary}\n\nKey focus: ${currentStep.title} — ${currentStep.narrative}`,
                        currentStep.scriptures[0]
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <NotebookPen className="w-3.5 h-3.5" />
                    <span>Save to Journal</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SECTION D: BIBLICAL TIMELINE */}
      {section === 'timeline' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Chronological Arc · Genesis through Revelation
              </h2>
              <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                Approximate dates reflect common historical frameworks; earlier periods carry wider scholarly ranges.
              </p>
            </div>
            <input
              type="search"
              value={timelineFilter}
              onChange={(e) => setTimelineFilter(e.target.value)}
              placeholder="Filter period, book, or person…"
              className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-sm"
            />
          </div>

          <div className="space-y-3">
            {filteredTimeline.map((tp, idx) => (
              <div
                key={tp.id}
                className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-start"
              >
                <div className="md:col-span-3">
                  <div className="text-xs font-mono-num font-semibold text-[#D5AD59]">
                    0{idx + 1}. {tp.dateRange}
                  </div>
                  <div className="mt-1 text-base font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {tp.era}
                  </div>
                </div>
                <div className="md:col-span-6 space-y-1.5">
                  <h3 className="text-base font-bold">{tp.title}</h3>
                  <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF]">{tp.summary}</p>
                  <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                    Books: {tp.associatedBooks.join(', ')} · Figures: {tp.keyPeople.join(', ')}
                  </p>
                </div>
                <div className="md:col-span-3 flex flex-wrap md:justify-end gap-2">
                  {tp.scriptures.map((ref, rIdx) => (
                    <button
                      key={rIdx}
                      type="button"
                      onClick={() => onOpenReference(ref)}
                      className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{ref.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION E: DISCOVERY MISSIONS */}
      {section === 'missions' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <aside className="lg:col-span-4 space-y-3">
            {DISCOVERY_MISSIONS.map((mission) => {
              const active = selectedMission.id === mission.id;
              const done = completedMissions.includes(mission.id);
              return (
                <button
                  key={mission.id}
                  type="button"
                  onClick={() => {
                    setSelectedMissionId(mission.id);
                    setMissionResult(null);
                  }}
                  className={`w-full text-left p-5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                    active
                      ? 'border-[#D5AD59] bg-[#DCE8DF]/70 dark:bg-[#09271E]'
                      : 'border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold text-[#D5AD59]">
                    <span>{mission.theme} · {mission.xpReward} XP</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#D5AD59]" />}
                  </div>
                  <div className="text-base font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                    {mission.title}
                  </div>
                  <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">{mission.description}</p>
                </button>
              );
            })}
          </aside>

          <section className="lg:col-span-8 rounded-2xl border border-[#103B2D]/15 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
              <div>
                <div className="text-xs font-semibold text-[#D5AD59]">
                  Discovery Mission · Reward: {selectedMission.achievementTitle}
                  {isMissionFinished ? ' · Completed' : ''}
                </div>
                <h2 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {selectedMission.title}
                </h2>
                <p className="mt-1 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                  {selectedMission.description}
                </p>
              </div>
            </div>

            <div className="space-y-5">
              {selectedMission.clues.map((clue, cIdx) => {
                const chosen = missionAnswers[clue.id];
                const breakdown = missionResult?.breakdown.find((b) => b.clueId === clue.id);
                return (
                  <div
                    key={clue.id}
                    className="p-5 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono-num font-bold text-[#D5AD59]">
                        Clue 0{cIdx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenReference(clue.scriptureHint)}
                        className="text-xs font-semibold underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Inspect Hint: {clue.scriptureHint.label}</span>
                      </button>
                    </div>
                    <p className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                      {clue.prompt}
                    </p>
                    <div className="space-y-2">
                      {clue.options.map((opt, oIdx) => {
                        const selected = chosen === oIdx;
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() =>
                              setMissionAnswers((prev) => ({ ...prev, [clue.id]: oIdx }))
                            }
                            className={`w-full text-left px-4 py-2.5 rounded-lg border text-xs font-medium cursor-pointer ${
                              selected
                                ? 'border-[#D5AD59] bg-[#DCE8DF]/70 dark:bg-[#09271E] font-semibold'
                                : 'border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {breakdown && (
                      <p
                        className={`text-xs ${
                          breakdown.isCorrect
                            ? 'text-emerald-700 dark:text-[#D5AD59]'
                            : 'text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {breakdown.isCorrect ? 'Verified: ' : 'Scripture Correction: '}
                        {breakdown.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <button
                type="button"
                disabled={submittingMission}
                onClick={handleSubmitMission}
                className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {submittingMission ? 'Verifying Clues…' : 'Complete Discovery Mission'}
              </button>

              {missionResult && (
                <div className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59]">
                  {missionResult.passed
                    ? `Mission Accomplished (${missionResult.correctCount}/${missionResult.totalClues}) · Unlocked "${missionResult.achievementTitle}"`
                    : `Scored ${missionResult.correctCount}/${missionResult.totalClues}. Review the Scripture hints above and retry.`}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
