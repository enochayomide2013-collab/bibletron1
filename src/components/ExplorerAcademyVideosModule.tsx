import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  GraduationCap,
  RefreshCw,
  Video,
} from 'lucide-react';
import {
  ACADEMY_COURSES,
  EDUCATIONAL_VIDEOS,
} from '../data/ecosystemData.ts';
import {
  AcademyCourse,
  AcademyLesson,
  ScriptureReference,
} from '../types/bibletron.ts';

interface ExplorerAcademyVideosProps {
  mode: 'academy' | 'videos';
  courses?: AcademyCourse[];
  completedLessons: string[];
  initialVideoBookFilter?: string;
  onCompleteLesson: (lessonId: string, courseId: string) => Promise<AcademyLesson | null | void>;
  onOpenReference: (ref: ScriptureReference) => void;
}

export const ExplorerAcademyVideosModule: React.FC<ExplorerAcademyVideosProps> = ({
  mode,
  courses,
  completedLessons,
  initialVideoBookFilter,
  onCompleteLesson,
  onOpenReference,
}) => {
  const courseList = courses && courses.length > 0 ? courses : ACADEMY_COURSES;

  // Academy state
  const [selectedCourseId, setSelectedCourseId] = useState<string>(courseList[0].id);
  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [checkAnswer, setCheckAnswer] = useState<number | null>(null);
  const [completingLesson, setCompletingLesson] = useState(false);
  const [generatedBanner, setGeneratedBanner] = useState<{ title: string; lessonIdx: number } | null>(null);

  const selectedCourse =
    courseList.find((c) => c.id === selectedCourseId) || courseList[0];

  // Videos state
  const [videoCat, setVideoCat] = useState<string>('All');
  const [videoSearch, setVideoSearch] = useState(initialVideoBookFilter || '');

  if (mode === 'academy') {
    const activeLesson = selectedCourse.lessons[activeLessonIdx] || selectedCourse.lessons[0];
    const courseCompletedCount = selectedCourse.lessons.filter((l) =>
      completedLessons.includes(l.id)
    ).length;
    const allCourseDone = courseCompletedCount === selectedCourse.lessons.length;

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
        <div className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-8 p-6 sm:p-8 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
              <GraduationCap className="w-4 h-4" />
              <span>BIBLETRON Study Academy</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
              Structured Bible Courses & Guided Study
            </h1>
            <p className="text-sm text-[#4C5B53] dark:text-[#DCE8DF] max-w-2xl">
              Follow step-by-step lessons anchored in Scripture with quick knowledge checks. Completion certificates recognize app learning milestones (not academic or ecclesiastical accreditation).
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              {courseList.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedCourseId(c.id);
                    setActiveLessonIdx(0);
                    setCheckAnswer(null);
                    setGeneratedBanner(null);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    selectedCourse.id === c.id
                      ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                      : 'border border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          </div>
          <div className="lg:col-span-4 min-h-[180px]">
            <img
              src="/src/assets/images/academy_manuscript_1796567476343.jpg"
              alt="Open manuscript on travertine stone"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Lesson List */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-5 space-y-4">
            <div>
              <div className="text-xs font-semibold text-[#D5AD59] capitalize">
                {selectedCourse.level} · {selectedCourse.estimatedMinutes} min
              </div>
              <h2 className="mt-1 text-lg font-bold">{selectedCourse.title}</h2>
              <div className="mt-2 text-xs font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                {courseCompletedCount} / {selectedCourse.lessons.length} lessons completed
              </div>
            </div>

            <div className="space-y-2">
              {selectedCourse.lessons.map((l, idx) => {
                const done = completedLessons.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => {
                      setActiveLessonIdx(idx);
                      setCheckAnswer(null);
                    }}
                    className={`w-full text-left p-3 rounded-xl border text-xs cursor-pointer flex items-center justify-between gap-2 ${
                      activeLessonIdx === idx
                        ? 'border-[#D5AD59] bg-[#DCE8DF]/60 dark:bg-[#09271E]'
                        : 'border-[#103B2D]/12 dark:border-[#D5AD59]/15'
                    }`}
                  >
                    <span className="font-semibold">{l.title}</span>
                    {done && <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-[#D5AD59] shrink-0" />}
                  </button>
                );
              })}
            </div>

            {allCourseDone && (
              <div className="p-4 rounded-xl bg-[#103B2D] text-[#F6F1E6] dark:bg-[#09271E] space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#D5AD59]">
                  <Award className="w-4 h-4" />
                  <span>Course Milestone Certificate</span>
                </div>
                <p className="text-xs text-[#DCE8DF]">
                  Awarded for completing all lessons in “{selectedCourse.title}” on BIBLETRON (app learning completion).
                </p>
              </div>
            )}
          </aside>

          {/* Lesson Workspace */}
          <article className="lg:col-span-8 rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#103B2D]/12 dark:border-[#D5AD59]/20">
              <div>
                <div className="text-xs font-mono-num text-[#4C5B53] dark:text-[#B8C8BE]">
                  {activeLesson.durationMinutes} min lesson
                </div>
                <h2 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                  {activeLesson.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onOpenReference(activeLesson.scriptureAnchor)}
                className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/30 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Read {activeLesson.scriptureAnchor.label}</span>
              </button>
            </div>

            <div className="space-y-4 text-base leading-relaxed text-[#171C19] dark:text-[#DCE8DF]">
              {activeLesson.content.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {/* Knowledge Check */}
            <div className="pt-6 border-t border-[#103B2D]/12 dark:border-[#D5AD59]/20 space-y-3">
              <div className="text-xs font-semibold text-[#D5AD59]">Knowledge Check</div>
              <p className="text-sm font-bold">{activeLesson.knowledgeCheck.question}</p>
              <div className="space-y-2">
                {activeLesson.knowledgeCheck.options.map((opt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCheckAnswer(idx)}
                    className={`w-full text-left px-4 py-2.5 rounded-lg border text-xs font-medium cursor-pointer ${
                      checkAnswer === idx
                        ? idx === activeLesson.knowledgeCheck.correctIndex
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-red-700 text-white border-red-700'
                        : 'border-[#103B2D]/20 dark:border-[#D5AD59]/25'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {checkAnswer !== null && (
                <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF]">
                  {activeLesson.knowledgeCheck.explanation}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={completingLesson}
                  onClick={async () => {
                    if (completingLesson) return;
                    setCompletingLesson(true);
                    setGeneratedBanner(null);
                    try {
                      const prevLen = selectedCourse.lessons.length;
                      const created = await onCompleteLesson(activeLesson.id, selectedCourse.id);
                      if (created) {
                        setGeneratedBanner({
                          title: created.title,
                          lessonIdx: prevLen,
                        });
                      }
                    } finally {
                      setCompletingLesson(false);
                    }
                  }}
                  className="px-5 py-2.5 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {completingLesson && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>
                    {completingLesson
                      ? 'Completing & Generating Next Lesson…'
                      : completedLessons.includes(activeLesson.id)
                        ? 'Lesson Completed · Generate Next Lesson'
                        : 'Mark Lesson Complete'}
                  </span>
                </button>

                {generatedBanner && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveLessonIdx(generatedBanner.lessonIdx);
                      setCheckAnswer(null);
                      setGeneratedBanner(null);
                    }}
                    className="px-4 py-2.5 rounded-lg border border-[#D5AD59] text-xs font-bold text-[#103B2D] dark:text-[#D5AD59] cursor-pointer"
                  >
                    Open New Lesson: {generatedBanner.title} →
                  </button>
                )}
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  }

  // Video Discovery
  const categories = [
    'All',
    'Bible Book Videos',
    'Character Documentaries',
    'Scripture Explanations',
    'History & Archaeology',
    'Animated Bible Education',
  ];

  const filteredVideos = EDUCATIONAL_VIDEOS.filter((v) => {
    if (videoCat !== 'All' && v.category !== videoCat) return false;
    if (
      videoSearch.trim() &&
      !v.title.toLowerCase().includes(videoSearch.toLowerCase()) &&
      !v.bookId.toLowerCase().includes(videoSearch.toLowerCase()) &&
      !v.description.toLowerCase().includes(videoSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24 md:pb-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#D5AD59]">
            <Video className="w-4 h-4" />
            <span>Video Discovery · Curated Educational Links</span>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#103B2D] dark:text-[#F6F1E6]">
            Trusted Bible Overviews & Archaeology
          </h1>
          <p className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
            Links open original educational creators directly without copying third-party video files.
          </p>
        </div>
        <input
          type="search"
          value={videoSearch}
          onChange={(e) => setVideoSearch(e.target.value)}
          placeholder="Search videos or book ID (e.g., JHN)…"
          className="px-3.5 py-2 rounded-lg border border-[#103B2D]/20 dark:border-[#D5AD59]/25 bg-[#FFFDF8] dark:bg-[#103B2D] text-sm"
        />
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setVideoCat(cat)}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              videoCat === cat
                ? 'bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E]'
                : 'bg-[#DCE8DF]/60 dark:bg-[#103B2D] text-[#4C5B53] dark:text-[#DCE8DF]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredVideos.map((vid) => (
          <div
            key={vid.id}
            className="rounded-2xl border border-[#103B2D]/12 dark:border-[#D5AD59]/20 bg-[#FFFDF8] dark:bg-[#103B2D] p-6 flex flex-col justify-between space-y-4"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                <span className="font-semibold text-[#D5AD59]">{vid.category}</span>
                <span className="font-mono-num">{vid.duration}</span>
              </div>
              <h2 className="text-lg font-bold text-[#103B2D] dark:text-[#F6F1E6]">
                {vid.title}
              </h2>
              <p className="text-xs text-[#4C5B53] dark:text-[#DCE8DF] leading-relaxed">
                {vid.description}
              </p>
              <div className="text-xs text-[#4C5B53] dark:text-[#B8C8BE]">
                Creator: {vid.creator} · {vid.source}
              </div>
            </div>

            <div className="pt-3 border-t border-[#103B2D]/10 dark:border-[#D5AD59]/15 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onOpenReference(vid.relatedRef)}
                className="text-xs font-semibold underline inline-flex items-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{vid.relatedRef.label}</span>
              </button>
              <a
                href={vid.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg bg-[#103B2D] text-[#F6F1E6] dark:bg-[#D5AD59] dark:text-[#09271E] text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <span>Open Video</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
