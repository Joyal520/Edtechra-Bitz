import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AppLayout } from '@/layouts/AppLayout';
import { HomePage } from '@/pages/HomePage';
import { ClassesPage } from '@/pages/classes/ClassesPage';
import { ClassroomDetailPage } from '@/pages/classes/ClassroomDetailPage';
import { AuthPage } from '@/pages/AuthPage';
import { AdminRoute } from '@/routes/AdminRoute';
import { TeacherRoute } from '@/routes/TeacherRoute';
import { CoursePlayerSkeleton } from '@/components/course-studio/CoursePlayerSkeleton';
import { KnowledgeBitzSplash } from '@/components/Explore/KnowledgeBitz/KnowledgeBitzSplash';

// Lazy-loaded feature bundles for fast initial page load & code splitting
const AdminPage = lazy(() => import('@/pages/AdminPage').then(m => ({ default: m.AdminPage })));
const CoursesPage = lazy(() => import('@/pages/courses/CoursesPage').then(m => ({ default: m.CoursesPage })));
const JoinClassroomPage = lazy(() => import('@/pages/classes/JoinClassroomPage').then(m => ({ default: m.JoinClassroomPage })));
const CreateClassroomPage = lazy(() => import('@/pages/classes/CreateClassroomPage').then(m => ({ default: m.CreateClassroomPage })));
const TeacherResourcesPage = lazy(() => import('@/pages/classes/TeacherResourcesPage').then(m => ({ default: m.TeacherResourcesPage })));
const SharedChampionsCertificatePage = lazy(() => import('@/pages/classes/SharedChampionsCertificatePage').then(m => ({ default: m.SharedChampionsCertificatePage })));
const LiveQuizLobbyPage = lazy(() => import('@/pages/classes/live-quiz/LiveQuizLobbyPage').then(m => ({ default: m.LiveQuizLobbyPage })));
const LiveQuizHostPage = lazy(() => import('@/pages/classes/live-quiz/LiveQuizHostPage').then(m => ({ default: m.LiveQuizHostPage })));
const LiveQuizPlayPage = lazy(() => import('@/pages/classes/live-quiz/LiveQuizPlayPage').then(m => ({ default: m.LiveQuizPlayPage })));
const LiveQuizJoinPage = lazy(() => import('@/pages/classes/live-quiz/LiveQuizJoinPage').then(m => ({ default: m.LiveQuizJoinPage })));
const CourseStudioDashboardPage = lazy(() => import('@/pages/course-studio/CourseStudioDashboardPage').then(m => ({ default: m.CourseStudioDashboardPage })));
const CourseEditorPage = lazy(() => import('@/pages/course-studio/CourseEditorPage').then(m => ({ default: m.CourseEditorPage })));
const CoursePreviewPage = lazy(() => import('@/pages/course-studio/CoursePreviewPage').then(m => ({ default: m.CoursePreviewPage })));
const CourseAnalyticsPage = lazy(() => import('@/pages/course-studio/CourseAnalyticsPage').then(m => ({ default: m.CourseAnalyticsPage })));
const StudentCoursePlayerPage = lazy(() => import('@/pages/classes/courses/StudentCoursePlayerPage').then(m => ({ default: m.StudentCoursePlayerPage })));
const AssessmentBuilderPage = lazy(() => import('@/pages/classes/AssessmentBuilderPage').then(m => ({ default: m.AssessmentBuilderPage })));
const StudentExamPage = lazy(() => import('@/pages/classes/StudentExamPage').then(m => ({ default: m.StudentExamPage })));
const LibraryPage = lazy(() => import('@/pages/library/LibraryPage').then(m => ({ default: m.LibraryPage })));
const PriorityAppViewerPage = lazy(() => import('@/pages/library/PriorityAppViewerPage').then(m => ({ default: m.PriorityAppViewerPage })));
const PresentationViewerPage = lazy(() => import('@/pages/library/PresentationViewerPage').then(m => ({ default: m.PresentationViewerPage })));
const MobileControllerPage = lazy(() => import('@/pages/library/MobileControllerPage').then(m => ({ default: m.MobileControllerPage })));
const AdminLibraryPage = lazy(() => import('@/pages/admin/AdminLibraryPage').then(m => ({ default: m.AdminLibraryPage })));
const ExplorePage = lazy(() => import('@/pages/ExplorePage').then(m => ({ default: m.ExplorePage })));
const KnowledgeBitzDetailPage = lazy(() => import('@/pages/KnowledgeBitzDetailPage').then(m => ({ default: m.KnowledgeBitzDetailPage })));

