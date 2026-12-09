import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  HeartHandshake,
  Pause,
  Play,
  RefreshCw,
  Save,
  Trash2,
  Volume2,
  Wind,
} from 'lucide-react';
import { resilientFetch, safeParseResponseJson } from '../utils/safeJson.ts';
import {
  MeditationMode,
  MeditationSessionRecord,
  PrayerCategory,
  PrayerEntry,
  ScriptureReference,
} from '../types/bibletron.ts';

interface PrayerMeditationModuleProps {
  mode: 'prayer' | 'meditation';
  savedPrayers: PrayerEntry[];
  meditationHistory: MeditationSessionRecord[];
  onPrayersChange: (prayers: PrayerEntry[]) => void;
  onMeditationCompleted: (record: {
    mode: MeditationMode;
    scriptureRef: string;
    durationMinutes: number;
    ambience: string;
    takeaway: string;
  }) => Promise<void>;
  onOpenReference: (ref: ScriptureReference) => void;
}

const PRAYER_CATEGORIES: PrayerCategory[] = [
  'Gratitude',
  'Wisdom',
  'Family',
  'Forgiveness',
  'Strength',
  'Guidance',
  'Peace',
  'School and learning',
  'Personal growth',
  'General prayer',
];

const MEDITATION_MODES: { mode: MeditationMode; desc: string; verse: string; prompt: string }[] = [
  {
    mode: 'Stillness',
    desc: 'Quiet scripture reflection',
    verse: 'Psalm 46:10 — “Be still, and know that I am God.”',
    prompt: 'Release hurried thoughts as you breathe slowly and rest in quiet attentiveness.',
  },
  {
    mode: 'Gratitude',
    desc: 'Reflect on gratitude',
    verse: '1 Thessalonians 5:18 — “In every thing give thanks.”',
    prompt: 'Bring to mind three quiet gifts or mercies from today.',
  },
  {
    mode: 'Scripture Focus',
    desc: 'Study one verse deeply',
    verse: 'Psalm 23:1–2 — “The LORD is my shepherd; I shall not want.”',
    prompt: 'Repeat a single phrase gently and notice which word comforts you most.',
  },
  {
    mode: 'Character Reflection',
    desc: 'Lessons from Bible characters',
    verse: 'Ruth 1:16 — Loyalty, courage, and faithful companionship.',
    prompt: 'Reflect on how steadfast kindness shapes your relationships.',
  },
  {
    mode: 'Silent Reflection',
    desc: 'Timer and scripture',
    verse: 'Isaiah 40:31 — “Those who wait upon the LORD shall renew their strength.”',
    prompt: 'Remain in unhurried silence until the sanctuary bell sounds.',
  },
];

