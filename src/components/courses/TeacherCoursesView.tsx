import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Layers,
  BookOpen,
  ArrowRight,
  Sparkles,
  Search,
  Users,
  CheckCircle2,
  SlidersHorizontal,
  Eye,
  Send,
  BarChart3,
  Lock
} from 'lucide-react';
import { Course, TeacherHubCourse } from '@/types/courseStudio';
import { CourseCoverImage } from '@/utils/courseCover';

interface TeacherCoursesViewProps {
  courses: TeacherHubCourse[];
  studioDraftsCount: number;
  loading: boolean;
  onCreateCourse: () => void;
  onAssignCourse: (course: TeacherHubCourse) => void;
}

export const TeacherCoursesView: React.FC<TeacherCoursesViewProps> = ({
  courses,
  studioDraftsCount,
  loading,
  onCreateCourse,
  onAssignCourse
}) => {
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [selectedSubject, setSelectedSubject] = useState('all');
  const [selectedGrade, setSelectedGrade] = useState('all');
  const [ownershipFilter, setOwnershipFilter] = useState<'all' | 'mine' | 'others'>('all');

  const subjects = useMemo(() => {
    const set = new Set<string>();
    courses.forEach(c => {
      if (c.subject?.trim()) set.add(c.subject.trim());
    });
    return Array.from(set).sort();
  }, [courses]);

  const grades = useMemo(() => {
    const set = new Set<string>();
    courses.forEach(c => {
      if (c.grade_level?.trim()) set.add(c.grade_level.trim());
    });
    return Array.from(set).sort();
  }, [courses]);

  const filteredCourses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return courses.filter(c => {
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        (c.subject || '').toLowerCase().includes(q) ||
        (c.teacher_name || '').toLowerCase().includes(q) ||
        (c.short_description || '').toLowerCase().includes(q);

      const matchesSubject = selectedSubject === 'all' || c.subject === selectedSubject;
      const matchesGrade = selectedGrade === 'all' || c.grade_level === selectedGrade;
      const matchesOwnership =
        ownershipFilter === 'all' ||
        (ownershipFilter === 'mine' && c.is_owner) ||
        (ownershipFilter === 'others' && !c.is_owner);

      return matchesSearch && matchesSubject && matchesGrade && matchesOwnership;
    });
  }, [courses, search, selectedSubject, selectedGrade, ownershipFilter]);

  const getStatusBadge = (status: Course['status']) => {
    if (status === 'published') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
          Published
        </span>
      );
    }
    if (status === 'archived') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
          Archived
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        Draft
      </span>
    );
  };

  return (
    <div className="space-y-8">
      {/* ===================================================================== */}
      {/* SECTION A – DIGITAL COURSE STUDIO (Relocated from Classes Page)     */}
      {/* ===================================================================== */}
      <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-sky-200/80 bg-gradient-to-r from-[#e0f2fe]/90 via-[#f0f9ff]/90 to-[#ede9fe]/70 shadow-sm p-6 sm:p-8 lg:p-10">
        <div className="absolute top-0 right-1/4 w-80 h-80 bg-sky-300/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-10 right-10 w-96 h-96 bg-purple-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          <div className="lg:col-span-8 space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100/90 text-[#026fc3] text-xs font-black uppercase tracking-wider border border-sky-300/50 shadow-2xs">
              <Sparkles className="w-3.5 h-3.5 text-[#026fc3]" />
              <span>Teacher Studio</span>
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight leading-tight">
                Create a Digital Course{' '}
                <span className="block sm:inline bg-gradient-to-r from-[#026fc3] via-sky-600 to-fuchsia-600 bg-clip-text text-transparent">
                  for Your Class
                </span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-medium max-w-xl leading-relaxed">
                Turn your ideas into interactive lessons with videos, quizzes, activities and more. Teach across any number of classrooms and track every learner&apos;s progress.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onCreateCourse}
                className="group relative inline-flex items-center justify-center gap-2 px-6 sm:px-7 py-3 rounded-full text-sm font-black text-white bg-gradient-to-r from-[#026fc3] via-[#0284c7] to-[#0ea5e9] hover:from-[#025ca5] hover:via-[#0275b1] hover:to-[#0284c7] shadow-[0_4px_16px_rgba(2,111,195,0.35)] hover:shadow-[0_6px_22px_rgba(2,111,195,0.45)] active:scale-[0.98] transition-all duration-200 cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span>Create Course</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/course-studio')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-full text-sm font-bold text-slate-700 bg-white/90 hover:bg-white border border-stone-200/90 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
              >
                <Layers className="w-4 h-4 text-[#026fc3]" />
                <span>Open Studio ({studioDraftsCount})</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-4 hidden lg:flex flex-col items-center justify-center text-center space-y-2">
            <div className="w-full max-w-[260px] aspect-[4/3] rounded-2xl overflow-hidden bg-white/80 p-4 border border-sky-100 shadow-xs flex flex-col items-center justify-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#026fc3] flex items-center justify-center shadow-inner">
                <BookOpen className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-black text-slate-900">Your Ideas &bull; Your Impact</p>
                <p className="text-[11px] text-slate-500 font-medium">Interactive Units &amp; Lessons</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* SECTION B – MY COURSES & ACCESSIBLE CATALOGUE                         */}
      {/* ===================================================================== */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              My Courses
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 font-medium">
              Manage your digital courses, monitor student completion, or explore published courses from fellow teachers.
            </p>
          </div>
          <div className="text-xs font-bold text-slate-500">
            Showing {filteredCourses.length} of {courses.length} course{courses.length === 1 ? '' : 's'}
          </div>
        </div>

        {/* Search & Filters Toolbar */}
        <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Ownership Tabs */}
          <div className="flex items-center gap-1 bg-slate-100/80 p-1 rounded-xl shrink-0">
            {([
              { id: 'all', label: 'All Courses' },
              { id: 'mine', label: 'Created by Me' },
              { id: 'others', label: 'Other Teachers' }
            ] as const).map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOwnershipFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  ownershipFilter === tab.id
                    ? 'bg-white text-[#026fc3] shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search + Subject + Grade */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1 lg:justify-end">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search courses or teachers..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-400"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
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

              <select
                value={selectedGrade}
                onChange={e => setSelectedGrade(e.target.value)}
                aria-label="Filter by grade"
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-500/30 cursor-pointer"
              >
                <option value="all">All Grades</option>
                {grades.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Courses Grid */}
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
        ) : filteredCourses.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 text-[#026fc3] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <h3 className="text-base font-black text-slate-900">No courses match your filters</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Try clearing your search or filter selections, or create a brand new digital course using the Teacher Studio above.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredCourses.map(course => (
              <article
                key={course.id}
                className="group bg-white rounded-2xl border border-slate-200/85 shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 overflow-hidden flex flex-col"
              >
                {/* Thumbnail */}
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
                  <CourseCoverImage
                    course={course as unknown as Course}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    {getStatusBadge(course.status)}
                  </div>
                  {!course.is_owner && (
                    <div className="absolute top-3 right-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-900/75 text-white backdrop-blur-xs">
                        By {course.teacher_name}
                      </span>
                    </div>
                  )}
                </div>

                {/* Content */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                      <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-[#026fc3] border border-sky-200/70">
                        {course.subject || 'General'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {course.grade_level || 'All Grades'}
                      </span>
                    </div>

                    <h3 className="text-base font-black text-slate-900 line-clamp-2 leading-snug">
                      {course.title}
                    </h3>

                    {/* Metadata Row: Units/Lessons & Enrolled Students */}
                    <div className="flex items-center justify-between text-xs text-slate-500 font-semibold pt-1">
                      <span className="inline-flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        {course.units_count} {course.units_count === 1 ? 'Unit' : 'Units'} &bull; {course.episodes_count} {course.episodes_count === 1 ? 'Lesson' : 'Lessons'}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {course.enrolled_students_count} {course.enrolled_students_count === 1 ? 'Student' : 'Students'}
                      </span>
                    </div>
                  </div>

                  {/* Completion Statistics */}
                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-600 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        Completion
                      </span>
                      <span className="font-black text-slate-900">
                        {course.completion_rate_percent}% ({course.completed_students_count}/{course.enrolled_students_count})
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#026fc3] to-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(0, course.completion_rate_percent))}%` }}
                      />
                    </div>

                    {/* Actions */}
                    <div className="pt-2 flex items-center gap-2">
                      {course.can_edit ? (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate(`/course-studio/${course.id}`)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-white bg-[#026fc3] hover:bg-[#025ca5] transition-colors cursor-pointer"
                          >
                            <span>Manage Course</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onAssignCourse(course)}
                            title="Assign to Classrooms"
                            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#026fc3] hover:border-sky-300 hover:bg-sky-50/60 transition-colors cursor-pointer"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/course-studio/${course.id}/analytics`)}
                            title="Course Analytics"
                            className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:text-[#026fc3] hover:border-sky-300 hover:bg-sky-50/60 transition-colors cursor-pointer"
                          >
                            <BarChart3 className="w-4 h-4" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => navigate(`/course-studio/${course.id}/preview?mode=student`)}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-black text-slate-700 bg-slate-100 hover:bg-slate-200/80 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>View Course</span>
                          </button>
                          <span
                            title="You can view this course, but only the author can edit it."
                            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-bold text-slate-400"
                          >
                            <Lock className="w-3 h-3" />
                            Read-only
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
