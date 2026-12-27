import { Suspense, lazy, useCallback } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { AuthProvider, getRoleHomePath, useAuth, type LogoutReason } from '@/features/auth/auth-context';
import { ProtectedRoute, RoleGuard } from '@/features/auth/guards';
import { AppShell } from '@/components/layout/app-shell';
import { Skeleton } from '@/components/ui/skeleton';

// Lazy-loaded feature modules
const LoginPage = lazy(() => import('@/features/auth/login-page'));
const AdminDashboardPage = lazy(() => import('@/features/admin/dashboard-page'));
const DepartmentsPage = lazy(() => import('@/features/admin/departments-page'));
const CoursesPage = lazy(() => import('@/features/admin/courses-page'));
const SemestersPage = lazy(() => import('@/features/admin/semesters-page'));
const StudentsPage = lazy(() => import('@/features/admin/students-page'));
const FacultyPage = lazy(() => import('@/features/admin/faculty-page'));
const RolesPage = lazy(() => import('@/features/admin/roles-page'));
const UsersPage = lazy(() => import('@/features/admin/users-page'));
const FacultyProfilePage = lazy(() => import('@/features/faculty/faculty-profile-page'));
const StudentProfilePage = lazy(() => import('@/features/student/student-profile-page'));
const AccountPage = lazy(() => import('@/features/account/account-page'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        // Never retry 401/403/404/409/429
        const status = (error as { status?: number })?.status;
        if (status && [400, 401, 403, 404, 409, 429].includes(status)) {
          return false;
        }
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
    },
  },
});

function RouteFallback() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-56" />
      <Skeleton className="h-4 w-80" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

function RoleHomeRedirect() {
  const { session, isAuthenticated } = useAuth();
  if (!isAuthenticated || !session) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getRoleHomePath(session.role)} replace />;
}

function AppRoutes() {
  const navigate = useNavigate();

  const handleSessionExpiredRedirect = useCallback(
    (reason: LogoutReason) => {
      if (window.location.pathname !== '/login') {
        navigate(`/login?reason=${reason}`, { replace: true });
      }
    },
    [navigate],
  );

  return (
    <AuthProvider onSessionExpiredRedirect={handleSessionExpiredRedirect}>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<RoleHomeRedirect />} />

              {/* Admin & SuperAdmin Workspace */}
              <Route path="admin" element={<RoleGuard allowedRoles={['SuperAdmin', 'Admin']} />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="departments" element={<DepartmentsPage />} />
                <Route path="courses" element={<CoursesPage />} />
                <Route path="semesters" element={<SemestersPage />} />
                <Route path="students" element={<StudentsPage />} />
                <Route path="faculty" element={<FacultyPage />} />
                <Route path="roles" element={<RolesPage />} />
                <Route path="users" element={<UsersPage />} />
              </Route>

              {/* Faculty Workspace */}
              <Route path="faculty" element={<RoleGuard allowedRoles={['Faculty']} />}>
                <Route path="profile" element={<FacultyProfilePage />} />
              </Route>

              {/* Student Workspace */}
              <Route path="student" element={<RoleGuard allowedRoles={['Student']} />}>
                <Route path="profile" element={<StudentProfilePage />} />
              </Route>

              {/* Account & Security (All Authenticated Roles including Custom Roles e.g. Accountant) */}
              <Route path="account" element={<AccountPage />} />

              <Route path="*" element={<RoleHomeRedirect />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  );
}