export const PrayerMeditationModule: React.FC<PrayerMeditationModuleProps> = ({
  mode,
  savedPrayers,
  meditationHistory,
  onPrayersChange,
  onMeditationCompleted,
  onOpenReference,
}) => {
  // Prayer Room state
  const [prayerCategory, setPrayerCategory] = useState<PrayerCategory>('Wisdom');
  const [prayerDescription, setPrayerDescription] = useState('');
  const [desiredLength, setDesiredLength] = useState<'short' | 'medium' | 'long'>('medium');
  const [scriptureInput, setScriptureInput] = useState('');
  const [generatedPrayer, setGeneratedPrayer] = useState<PrayerEntry | null>(null);
  const [generating, setGenerating] = useState(false);
  const [prayerError, setPrayerError] = useState('');
  const [prayerSearch, setPrayerSearch] = useState('');
  const [prayerSavedBanner, setPrayerSavedBanner] = useState('');

  // Meditation Room state
  const [selectedMedMode, setSelectedMedMode] = useState<MeditationMode>('Stillness');
  const [durationMinutes, setDurationMinutes] = useState(5);
  const [ambience, setAmbience] = useState('Warm Drone');
  const [sessionActive, setSessionActive] = useState(false);
  const [paused, setPaused] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [sessionDone, setSessionDone] = useState(false);
  const [takeaway, setTakeaway] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const prayerInFlightRef = useRef(false);

  useEffect(() => {
    if (!sessionActive || paused) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setSessionActive(false);
          setSessionDone(true);
          stopAmbientAudio();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [sessionActive, paused]);

  useEffect(() => {
    return () => {
      stopAmbientAudio();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const startAmbientAudio = () => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = ambience === 'Warm Drone' ? 174 : 220;
      gain.gain.value = 0.035;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      audioCtxRef.current = ctx;
      oscRef.current = osc;
    } catch {
      // ignore audio context errors
    }
  };

  const stopAmbientAudio = () => {
    try {
      oscRef.current?.stop();
      audioCtxRef.current?.close();
    } catch {
      // ignore
    }
    oscRef.current = null;
    audioCtxRef.current = null;
  };

  const handleGeneratePrayer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (prayerInFlightRef.current) return;
    prayerInFlightRef.current = true;
    setGenerating(true);
    setPrayerError('');
    setPrayerSavedBanner('');
    try {
      const r = await resilientFetch('/api/prayers/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: prayerCategory,
          description: prayerDescription,
          desiredLength,
          scriptureRef: scriptureInput,
        }),
      });
      const data = await safeParseResponseJson(r);
      if (!r.ok || data?.success === false) {
        throw new Error(data?.error || `Prayer service returned status ${r.status}. Please try again.`);
      }

      const entry: PrayerEntry | null =
        data?.prayerEntry && typeof data.prayerEntry === 'object'
          ? data.prayerEntry
          : data?.prayer && typeof data.prayer === 'object'
            ? data.prayer
            : typeof data?.prayer === 'string' && typeof data?.title === 'string'
              ? {
                  id: `pry_${Date.now()}`,
                  category: prayerCategory,
                  title: data.title,
                  prayer: data.prayer,
                  supportingVerses: Array.isArray(data.supportingVerses) ? data.supportingVerses : [],
                  reflection: typeof data.reflection === 'string' ? data.reflection : '',
                  isPrivate: true,
                  createdAt: new Date().toISOString(),
                }
              : null;

      if (!entry || !entry.prayer || !entry.title) {
        throw new Error('Prayer service returned an incomplete response. Please try again.');
      }
      setGeneratedPrayer(entry);
    } catch (err: unknown) {
      setPrayerError(
        err instanceof Error
          ? err.message
          : 'Unable to reach the Prayer Room service. Please check your connection and retry.'
      );
    } finally {
      prayerInFlightRef.current = false;
      setGenerating(false);
    }
  };

  const handleSavePrayer = async () => {
    if (!generatedPrayer) return;
    setPrayerError('');
    try {
      const r = await resilientFetch('/api/prayers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(generatedPrayer),
      });
      const data = await safeParseResponseJson(r);
      if (!r.ok || !Array.isArray(data?.savedPrayers)) {
        throw new Error(data?.error || 'Could not save prayer right now.');
      }
      onPrayersChange(data.savedPrayers);
      setPrayerSavedBanner('Saved privately to your Prayer Journal.');
    } catch (err: unknown) {
      setPrayerError(err instanceof Error ? err.message : 'Unable to save prayer right now.');
    }
  };

  const handleDeletePrayer = async (id: string) => {
    setPrayerError('');
    try {
      const r = await resilientFetch(`/api/prayers/${id}`, { method: 'DELETE' });
      const data = await safeParseResponseJson(r);
      if (!r.ok || !Array.isArray(data?.savedPrayers)) {
        throw new Error(data?.error || 'Could not delete prayer right now.');
      }
      onPrayersChange(data.savedPrayers);
    } catch (err: unknown) {
      setPrayerError(err instanceof Error ? err.message : 'Unable to remove prayer right now.');
    }
  };

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.9;
    window.speechSynthesis.speak(u);
  };

  if (mode === 'prayer') {
    const filteredPrayers = savedPrayers.filter(
      (p) =>
        !prayerSearch.trim() ||
        p.title.toLowerCase().includes(prayerSearch.toLowerCase()) ||
        p.category.toLowerCase().includes(prayerSearch.toLowerCase()) ||
        p.prayer.toLowerCase().includes(prayerSearch.toLowerCase())
    );

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Prayer Generator */}
        <section className="lg:col-span-7 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
              <HeartHandshake className="w-4 h-4" />
              <span>Prayer Room · Private by Default</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              Personalised Prayer Generator
            </h1>
            <p className="mt-1 text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
              Grounded in Scripture for quiet reflection. Generated prayers do not claim guaranteed outcomes or speak on God’s behalf.
            </p>
          </div>

          <form onSubmit={handleGeneratePrayer} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-2">Category</label>
              <div className="flex flex-wrap gap-1.5">
                {PRAYER_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPrayerCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border ${
                      prayerCategory === cat
                        ? 'bg-[#103B2D] text-[#F6F1E6] border-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E]'
                        : 'border-[#103B2D]/15 dark:border-[#D5AD59]/25'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                What is on your heart? (Optional)
              </label>
              <textarea
                rows={3}
                value={prayerDescription}
                onChange={(e) => setPrayerDescription(e.target.value)}
                placeholder="e.g., Asking for clarity and steadiness during exams this week…"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Desired Length</label>
                <select
                  value={desiredLength}
                  onChange={(e) => setDesiredLength(e.target.value as 'short' | 'medium' | 'long')}
                  className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm"
                >
                  <option value="short">Short (1 concise paragraph)</option>
                  <option value="medium">Medium (Balanced)</option>
                  <option value="long">Extended Reflection</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Optional Scripture Reference
                </label>
                <input
                  type="text"
                  value={scriptureInput}
                  onChange={(e) => setScriptureInput(e.target.value)}
                  placeholder="e.g., James 1:5"
                  className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="px-6 py-2.5 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {generating ? 'Composing Prayer…' : 'Generate Prayer'}
            </button>
          </form>

          {prayerError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl border border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 text-sm text-red-700 dark:text-red-200"
            >
              {prayerError}
            </div>
          )}

          {generatedPrayer && (
            <div className="pt-6 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#D5AD59]">
                  {generatedPrayer.title}
                </h2>
                <button
                  type="button"
                  onClick={() => speakText(`${generatedPrayer.title}. ${generatedPrayer.prayer}`)}
                  className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Listen</span>
                </button>
              </div>

              <p className="font-scripture text-base leading-relaxed text-[#171C19] dark:text-[#F6F1E6] whitespace-pre-line">
                {generatedPrayer.prayer}
              </p>

              <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] italic">
                Reflection: {generatedPrayer.reflection}
              </p>

              {generatedPrayer.supportingVerses.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {generatedPrayer.supportingVerses.map((v, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => onOpenReference(v)}
                      className="px-3 py-1.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>{v.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSavePrayer}
                  className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save to Prayer Journal</span>
                </button>
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => handleGeneratePrayer()}
                  className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
                  <span>{generating ? 'Composing…' : 'Regenerate'}</span>
                </button>
              </div>

              {prayerSavedBanner && (
                <p className="text-xs font-medium text-emerald-700 dark:text-[#D5AD59]">
                  {prayerSavedBanner}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Private Prayer Journal */}
        <aside className="lg:col-span-5 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              Private Prayer Journal
            </h2>
            <span className="text-xs font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
              {savedPrayers.length} saved
            </span>
          </div>
          <input
            type="search"
            value={prayerSearch}
            onChange={(e) => setPrayerSearch(e.target.value)}
            placeholder="Search saved prayers…"
            className="w-full px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs"
          />

          {filteredPrayers.length === 0 ? (
            <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE] py-6">
              Your saved prayers appear here privately. Generate and save a prayer to begin.
            </p>
          ) : (
            <div className="space-y-3 max-h-[540px] overflow-y-auto">
              {filteredPrayers.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-[#D5AD59]">
                        {p.category} · {new Date(p.createdAt).toLocaleDateString()}
                      </div>
                      <h3 className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                        {p.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeletePrayer(p.id)}
                      aria-label="Delete prayer"
                      className="p-1 text-[#4C5B53] hover:text-red-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] line-clamp-3">
                    {p.prayer}
                  </p>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    );
  }

  // Meditation Room
  const activeMedInfo = MEDITATION_MODES.find((m) => m.mode === selectedMedMode) || MEDITATION_MODES[0];
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');

  const startSession = () => {
    setSecondsLeft(durationMinutes * 60);
    setSessionDone(false);
    setPaused(false);
    setSessionActive(true);
    if (soundEnabled) startAmbientAudio();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-8">
      {/* Banner */}
      <div className="rounded-2xl overflow-hidden border border-[#103B2D]/12 dark:border-[#D5AD59]/20 relative min-h-[210px] flex items-end">
        <img
          src="/src/assets/images/meditation_stillness_1796567475809.jpg"
          alt="Quiet dawn over Sea of Galilee olive trees"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="relative z-10 w-full bg-gradient-to-t from-[#09271E]/95 via-[#09271E]/60 to-transparent p-6 sm:p-8 text-[#F6F1E6]">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
            <Wind className="w-4 h-4" />
            <span>Meditation Room · 5 Guided Scripture Modes</span>
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold">Quiet Contemplation & Scripture Focus</h1>
        </div>
      </div>

      {!sessionActive && !sessionDone && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          <div className="md:col-span-7 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              1. Choose Meditation Mode
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {MEDITATION_MODES.map((m) => (
                <button
                  key={m.mode}
                  type="button"
                  onClick={() => setSelectedMedMode(m.mode)}
                  className={`text-left p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    selectedMedMode === m.mode
                      ? 'bg-[#103B2D] text-[#F6F1E6] border-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                  }`}
                >
                  <div className="text-sm font-bold">{m.mode}</div>
                  <div className="text-xs opacity-80">{m.desc}</div>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Duration</label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm font-mono-num"
                >
                  <option value={3}>3 minutes</option>
                  <option value={5}>5 minutes</option>
                  <option value={10}>10 minutes</option>
                  <option value={15}>15 minutes</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Ambience</label>
                <select
                  value={ambience}
                  onChange={(e) => setAmbience(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm"
                >
                  <option value="Warm Drone">Warm Harmonic Tone</option>
                  <option value="Quiet Sanctuary">Silent Sanctuary</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={soundEnabled}
                onChange={(e) => setSoundEnabled(e.target.checked)}
                className="accent-[#103B2D]"
              />
              <span>Play soft ambient sanctuary tone during timer</span>
            </label>

            <button
              type="button"
              onClick={startSession}
              className="px-6 py-3 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold cursor-pointer"
            >
              Begin {durationMinutes}-Minute Session
            </button>
          </div>

          <div className="md:col-span-5 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
            <h3 className="text-sm font-bold text-[#103B2D] dark:text-[#D5AD59]">
              Selected Focus · {activeMedInfo.mode}
            </h3>
            <p className="font-scripture text-base leading-relaxed">{activeMedInfo.verse}</p>
            <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF]">{activeMedInfo.prompt}</p>
            {meditationHistory.length > 0 && (
              <div className="pt-4 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 space-y-2">
                <div className="text-xs font-semibold">Recent Sessions</div>
                {meditationHistory.slice(0, 3).map((m) => (
                  <div key={m.id} className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                    {m.mode} · {m.durationMinutes}m — {m.scriptureRef}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {sessionActive && (
        <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-8 sm:p-12 text-center space-y-6">
          <div className="text-xs font-semibold text-[#D5AD59]">{selectedMedMode}</div>
          <div className="text-5xl sm:text-6xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
            {mins}:{secs}
          </div>
          <p className="max-w-xl mx-auto font-scripture text-xl leading-relaxed">
            {activeMedInfo.verse}
          </p>
          <p className="max-w-md mx-auto text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
            {activeMedInfo.prompt}
          </p>
          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              type="button"
              onClick={() => {
                if (paused && soundEnabled) startAmbientAudio();
                if (!paused) stopAmbientAudio();
                setPaused(!paused);
              }}
              className="px-5 py-2.5 rounded-lg border border-[#103B2D]/25 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopAmbientAudio();
                setSessionActive(false);
                setSessionDone(true);
              }}
              className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
            >
              End & Reflect
            </button>
          </div>
        </div>
      )}

      {sessionDone && (
        <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-4">
          <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
            Session Reflection
          </h2>
          <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
            Record a brief takeaway to save into your private journal (optional).
          </p>
          <textarea
            rows={4}
            value={takeaway}
            onChange={(e) => setTakeaway(e.target.value)}
            placeholder="What lingered with you during this quiet reflection?"
            className="w-full px-4 py-3 rounded-xl border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              await onMeditationCompleted({
                mode: selectedMedMode,
                scriptureRef: activeMedInfo.verse,
                durationMinutes,
                ambience,
                takeaway,
              });
              setTakeaway('');
              setSessionDone(false);
            }}
            className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
          >
            Save Reflection & Finish
          </button>
        </div>
      )}
    </div>
  );
};
