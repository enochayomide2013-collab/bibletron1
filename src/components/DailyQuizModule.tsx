import React, { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronRight, Trophy, XCircle } from 'lucide-react';
import { safeParseResponseJson } from '../utils/safeJson.ts';
import {
  QuizAttemptSummary,
  QuizQuestionClient,
  QuizSubmissionResult,
  ScriptureReference,
} from '../types/bibletron.ts';

interface DailyQuizModuleProps {
  quizHistory: QuizAttemptSummary[];
  currentStreak: number;
  totalQuizPoints: number;
  onQuizSubmitted: (result: QuizSubmissionResult, history: QuizAttemptSummary[], quizPoints: number) => void;
  onOpenReference: (ref: ScriptureReference) => void;
}

export const DailyQuizModule: React.FC<DailyQuizModuleProps> = ({
  quizHistory,
  currentStreak,
  totalQuizPoints,
  onQuizSubmitted,
  onOpenReference,
}) => {
  const [phase, setPhase] = useState<'dashboard' | 'session' | 'results' | 'history'>('dashboard');
  const [quizDate, setQuizDate] = useState('');
  const [questions, setQuestions] = useState<QuizQuestionClient[]>([]);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<QuizSubmissionResult | null>(null);
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch('/api/quiz/today')
      .then((r) => safeParseResponseJson(r))
      .then((data) => {
        setQuizDate(data.date);
        setQuestions(data.questions || []);
        setAlreadyCompleted(Boolean(data.alreadyCompleted));
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSubmitQuiz = async () => {
    setSubmitting(true);
    try {
      const r = await fetch('/api/quiz/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers }),
      });
      const data = await safeParseResponseJson(r);
      setResult(data);
      setAlreadyCompleted(true);
      onQuizSubmitted(data, data.quizHistory || quizHistory, data.statistics?.quizPoints ?? totalQuizPoints);
      setPhase('results');
    } finally {
      setSubmitting(false);
    }
  };

  const currentQ = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
            Daily Bible Quiz
          </h1>
          <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            20 verified questions · Balanced across Old & New Testaments · {quizDate}
          </p>
        </div>
        <div className="flex items-center gap-2 p-1 rounded-lg bg-[#DCE8DF] dark:bg-[#103B2D]">
          <button
            type="button"
            onClick={() => setPhase('dashboard')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              phase === 'dashboard'
                ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                : ''
            }`}
          >
            Dashboard
          </button>
          <button
            type="button"
            onClick={() => setPhase('history')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
              phase === 'history'
                ? 'bg-[#FFFDF8] dark:bg-[#D5AD59] text-[#103B2D] dark:text-[#09271E]'
                : ''
            }`}
          >
            History ({quizHistory.length})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
          Loading today’s verified 20-question quiz…
        </div>
      ) : (
        <>
          {phase === 'dashboard' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-8 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-5">
                <div className="text-xs font-semibold text-[#D5AD59]">
                  {alreadyCompleted ? 'Completed Today · Practice Review Available' : 'Ready for Today'}
                </div>
                <h2 className="text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  20 Questions Across Scripture & History
                </h2>
                <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                  Includes multiple choice, true/false, fill-in-the-blank, character matching, chronological ordering, and scripture identification. Answers are graded server-side upon submission so every explanation remains fresh.
                </p>

                <div className="grid grid-cols-3 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-xl border border-[#103B2D]/10 dark:border-[#D5AD59]/20">
                    <div className="text-[#4C5B53] dark:text-[#B8C8BE]">Beginner</div>
                    <div className="mt-1 font-bold font-mono-num">5 pts each</div>
                  </div>
                  <div className="p-3 rounded-xl border border-[#103B2D]/10 dark:border-[#D5AD59]/20">
                    <div className="text-[#4C5B53] dark:text-[#B8C8BE]">Intermediate</div>
                    <div className="mt-1 font-bold font-mono-num">10 pts each</div>
                  </div>
                  <div className="p-3 rounded-xl border border-[#103B2D]/10 dark:border-[#D5AD59]/20">
                    <div className="text-[#4C5B53] dark:text-[#B8C8BE]">Advanced</div>
                    <div className="mt-1 font-bold font-mono-num">15 pts each</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setCurrentIdx(0);
                    setAnswers({});
                    setPhase('session');
                  }}
                  className="px-6 py-3 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Trophy className="w-4 h-4" />
                  <span>{alreadyCompleted ? 'Retake as Practice' : 'Start Today’s 20-Question Quiz'}</span>
                </button>
              </div>

              <div className="md:col-span-4 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
                <h3 className="text-sm font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  Your Quiz Standing
                </h3>
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#4C5B53] dark:text-[#B8C8BE]">Lifetime Points</span>
                    <span className="font-mono-num font-bold">{totalQuizPoints}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4C5B53] dark:text-[#B8C8BE]">Study Streak</span>
                    <span className="font-mono-num font-bold">{currentStreak} days</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#4C5B53] dark:text-[#B8C8BE]">Attempts Recorded</span>
                    <span className="font-mono-num font-bold">{quizHistory.length}</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {phase === 'session' && currentQ && (
            <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                <span className="font-semibold">
                  Question <span className="font-mono-num">{currentIdx + 1}</span> of{' '}
                  <span className="font-mono-num">{questions.length}</span> · {currentQ.topic}
                </span>
                <span className="font-mono-num font-semibold text-[#D5AD59]">
                  {currentQ.difficulty} · {currentQ.points} pts
                </span>
              </div>

              <div className="h-1.5 rounded-full bg-[#DCE8DF] dark:bg-[#09271E] overflow-hidden">
                <div
                  className="h-full bg-[#D5AD59] transition-all"
                  style={{ width: `${((currentIdx + 1) / questions.length) * 100}%` }}
                />
              </div>

              <h2 className="text-xl font-bold text-[#103B2D] dark:text-[#F6F1E6] leading-snug">
                {currentQ.prompt}
              </h2>

              <div className="space-y-2.5">
                {currentQ.options.map((opt, idx) => {
                  const chosen = answers[currentQ.id] === idx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm font-medium cursor-pointer transition-colors ${
                        chosen
                          ? 'bg-[#103B2D] text-[#F6F1E6] border-[#103B2D] dark:bg-[#D5AD59] dark:text-[#09271E] dark:border-[#D5AD59]'
                          : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25 hover:border-[#D5AD59]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx === 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                    className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Previous
                  </button>
                  {currentIdx < questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                      className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  disabled={submitting || answeredCount === 0}
                  onClick={handleSubmitQuiz}
                  className="px-5 py-2.5 rounded-lg bg-[#D5AD59] text-[#09271E] text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {submitting
                    ? 'Verifying Answers…'
                    : `Submit Quiz (${answeredCount}/${questions.length} answered)`}
                </button>
              </div>
            </div>
          )}

          {phase === 'results' && result && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div>
                  <div className="text-xs font-semibold text-[#D5AD59]">
                    Quiz Verified · {result.date}
                  </div>
                  <h2 className="mt-1 text-3xl font-bold font-mono-num text-[#103B2D] dark:text-[#F6F1E6]">
                    {result.score} / {result.maxScore} pts
                  </h2>
                  <p className="mt-1 text-sm text-[#4C5B53] dark:text-[#DCE8DF]">
                    {result.correctCount} of {result.totalQuestions} answers correct
                    {result.alreadySubmitted ? ' (Practice review — official daily score already logged)' : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setMistakesOnly(!mistakesOnly)}
                    className="px-4 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold cursor-pointer"
                  >
                    {mistakesOnly ? 'Show All 20' : 'Review Mistakes Only'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('dashboard')}
                    className="px-4 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {result.breakdown
                  .filter((b) => (mistakesOnly ? !b.isCorrect : true))
                  .map((b, idx) => (
                    <div
                      key={b.questionId}
                      className="rounded-xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2 text-xs font-semibold">
                          {b.isCorrect ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-300 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 text-red-600 dark:text-red-300 shrink-0" />
                          )}
                          <span>
                            Question {idx + 1} · {b.isCorrect ? `Correct (+${b.pointsEarned} pts)` : 'Needs Review'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenReference(b.scriptureReference)}
                          className="text-xs font-semibold text-[#103B2D] dark:text-[#D5AD59] inline-flex items-center gap-1 underline shrink-0 cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>{b.scriptureReference.label}</span>
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-[#103B2D] dark:text-[#F6F1E6]">
                        {b.prompt}
                      </p>
                      <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                        {b.explanation}
                      </p>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {phase === 'history' && (
            <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                Previous Quiz Attempts
              </h2>
              {quizHistory.length === 0 ? (
                <p className="text-sm text-[#4C5B53] dark:text-[#B8C8BE]">
                  Complete today’s quiz to record your first score in history.
                </p>
              ) : (
                <div className="divide-y divide-[#103B2D]/10 dark:divide-[#D5AD59]/15">
                  {quizHistory.map((h) => (
                    <div key={h.quizId} className="py-3 flex items-center justify-between text-sm">
                      <div>
                        <div className="font-semibold">{h.date}</div>
                        <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                          {h.correctCount} / {h.totalQuestions} correct
                        </div>
                      </div>
                      <div className="font-mono-num font-bold text-[#103B2D] dark:text-[#D5AD59]">
                        {h.score} / {h.maxScore} pts
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
