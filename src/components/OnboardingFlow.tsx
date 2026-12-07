import React, { useState } from 'react';
import { ArrowRight, BookOpen, Check, LogIn, Shield, UserPlus } from 'lucide-react';
import { ReadingLevel, ThemeMode, TranslationId, UserPreferences } from '../types/bibletron.ts';

interface OnboardingFlowProps {
  initialPrefs: UserPreferences;
  onComplete: (payload: {
    displayName: string;
    email: string;
    password?: string;
    isGuest: boolean;
    translation: TranslationId;
    readingLevel: ReadingLevel;
    interests: string[];
    theme: ThemeMode;
    fontSize: number;
    dailyReminder: boolean;
    reminderTime: string;
  }) => Promise<void>;
  onSignIn: (payload: { email: string; password: string }) => Promise<void>;
  onThemePreview: (theme: ThemeMode) => void;
}

const INTEREST_OPTIONS = [
  'Bible study',
  'Bible history',
  'Biblical characters',
  'Daily devotion',
  'Prayer & meditation',
  'Interactive learning',
];

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  initialPrefs,
  onComplete,
  onSignIn,
  onThemePreview,
}) => {
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [readingLevel, setReadingLevel] = useState<ReadingLevel>(initialPrefs.readingLevel);
  const [interests, setInterests] = useState<string[]>(initialPrefs.interests);
  const [translation, setTranslation] = useState<TranslationId>(initialPrefs.translation);
  const [fontSize, setFontSize] = useState<number>(initialPrefs.fontSize);
  const [theme, setTheme] = useState<ThemeMode>(initialPrefs.theme);
  const [dailyReminder, setDailyReminder] = useState<boolean>(initialPrefs.dailyReminder);
  const [reminderTime, setReminderTime] = useState<string>(initialPrefs.reminderTime);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const toggleInterest = (item: string) => {
    setInterests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleFinish = async (isGuest: boolean) => {
    setError('');
    setSaving(true);
    try {
      await onComplete({
        displayName: displayName.trim() || (isGuest ? 'Guest Reader' : 'Scholar'),
        email: email.trim() || (isGuest ? 'guest@bibletron.app' : ''),
        password: !isGuest && password ? password : undefined,
        isGuest,
        translation,
        readingLevel,
        interests,
        theme,
        fontSize,
        dailyReminder,
        reminderTime,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign up. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const validateSignupFields = (): boolean => {
    setError('');
    if (!displayName.trim()) {
      setError('Please enter a display name or choose Continue as Guest.');
      return false;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return false;
    }
    if (password && password.length < 6) {
      setError('Password must be at least 6 characters.');
      return false;
    }
    if (password && password !== confirmPassword) {
      setError('Passwords do not match.');
      return false;
    }
    if (email.trim() && !password) {
      setError('Please enter a password (at least 6 characters) to sign in with your email later.');
      return false;
    }
    if (!acceptedTerms) {
      setError('Please accept the privacy commitment to continue.');
      return false;
    }
    return true;
  };

  const handleAccountNext = () => {
    if (!validateSignupFields()) return;
    setStep(3);
  };

  const handleSignUpNow = async () => {
    if (!validateSignupFields()) return;
    await handleFinish(false);
  };

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!signInEmail.trim() || !signInPassword) {
      setError('Please enter your email and password.');
      return;
    }
    setSaving(true);
    try {
      await onSignIn({ email: signInEmail.trim(), password: signInPassword });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect email or password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F1E6] dark:bg-[#09271E] text-[#171C19] dark:text-[#F6F1E6] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden border border-[#103B2D]/15 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] shadow-sm">
        {/* Left Editorial Visual Panel */}
        <div className="lg:col-span-5 relative bg-[#103B2D] text-[#F6F1E6] flex flex-col justify-between p-8 min-h-[260px]">
          <img
            src="/src/assets/images/hero_sanctuary_library_1796567474611.jpg"
            alt="Classical study library"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35"
          />
          <div className="relative z-10">
            <p className="text-xs tracking-widest uppercase text-[#D5AD59] font-semibold">
              BIBLETRON
            </p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-balance">
              Discover. Understand. Grow.
            </h1>
            <p className="mt-3 text-sm text-[#DCE8DF] leading-relaxed">
              An intelligent digital Scripture library uniting all 66 books, grounded AI study, daily quizzes, prayer, and historical geography.
            </p>
          </div>
          <div className="relative z-10 pt-8 border-t border-[#F6F1E6]/15 text-xs text-[#DCE8DF] space-y-1.5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#D5AD59]" />
              <span>66 Books · Offline-ready core passages</span>
            </div>
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#D5AD59]" />
              <span>Private prayers & journals by default</span>
            </div>
          </div>
        </div>

        {/* Right Interactive Setup Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between">
          {authMode === 'signin' && (
            <form onSubmit={handleSignInSubmit} className="space-y-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#4C5B53] dark:text-[#B8C8BE]">
                <span>Member Sign In</span>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthMode('signup');
                    setStep(2);
                  }}
                  className="underline cursor-pointer"
                >
                  Need an account? Sign Up
                </button>
              </div>
              <h2 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Sign in to BIBLETRON
              </h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email</label>
                  <input
                    type="email"
                    value={signInEmail}
                    onChange={(e) => setSignInEmail(e.target.value)}
                    placeholder="reader@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Password</label>
                  <input
                    type="password"
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
                  />
                </div>
              </div>
              {error && <p className="text-xs font-medium text-red-600 dark:text-red-300">{error}</p>}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleFinish(true)}
                  disabled={saving}
                  className="text-sm font-medium underline cursor-pointer"
                >
                  Continue as Guest
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{saving ? 'Signing In…' : 'Sign In'}</span>
                </button>
              </div>
            </form>
          )}

          {authMode === 'signup' && step === 1 && (
            <div className="space-y-6">
              <div className="text-xs font-medium text-[#4C5B53] dark:text-[#B8C8BE]">
                Step 1 of 4 · Welcome
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#103B2D] dark:text-[#F6F1E6] text-balance">
                Scripture remains the foundation. Technology assists understanding.
              </h2>
              <p className="text-sm sm:text-base text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                Read across translations, tap any verse for grounded contextual insight, practice daily learning through 20-question quizzes and 66 book games, and keep a private prayer and reflection journal.
              </p>
              <div className="pt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Sign Up / Get Started</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setAuthMode('signin');
                  }}
                  className="px-4 py-2.5 rounded-lg border border-[#103B2D]/25 dark:border-[#D5AD59]/35 text-sm font-semibold hover:bg-[#DCE8DF]/50 dark:hover:bg-[#09271E]/50 cursor-pointer"
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => handleFinish(true)}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-lg border border-[#103B2D]/25 dark:border-[#D5AD59]/35 text-sm font-semibold hover:bg-[#DCE8DF]/50 dark:hover:bg-[#09271E]/50 cursor-pointer"
                >
                  Continue as Guest
                </button>
              </div>
            </div>
          )}

          {authMode === 'signup' && step === 2 && (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#4C5B53] dark:text-[#B8C8BE]">
                <span>Step 2 of 4 · Sign Up</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setAuthMode('signin');
                    }}
                    className="underline cursor-pointer"
                  >
                    Sign In
                  </button>
                  <button type="button" onClick={() => handleFinish(true)} className="underline cursor-pointer">
                    Skip as Guest
                  </button>
                </div>
              </div>
              <h2 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Create your BIBLETRON account
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Display Name</label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g., Enoch"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="reader@example.com"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Password (6+ chars)</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Confirm Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-sm focus:outline-none focus:border-[#D5AD59]"
                  />
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#4C5B53] dark:text-[#DCE8DF] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 accent-[#103B2D]"
                />
                <span>
                  I understand my personal prayers and journal reflections remain private by default.
                </span>
              </label>

              {error && <p className="text-xs font-medium text-red-600 dark:text-red-300">{error}</p>}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button type="button" onClick={() => setStep(1)} className="text-sm font-medium underline cursor-pointer">
                  Back
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAccountNext}
                    disabled={saving}
                    className="px-4 py-2.5 rounded-lg border border-[#103B2D]/25 dark:border-[#D5AD59]/35 text-sm font-semibold cursor-pointer"
                  >
                    Customize Preferences
                  </button>
                  <button
                    type="button"
                    onClick={handleSignUpNow}
                    disabled={saving}
                    className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Signing Up…' : 'Sign Up & Enter'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {authMode === 'signup' && step === 3 && (
            <div className="space-y-5">
              <div className="text-xs font-medium text-[#4C5B53] dark:text-[#B8C8BE]">
                Step 3 of 4 · Personalisation
              </div>
              <h2 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Tailor your study depth
              </h2>

              <div>
                <p className="text-xs font-semibold mb-2">Reading Experience Level</p>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['beginner', 'intermediate', 'advanced'] as ReadingLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setReadingLevel(lvl)}
                      className={`px-3 py-2.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer transition-colors ${
                        readingLevel === lvl
                          ? 'bg-[#103B2D] text-[#F6F1E6] border-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E] dark:border-[#D5AD59]'
                          : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25 hover:bg-[#DCE8DF]/40'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-2">Areas of Interest</p>
                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((item) => {
                    const active = interests.includes(item);
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => toggleInterest(item)}
                        className={`px-3 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-[#DCE8DF] text-[#103B2D] border-[#103B2D]/40 dark:bg-[#09271E] dark:text-[#D5AD59] dark:border-[#D5AD59]'
                            : 'border-[#103B2D]/15 dark:border-[#D5AD59]/20'
                        }`}
                      >
                        {active && <Check className="w-3.5 h-3.5" />}
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <button type="button" onClick={() => setStep(2)} className="text-sm font-medium underline cursor-pointer">
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(4)}
                  className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold cursor-pointer"
                >
                  Reading Preferences
                </button>
              </div>
            </div>
          )}

          {authMode === 'signup' && step === 4 && (
            <div className="space-y-5">
              <div className="text-xs font-medium text-[#4C5B53] dark:text-[#B8C8BE]">
                Step 4 of 4 · Reading Preferences
              </div>
              <h2 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Configure your reading desk
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Preferred Translation</label>
                  <select
                    value={translation}
                    onChange={(e) => setTranslation(e.target.value as TranslationId)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#09271E] text-sm"
                  >
                    <option value="KJV">King James Version (KJV)</option>
                    <option value="WEB">World English Bible (WEB)</option>
                    <option value="BBE">Bible in Basic English (BBE)</option>
                    <option value="ASV">American Standard (ASV)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Appearance Theme</label>
                  <div className="grid grid-cols-2 gap-2">
                    {(['light', 'dark'] as ThemeMode[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => {
                          setTheme(t);
                          onThemePreview(t);
                        }}
                        className={`py-2.5 rounded-lg border text-xs font-semibold capitalize cursor-pointer ${
                          theme === t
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
                  <label className="block text-xs font-semibold mb-1.5">
                    Scripture Font Size: <span className="font-mono-num">{fontSize}px</span>
                  </label>
                  <input
                    type="range"
                    min={15}
                    max={26}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value))}
                    className="w-full accent-[#103B2D] dark:accent-[#D5AD59]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">Daily Reading Reminder</label>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={dailyReminder}
                      onChange={(e) => setDailyReminder(e.target.checked)}
                      className="accent-[#103B2D]"
                    />
                    <input
                      type="time"
                      value={reminderTime}
                      disabled={!dailyReminder}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="px-2.5 py-1.5 rounded border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-transparent text-xs font-mono-num"
                    />
                  </div>
                </div>
              </div>

              {error && <p className="text-xs font-medium text-red-600 dark:text-red-300">{error}</p>}

              <div className="flex items-center justify-between pt-3">
                <button type="button" onClick={() => setStep(3)} className="text-sm font-medium underline cursor-pointer">
                  Back
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleFinish(false)}
                  className="px-6 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold cursor-pointer disabled:opacity-50"
                >
                  {saving ? 'Signing In…' : 'Complete Sign Up & Enter'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
