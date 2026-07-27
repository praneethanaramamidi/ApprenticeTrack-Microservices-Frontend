import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { useAuth } from './auth/AuthContext';
import { homePathForRole, ROLES } from './auth/roles';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import TraineeListPage from './pages/TraineeListPage';
import EmployerListPage from './pages/EmployerListPage';
import EnrollmentListPage from './pages/EnrollmentListPage';
import TraineeOjtLogPage from './pages/TraineeOjtLogPage';
import SupervisorOjtLogPage from './pages/SupervisorOjtLogPage';
import EmployerVacancyPage from './pages/EmployerVacancyPage';
import EmployerRosterPage from './pages/EmployerRosterPage';
import EmployerAttendancePage from './pages/EmployerAttendancePage';
import AssessorTestListPage from './pages/AssessorTestListPage';
import AssessmentEntryPage from './pages/AssessmentEntryPage';
import TestQuestionsPage from './pages/TestQuestionsPage';
import ReassessmentTrackerPage from './pages/ReassessmentTrackerPage';
import PlacementListPage from './pages/PlacementListPage';
import AttendanceListPage from './pages/AttendanceListPage';
import ResultListPage from './pages/ResultListPage';
import TraineeResultsPage from './pages/TraineeResultsPage';
import StipendListPage from './pages/StipendListPage';
import CertificateListPage from './pages/CertificateListPage';
import TraineeCertificatesPage from './pages/TraineeCertificatesPage';
import TraineeProgressPage from './pages/TraineeProgressPage';
import TraineeCoursesPage from './pages/TraineeCoursesPage';
import TraineeCourseContentPage from './pages/TraineeCourseContentPage';
import TraineeStipendPage from './pages/TraineeStipendPage';
import TraineeTestListPage from './pages/TraineeTestListPage';
import TraineeTestAttemptPage from './pages/TraineeTestAttemptPage';
import NotificationListPage from './pages/NotificationListPage';
import AuditLogPage from './pages/AuditLogPage';
import CourseManagementPage from './pages/CourseManagementPage';
import UserManagementPage from './pages/UserManagementPage';
import AssessorListPage from './pages/AssessorListPage';
import BatchListPage from './pages/BatchListPage';
import VacancyBoardPage from './pages/VacancyBoardPage';
import AppShell from './components/layout/AppShell';
import ProfilePage from './pages/ProfilePage';
import PlaceholderPage from './pages/PlaceholderPage';

// Sends "/" to the right place depending on auth state.
function RootRedirect() {
  const { isAuthenticated, user } = useAuth();
  return (
    <Navigate
      to={isAuthenticated ? homePathForRole(user.role) : '/login'}
      replace
    />
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* All authenticated routes render inside the application shell */}
      <Route element={<AppShell />}>
      {/* Any authenticated user */}
      <Route element={<ProtectedRoute />}>
        <Route path="/notifications" element={<NotificationListPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/soon" element={<PlaceholderPage />} />
      </Route>

      {/* Shared: Vocational Admin + Placement Officer */}
      <Route element={<ProtectedRoute allow={[ROLES.ADMIN, ROLES.PLACEMENT_OFFICER]} />}>
        <Route path="/batches" element={<BatchListPage />} />
        <Route path="/vacancies" element={<VacancyBoardPage />} />
      </Route>

      {/* Role-specific dashboards */}
      <Route element={<ProtectedRoute allow={[ROLES.TRAINEE]} />}>
        <Route path="/trainee" element={<DashboardPage />} />
        <Route path="/trainee/ojt-logs" element={<TraineeOjtLogPage />} />
        <Route path="/trainee/results" element={<TraineeResultsPage />} />
        <Route path="/trainee/stipends" element={<TraineeStipendPage />} />
        <Route path="/trainee/tests" element={<TraineeTestListPage />} />
        <Route path="/trainee/tests/:testId" element={<TraineeTestAttemptPage />} />
        <Route path="/trainee/certificates" element={<TraineeCertificatesPage />} />
        <Route path="/trainee/progress" element={<TraineeProgressPage />} />
        <Route path="/trainee/courses" element={<TraineeCoursesPage />} />
        <Route path="/trainee/courses/:courseId" element={<TraineeCourseContentPage />} />
      </Route>
      <Route element={<ProtectedRoute allow={[ROLES.EMPLOYER]} />}>
        <Route path="/employer" element={<DashboardPage />} />
        <Route path="/employer/ojt-logs" element={<SupervisorOjtLogPage />} />
        <Route path="/employer/vacancies" element={<EmployerVacancyPage />} />
        <Route path="/employer/roster" element={<EmployerRosterPage />} />
        <Route path="/employer/attendance-summary" element={<EmployerAttendancePage />} />
      </Route>
      <Route element={<ProtectedRoute allow={[ROLES.ASSESSOR]} />}>
        <Route path="/assessor" element={<DashboardPage />} />
        <Route path="/assessor/tests" element={<AssessorTestListPage />} />
        <Route path="/assessor/tests/:testId" element={<AssessmentEntryPage />} />
        <Route path="/assessor/tests/:testId/questions" element={<TestQuestionsPage />} />
        <Route path="/assessor/reassessments" element={<ReassessmentTrackerPage />} />
      </Route>
      <Route element={<ProtectedRoute allow={[ROLES.PLACEMENT_OFFICER]} />}>
        <Route path="/placement" element={<DashboardPage />} />
        <Route path="/placements" element={<PlacementListPage />} />
      </Route>
      <Route element={<ProtectedRoute allow={[ROLES.STIPEND_ADMIN]} />}>
        <Route path="/stipend" element={<DashboardPage />} />
        <Route path="/attendance" element={<AttendanceListPage />} />
        <Route path="/stipends" element={<StipendListPage />} />
      </Route>
      <Route element={<ProtectedRoute allow={[ROLES.ADMIN]} />}>
        <Route path="/admin" element={<DashboardPage />} />
        <Route path="/trainees" element={<TraineeListPage />} />
        <Route path="/employers" element={<EmployerListPage />} />
        <Route path="/enrollments" element={<EnrollmentListPage />} />
        <Route path="/results" element={<ResultListPage />} />
        <Route path="/certificates" element={<CertificateListPage />} />
        <Route path="/audit-logs" element={<AuditLogPage />} />
        <Route path="/courses" element={<CourseManagementPage />} />
        <Route path="/users" element={<UserManagementPage />} />
        <Route path="/assessors" element={<AssessorListPage />} />
      </Route>
      </Route>

      {/* Unknown routes fall back to root. */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
