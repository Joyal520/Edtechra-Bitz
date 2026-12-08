import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Lock,
  Play,
  Search,
  TrendingUp,
  UserCheck,
  Calendar,
  Clock,
  Trophy,
  GraduationCap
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

function formatDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function formatDateTime(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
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

  const inProgressCourses = useMemo(
    () => filtered.filter(c => c.access_state === 'in_progress'),
    [filtered]
  );

  const upcomingCourses = useMemo(
    () => filtered.filter(c => c.access_state === 'upcoming'),
    [filtered]
  );

  const expiredCourses = useMemo(
    () => filtered.filter(c => c.access_state === 'expired'),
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
    if (course.access_state !== 'in_progress' || !course.classroom_id) return;
    navigate(`/classes/${course.classroom_id}/courses/${course.id}`);
  };

  const renderInProgressCard = (course: StudentHubCourse) => {
    const pct = Math.min(100, Math.max(0, Math.round(course.progress_percent)));

    return (
      <article
        key={course.id}
        className="group bg-white rounded-2xl border border-sky-200/90 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col"
      >
        <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
          <CourseCoverImage
            course={course as unknown as Course}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
          />
          <div className="absolute top-3 left-3">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-sky-50 text-[#026fc3] border border-sky-200 shadow-2xs">
              <span>🔵</span>
              <span>IN PROGRESS</span>
            </span>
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

            {course.due_date && (
              <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-500" />
                <span>Deadline: {formatDateTime(course.due_date)}</span>
              </p>
            )}
          </div>

          <div className="space-y-3 pt-3 border-t border-slate-100">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-600">Progress</span>
                <span className="font-black text-[#026fc3]">{pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#026fc3] to-indigo-500 transition-all duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => openCoursePlayer(course)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black text-white bg-[#026fc3] hover:bg-[#025ca5] transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Continue Learning</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  const renderUpcomingCard = (course: StudentHubCourse) => (
    <article
      key={course.id}
      className="bg-white rounded-2xl border border-amber-200/90 shadow-2xs overflow-hidden flex flex-col"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <CourseCoverImage
          course={course as unknown as Course}
          className="w-full h-full object-cover opacity-85"
        />
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-amber-50 text-amber-800 border border-amber-200 shadow-2xs">
            <span>🕒</span>
            <span>UPCOMING</span>
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200/70">
            {course.subject || 'General'}
          </span>
          <h3 className="text-base font-black text-slate-900 line-clamp-2 leading-snug">
            {course.title}
          </h3>
          <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5 text-slate-400" />
            <span>{course.teacher_name}</span>
          </p>
        </div>

        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-2 text-xs text-amber-900 font-semibold">
          <Calendar className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Opens on {formatDateTime(course.available_from) || 'scheduled date'}. Lessons will unlock automatically.
          </span>
        </div>
      </div>
    </article>
  );

  const renderExpiredCard = (course: StudentHubCourse) => (
    <article
      key={course.id}
      className="bg-white rounded-2xl border border-rose-200/90 shadow-2xs overflow-hidden flex flex-col"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <CourseCoverImage
          course={course as unknown as Course}
          className="w-full h-full object-cover grayscale opacity-75"
        />
        <div className="absolute inset-0 bg-slate-900/25" />
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs">
            <span>⏰</span>
            <span>EXPIRED</span>
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200/70">
              {course.subject || 'General'}
            </span>
            {course.due_date && (
              <span className="text-rose-600">
                Ended {formatDate(course.due_date)}
              </span>
            )}
          </div>
          <h3 className="text-base font-black text-slate-900 line-clamp-2 leading-snug">
            {course.title}
          </h3>
        </div>

        <div className="p-3 rounded-xl bg-rose-50/90 border border-rose-200 text-xs text-rose-800 font-semibold leading-relaxed">
          ⏰ Your access to this course has expired. Please contact your teacher if you need more time.
        </div>
      </div>
    </article>
  );

  const renderCompletedCard = (course: StudentHubCourse) => (
    <article
      key={course.id}
      className="bg-white rounded-2xl border border-emerald-200 shadow-2xs overflow-hidden flex flex-col"
    >
      <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
        <CourseCoverImage
          course={course as unknown as Course}
          className="w-full h-full object-cover"
        />
        <div className="absolute top-3 left-3">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
            <span>🏆</span>
            <span>COMPLETED</span>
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
              {formatDate(course.completed_at) || 'Completed'}
            </span>
          </div>

          <h3 className="text-base font-black text-slate-900 line-clamp-2 leading-snug">
            {course.title}
          </h3>

          {course.final_score !== null && course.final_score !== undefined && course.final_max_score ? (
            <p className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" />
              <span>Final Score: {course.final_score} / {course.final_max_score}</span>
            </p>
          ) : null}
        </div>

        <div className="space-y-3 pt-3 border-t border-slate-100">
          <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 space-y-1">
            <p className="text-xs font-black text-emerald-800">🏆 YOU COMPLETED THIS COURSE!</p>
            <p className="text-[11px] text-emerald-700 font-medium leading-relaxed">
              Congratulations! You have successfully completed this course. Your learning journey is complete.
            </p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-600">Progress</span>
              <span className="font-black text-emerald-600">100%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-emerald-100 overflow-hidden">
              <div className="h-full w-full rounded-full bg-emerald-500" />
            </div>
          </div>

          <div className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black text-emerald-800 bg-emerald-100/80 border border-emerald-200 select-none">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Course Completed</span>
          </div>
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
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-slate-800/85 text-slate-200 border border-slate-600/60">
            <span>🔒</span>
            <span>LOCKED</span>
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

        <div className="p-3 rounded-xl bg-slate-100 border border-slate-200/80 text-xs text-slate-600 font-semibold leading-relaxed">
          🔒 This course hasn&apos;t been assigned to you yet. Please contact your teacher.
        </div>
      </div>
    </article>
  );

  return (
    <div className="space-y-8">
      {/* MY LEARNING HERO HEADER */}
      <section className="space-y-5">
        <div
          className="relative overflow-hidden rounded-3xl bg-[#04132a] border border-sky-400/25 shadow-lg bg-cover bg-right sm:bg-center min-h-[176px] sm:min-h-[210px] flex items-center"
          style={{ backgroundImage: "url('/images/student-learning-header.webp')" }}
        >
          {/* Left-to-right readability gradient & subtle glowing accents */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#04132a]/95 via-[#04132a]/80 sm:via-[#04132a]/60 to-transparent pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 w-56 h-56 rounded-full bg-sky-500/20 blur-3xl pointer-events-none" />
          <div className="absolute left-1/3 -top-12 w-48 h-48 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />

          <div className="relative z-10 w-full p-6 sm:p-8 md:p-10 max-w-xl">
            <div className="flex items-start gap-3.5 sm:gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-[#04132a] flex items-center justify-center shadow-[0_6px_20px_rgba(251,191,36,0.35)] shrink-0">
                <GraduationCap className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.25]" />
              </div>
              <div className="space-y-1.5 min-w-0">
                <h1 className="text-2xl sm:text-3xl md:text-4xl font-black text-white tracking-tight leading-tight">
                  My{' '}
                  <span className="bg-gradient-to-r from-sky-400 via-cyan-300 to-teal-300 bg-clip-text text-transparent">
                    Learning
                  </span>
                </h1>
                <p className="text-xs sm:text-sm text-sky-100/85 font-medium leading-relaxed">
                  Access your assigned courses, track your progress and complete your learning goals.
                </p>
              </div>
            </div>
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
          {/* 1. IN PROGRESS / ASSIGNED COURSES */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                Active Assigned Courses
              </h2>
              <span className="text-xs font-bold text-[#026fc3] bg-sky-50 px-2.5 py-0.5 rounded-full border border-sky-200/70">
                {inProgressCourses.length} Active
              </span>
            </div>
            {inProgressCourses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-2">
                <p className="text-sm font-bold text-slate-700">No active courses right now</p>
                <p className="text-xs text-slate-500">
                  When your teacher assigns an open course to you, it will appear here.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {inProgressCourses.map(renderInProgressCard)}
              </div>
            )}
          </section>

          {/* 2. UPCOMING COURSES */}
          {upcomingCourses.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Upcoming Courses
                </h2>
                <span className="text-xs font-bold text-amber-800 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200/70">
                  {upcomingCourses.length} Upcoming
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {upcomingCourses.map(renderUpcomingCard)}
              </div>
            </section>
          )}

          {/* 3. EXPIRED COURSES */}
          {expiredCourses.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Expired Courses
                </h2>
                <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full border border-rose-200/70">
                  {expiredCourses.length} Expired
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {expiredCourses.map(renderExpiredCard)}
              </div>
            </section>
          )}

          {/* 4. COMPLETED COURSES */}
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
                Complete all required lessons, quizzes, and activities in an assigned course to earn your completion badge.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {completedCourses.map(renderCompletedCard)}
              </div>
            )}
          </section>

          {/* 5. LOCKED COURSES */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                  Explore Courses
                </h2>
                <p className="text-xs text-slate-500 font-medium">
                  Unassigned courses in the EdTechra catalogue are locked until assigned by your teacher.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-full border border-slate-200">
                {lockedCourses.length} Locked
              </span>
            </div>
            {lockedCourses.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-6 text-center text-xs text-slate-500 font-medium">
                All published courses in the catalogue have been assigned to you.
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