export const AppRoutes: React.FC = () => {
  const { pathname } = useLocation();
  const isKnowledgeBitzRoute = pathname.startsWith('/explore');

  return (
    <Suspense fallback={isKnowledgeBitzRoute ? <KnowledgeBitzSplash /> : <CoursePlayerSkeleton />}>
      <Routes>
        <Route path="/c/:shareId" element={<SharedChampionsCertificatePage />} />
        <Route path="/champions/certificate" element={<SharedChampionsCertificatePage />} />
        <Route path="/" element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="explore/knowledge-bitz" element={<ExplorePage />} />
          <Route path="explore/knowledge-bitz/:factId" element={<KnowledgeBitzDetailPage />} />
          <Route path="classes" element={<ClassesPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:courseId" element={<CoursesPage />} />
          <Route path="classes/create" element={<CreateClassroomPage />} />
          <Route path="classes/join" element={<JoinClassroomPage />} />
          <Route path="classes/join/:code" element={<JoinClassroomPage />} />
          <Route path="classes/:id" element={<ClassroomDetailPage />} />
          <Route path="classes/:id/resources" element={<TeacherResourcesPage />} />

          {/* EdTechra Library & Realtime Presentation Routes */}
          <Route path="library" element={<LibraryPage />} />
          <Route path="library/app/:id" element={<PriorityAppViewerPage />} />
          <Route path="library/present/:id" element={<PresentationViewerPage />} />
          <Route path="library/controller" element={<MobileControllerPage />} />
          <Route path="library/controller/:code" element={<MobileControllerPage />} />
          
          {/* Assessment & Survey Studio (Teacher Authoring) Routes */}
          <Route path="classes/:classroomId/assessments/builder" element={<AssessmentBuilderPage />} />
          <Route path="classes/:classroomId/assessments/builder/:assessmentId" element={<AssessmentBuilderPage />} />
          
          {/* Student Examination & Assessment Taking Routes */}
          <Route path="classes/:classroomId/exams/:examId" element={<StudentExamPage />} />
          <Route path="classes/:classroomId/assessments/:assessmentId" element={<StudentExamPage />} />
          
          {/* Live Quiz Routes */}
          <Route path="classes/live-quiz/join" element={<LiveQuizJoinPage />} />
          <Route path="classes/live-quiz/join/:pin" element={<LiveQuizJoinPage />} />
          <Route path="classes/:classroomId/live-quiz/lobby/:pin" element={<LiveQuizLobbyPage />} />
          <Route path="classes/:classroomId/live-quiz/host/:sessionId" element={<LiveQuizHostPage />} />
          <Route path="classes/:classroomId/live-quiz/play/:sessionId" element={<LiveQuizPlayPage />} />

          {/* Course Studio (Teacher-Level Studio) Routes — Strictly guarded for Teachers/Admins */}
          <Route
            path="course-studio"
            element={
              <TeacherRoute>
                <CourseStudioDashboardPage />
              </TeacherRoute>
            }
          />
          <Route
            path="course-studio/:courseId"
            element={
              <TeacherRoute>
                <CourseEditorPage />
              </TeacherRoute>
            }
          />
          <Route
            path="course-studio/:courseId/preview"
            element={
              <TeacherRoute>
                <CoursePreviewPage />
              </TeacherRoute>
            }
          />
          <Route
            path="course-studio/:courseId/analytics"
            element={
              <TeacherRoute>
                <CourseAnalyticsPage />
              </TeacherRoute>
            }
          />

          {/* Student Classroom Course Player */}
          <Route path="classes/:classroomId/courses/:courseId" element={<StudentCoursePlayerPage />} />
          <Route path="classes/:classroomId/courses/:courseId/learn" element={<StudentCoursePlayerPage />} />

          <Route path="auth" element={<AuthPage />} />
          <Route path="login" element={<AuthPage />} />
          <Route path="signup" element={<AuthPage />} />
          <Route
            path="admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />
          <Route
            path="admin/library"
            element={
              <AdminRoute>
                <AdminLibraryPage />
              </AdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
  );
};
