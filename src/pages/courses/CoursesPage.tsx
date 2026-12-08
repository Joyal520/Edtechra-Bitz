import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, BookOpen, LogIn, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { courseStudioService } from '@/services/courseStudioService';
import {
  Course,
  CoursesHubResponse,
  StudentHubCourse,
  TeacherHubCourse
} from '@/types/courseStudio';
import { TeacherCoursesView } from '@/components/courses/TeacherCoursesView';
import { StudentCoursesView } from '@/components/courses/StudentCoursesView';
import { CreateCourseModal } from '@/components/course-studio/CreateCourseModal';
import { CoursePublishModal } from '@/components/course-studio/CoursePublishModal';
import { CourseManagementModal } from '@/components/courses/CourseManagementModal';

export const CoursesPage: React.FC = () => {
  const { user, isTeacher, isAdmin, isAuthenticated, isLoading: authLoading, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [hubData, setHubData] = useState<CoursesHubResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [createCourseModalOpen, setCreateCourseModalOpen] = useState(false);
  const [publishTargetCourse, setPublishTargetCourse] = useState<Course | null>(null);
  const [manageTargetCourse, setManageTargetCourse] = useState<TeacherHubCourse | null>(null);

  const loadHub = useCallback(async () => {
    setLoading(true);
    setError(null);
    const delays = [0, 500, 1200];
    let lastErr: any = null;

    for (const delay of delays) {
      if (delay) await new Promise(r => setTimeout(r, delay));
      try {
        const res = await courseStudioService.getCoursesHub();
        setHubData(res);
        setLoading(false);
        return;
      } catch (err: any) {
        lastErr = err;
        const msg = String(err?.message || '');
        if (!/auth|401|session/i.test(msg)) break;
      }
    }

    setError(lastErr?.message || 'Unable to load courses.');
    setLoading(false);
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setLoading(false);
      setHubData(null);
      return;
    }
    loadHub();
  }, [authLoading, isAuthenticated, user?.id, isTeacher, isAdmin, loadHub]);

  const handleOpenCreateCourse = () => {
    if (!isAuthenticated) {
      openAuthModal('login', { type: 'action', action: 'create_course' });
      return;
    }
    setCreateCourseModalOpen(true);
  };

  const handleAssignCourse = (hubCourse: TeacherHubCourse) => {
    setManageTargetCourse(hubCourse);
  };

  const handleOpenClassroomPublish = async (hubCourse: TeacherHubCourse) => {
    try {
      const fullCourse = await courseStudioService.getCourse(hubCourse.id);
      setPublishTargetCourse(fullCourse);
    } catch (err: any) {
      alert(err?.message || 'Unable to open assignment settings for this course.');
    }
  };

  if (!authLoading && !isAuthenticated) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-sm p-8 sm:p-12 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-sky-50 text-[#026fc3] flex items-center justify-center mx-auto">
            <BookOpen className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              EdTechra Courses
            </h1>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Sign in as a teacher to create and manage digital courses, or sign in as a student to access your assigned courses and track your learning progress.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-sm font-black text-white bg-[#026fc3] hover:bg-[#025ca5] shadow-sm transition-colors cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>Sign In to Continue</span>
          </button>
        </div>
      </div>
    );
  }

  const isAuthoritativeTeacher =
    hubData
      ? (hubData.role === 'teacher' || hubData.role === 'admin')
      : (isTeacher || isAdmin);

  const isInitialHydration = authLoading || (loading && !hubData && !error);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {error && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-rose-800 text-xs sm:text-sm font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadHub}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white border border-rose-200 text-xs font-bold text-rose-700 hover:bg-rose-100/60 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {isInitialHydration ? (
        <div className="space-y-6 animate-pulse">
          <div className="h-44 rounded-3xl bg-white border border-slate-200/80" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map(n => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-4">
                <div className="aspect-video rounded-xl bg-slate-200" />
                <div className="h-5 bg-slate-200 rounded w-3/4" />
                <div className="h-4 bg-slate-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        </div>
      ) : isAuthoritativeTeacher ? (
        <TeacherCoursesView
          courses={(hubData?.role === 'teacher' || hubData?.role === 'admin' ? hubData.courses : []) as TeacherHubCourse[]}
          studioDraftsCount={
            hubData?.role === 'teacher' || hubData?.role === 'admin' ? hubData.studio_drafts_count : 0
          }
          loading={loading}
          onCreateCourse={handleOpenCreateCourse}
          onAssignCourse={handleAssignCourse}
        />
      ) : (
        <StudentCoursesView
          stats={
            hubData?.role === 'student'
              ? hubData.stats
              : { assigned_count: 0, completed_count: 0, overall_progress_percent: 0 }
          }
          courses={(hubData?.role === 'student' ? hubData.courses : []) as StudentHubCourse[]}
          loading={loading}
        />
      )}

      {!isInitialHydration && isAuthoritativeTeacher && (
        <>
          <CreateCourseModal
            isOpen={createCourseModalOpen}
            onClose={() => setCreateCourseModalOpen(false)}
            onSuccess={(c) => {
              loadHub();
              navigate(`/course-studio/${c.id}`);
            }}
          />

          {publishTargetCourse && (
            <CoursePublishModal
              course={publishTargetCourse}
              isOpen={Boolean(publishTargetCourse)}
              onClose={() => setPublishTargetCourse(null)}
              onSuccess={() => {
                loadHub();
                setPublishTargetCourse(null);
              }}
            />
          )}

          {manageTargetCourse && (
            <CourseManagementModal
              isOpen={Boolean(manageTargetCourse)}
              course={manageTargetCourse}
              onClose={() => setManageTargetCourse(null)}
              onOpenClassroomPublish={() => handleOpenClassroomPublish(manageTargetCourse)}
              onUpdated={loadHub}
            />
          )}
        </>
      )}
    </div>
  );
};
