import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  TrendingUp,
  UserCheck,
  Calendar
} from 'lucide-react';
import { Course, StudentHubCourse } from '@/types/courseStudio';
import { CourseCoverImage } from '@/utils/courseCover';

interface StudentCoursesViewProps {
  stats: {
    assigned_count: number;
    completed_count: number;
    overall_progress_percent: number;
  };
  courses: StudentHubCourse[];
  loading: boolean;
}

function formatCompletionDate(iso: string | null): string {
  if (!iso) return 'Completed';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return 'Completed';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export const StudentCoursesView: React.FC<StudentCoursesViewProps> = ({
  stats,
  courses,
  loading
}) => {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');

  const subjects = useMemo(() => {
    const set = new Set<string>();
    courses.forEach(c => {
      if (c.subject?.trim()) set.add(c.subject.trim());
    });
    return Array.from(set).sort();
  }, [courses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter(c => {
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.teacher_name || '').toLowerCase().includes(q);
      const matchesSubject = selectedSubject === 'all' || c.subject === selectedSubject;
      return matchesSearch && matchesSubject;
    });
  }, [courses, search, selectedSubject]);

  const continueLearningCourses = useMemo(
    () =>
      filtered.filter(
        c => c.access_state === 'assigned' && c.progress_percent > 0 && c.progress_percent < 100
      ),
    [filtered]
  );

  const assignedCourses = useMemo(
    () => filtered.filter(c => c.access_state === 'assigned'),
    [filtered]
  );

  const completedCourses = useMemo(
    () => filtered.filter(c => c.access_state === 'completed'),
    [filtered]
  );

  const lockedCourses = useMemo(
    () => filtered.filter(c => c.access_state === 'locked'),
    [filtered]
  );

  const openCoursePlayer = (course: StudentHubCourse) => {
    if (course.access_state === 'locked' || !course.classroom_id) return;
    navigate(`/classes/${course.classroom_id}/courses/${course.id}`);
  };

  const renderAssignedCard = (course: StudentHubCourse) => {
    const isInProgress = course.progress_percent > 0 && course.progress_percent < 100;
    const pct = Math.min(100, Math.max(0, Math.round(course.progress_percent)));

    return (
      <article
        key={course.id}
        className="group bg-white rounded-2xl border border-slate-200/85 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
          <CourseCoverImage
            course={course as unknown as Course}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
          <div className="absolute top-3 left-3">
            {isInProgress ? (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                In Progress
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-50 text-[#026fc3] border border-sky-200/80 shadow-2xs">
                <span className="w-1.5 h-1.5 rounded-full bg-[#026fc3]" />
                Assigned
              </span>
            )}
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
              <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[#026fc3] border border-sky-200/70">
                {course.subject || 'General'}
              </span>
              <span className="text-slate-500">
                {course.episodes_count} {course.episodes_count === 1 ? 'Lesson' : 'Lessons'}
              </span>
            </div>

            <h3 className="text-base font-black text-slate-900 line-clamp-2 leading-snug">
              {course.title}
            </h3>

            <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-slate-400" />
              <span>{course.teacher_name}</span>
            </p>
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-600">Progress</span>
                <span className={`font-black ${isInProgress ? 'text-indigo-600' : 'text-[#026fc3]'}`}>
                  {pct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isInProgress
                      ? 'bg-gradient-to-r from-[#026fc3] to-indigo-500'
                      : 'bg-[#026fc3]'
                  }`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => openCoursePlayer(course)}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black text-white transition-colors cursor-pointer ${
                isInProgress
                  ? 'bg-indigo-600 hover:bg-indigo-700'
                  : 'bg-[#026fc3] hover:bg-[#025ca5]'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Continue Learning</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderCompletedCard = (course: StudentHubCourse) => (
    <article
      key={course.id}
      className="group bg-white rounded-2xl border border-emerald-200/80 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <CourseCoverImage
          course={course as unknown as Course}
          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
        />
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Completed
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/70">
              {course.subject || 'General'}
            </span>
            <span className="text-slate-500 inline-flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {formatCompletionDate(course.completed_at)}
            </span>
          </div>

          <h3 className="text-base font-black text-slate-900 line-clamp-2 leading-snug">
            {course.title}
          </h3>
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-600">Progress</span>
              <span className="font-black text-emerald-600">100%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-100 overflow-hidden">
              <div className="h-full w-full rounded-full bg-emerald-500" />
            </div>
          </div>

          <button
            type="button"
            onClick={() => openCoursePlayer(course)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Review Course</span>
          </button>
        </div>
      </div>
    </article>
  );

  const renderLockedCard = (course: StudentHubCourse) => (
    <article
      key={course.id}
      aria-disabled="true"
      className="bg-slate-50/90 rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden flex flex-col opacity-90 select-none"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-200">
        <CourseCoverImage
          course={course as unknown as Course}
          className="w-full h-full object-cover grayscale opacity-60"
        />
        <div className="absolute inset-0 bg-slate-900/30 backdrop-blur-[1px] flex items-center justify-center">
          <div className="w-11 h-11 rounded-full bg-slate-900/75 border border-white/20 flex items-center justify-center text-white shadow-md">
            <Lock className="w-5 h-5" />
          </div>
        </div>
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-800/85 text-slate-200 border border-slate-600/60">
            <Lock className="w-3 h-3" />
            Locked
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-200/80 text-slate-600">
            {course.subject || 'General'}
          </span>

          <h3 className="text-base font-black text-slate-700 line-clamp-2 leading-snug">
            {course.title}
          </h3>
        </div>

        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200/80 flex items-start gap-2 text-xs text-slate-500 font-medium">
          <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          <span>This course is currently locked. Ask your teacher to assign it to you.</span>
        </div>
      </div>
    </article>
  );

  return (
    <div className="space-y-8">
      {/* ===================================================================== */}
      {/* MY LEARNING SUMMARY DASHBOARD                                         */}
      {/* ===================================================================== */}
      <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-50 text-[#026fc3] text-[11px] font-black uppercase tracking-wider border border-sky-200/70">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Student Dashboard</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              My Learning
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Access your assigned courses, track your completion, and explore the EdTechra course catalogue.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-sky-50/70 border border-sky-200/70 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500">Assigned Courses</p>
              <p className="text-2xl font-black text-[#026fc3] mt-0.5">{stats.assigned_count}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white text-[#026fc3] flex items-center justify-center shadow-2xs">
              <BookOpen className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/70 p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold text-slate-500">Completed Courses</p>
              <p className="text-2xl font-black text-emerald-700 mt-0.5">{stats.completed_count}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-white text-emerald-600 flex items-center justify-center shadow-2xs">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </div>

          <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200/70 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-slate-500">Overall Learning Progress</p>
                <p className="text-2xl font-black text-indigo-700 mt-0.5">
                  {stats.overall_progress_percent}%
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-white text-indigo-600 flex items-center justify-center shadow-2xs">
                <TrendingUp className="w-5 h-5" />
              </div>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                style={{ width: `${Math.min(100, Math.max(0, stats.overall_progress_percent))}%` }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Search & Subject Filter */}
      <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search courses by title, subject, or teacher..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30"
          />
        </div>

        <select
          value={selectedSubject}
          onChange={e => setSelectedSubject(e.target.value)}
          aria-label="Filter by subject"
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer"
        >
          <option value="all">All Subjects</option>
          {subjects.map(s => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[1, 2, 3].map(n => (
            <div key={n} className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4 animate-pulse">
              <div className="aspect-video rounded-xl bg-slate-200" />
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-4 bg-slate-100 rounded w-1/2" />
              <div className="h-9 bg-slate-100 rounded-xl w-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-10">
          {/* 1. CONTINUE LEARNING */}
          {continueLearningCourses.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Continue Learning
                </h2>
                <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/70">
                  {continueLearningCourses.length} In Progress
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {continueLearningCourses.map(renderAssignedCard)}
              </div>
            </section>
          )}

          {/* 2. MY ASSIGNED COURSES */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                My Assigned Courses
              </h2>
              <span className="text-xs font-bold text-[#026fc3] bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200/70">
                {assignedCourses.length} Assigned
              </span>
            </div>
            {assignedCourses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700">No active assigned courses yet</p>
                <p className="text-xs text-slate-500">
                  When your teacher assigns a course to your class, it will appear here ready for you to start.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {assignedCourses.map(renderAssignedCard)}
              </div>
            )}
          </section>

          {/* 3. COMPLETED COURSES */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Completed Courses
              </h2>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/70">
                {completedCourses.length} Completed
              </span>
            </div>
            {completedCourses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500 font-medium">
                Complete all required lessons and activities in an assigned course to earn your completion badge.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {completedCourses.map(renderCompletedCard)}
              </div>
            )}
          </section>

          {/* 4. EXPLORE COURSES (LOCKED COURSES) */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Explore Courses
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Browse other courses in the EdTechra catalogue. Ask your teacher to assign any course you would like to take.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                {lockedCourses.length} Locked
              </span>
            </div>
            {lockedCourses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500 font-medium">
                You already have access to all published courses in the catalogue!
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {lockedCourses.map(renderLockedCard)}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
