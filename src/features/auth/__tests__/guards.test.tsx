import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, getRoleHomePath } from '@/features/auth/auth-context';
import { ProtectedRoute, RoleGuard } from '@/features/auth/guards';

function renderWithRouter(initialPath: string, storedSession?: Record<string, unknown>) {
  if (storedSession) {
    sessionStorage.setItem('college_erp_session_v1', JSON.stringify(storedSession));
  } else {
    sessionStorage.clear();
  }

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<RoleGuard allowedRoles={['Admin']} />}>
                <Route index element={<div>Admin Workspace</div>} />
              </Route>
              <Route path="/account" element={<div>Account Screen</div>} />
            </Route>
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Auth & RBAC Route Guards', () => {
  it('redirects unauthenticated users to /login', () => {
    renderWithRouter('/admin');
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('allows Admin users into /admin workspace', () => {
    renderWithRouter('/admin', {
      token: 'eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjQxMDI0NDQ4MDB9.sig',
      userId: 1,
      email: 'admin@college.edu',
      role: 'Admin',
      expiresAt: Date.now() + 300_000,
    });

    expect(screen.getByText('Admin Workspace')).toBeInTheDocument();
  });

  it('blocks Student users from /admin with Access Restricted view', () => {
    renderWithRouter('/admin', {
      token: 'eyJhbGciOiJIUzI1NiJ9.eyJleHAiOjQxMDI0NDQ4MDB9.sig',
      userId: 2,
      email: 'student@college.edu',
      role: 'Student',
      expiresAt: Date.now() + 300_000,
    });

    expect(screen.getByText('Access Restricted')).toBeInTheDocument();
    expect(screen.queryByText('Admin Workspace')).not.toBeInTheDocument();
  });

  it('resolves role home paths including custom roles like Accountant', () => {
    expect(getRoleHomePath('Admin')).toBe('/admin');
    expect(getRoleHomePath('Faculty')).toBe('/faculty/profile');
    expect(getRoleHomePath('Student')).toBe('/student/profile');
    expect(getRoleHomePath('Accountant')).toBe('/account');
  });
});
