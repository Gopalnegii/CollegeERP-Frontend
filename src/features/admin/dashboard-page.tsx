import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  Layers,
  Shield,
  Users,
} from 'lucide-react';
import {
  coursesAdapter,
  departmentsAdapter,
  facultyAdapter,
  rolesAdapter,
  studentsAdapter,
} from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { diagnosticsStore } from '@/lib/diagnostics-store';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

export default function AdminDashboardPage() {
  const studentsQ = useQuery({ queryKey: queryKeys.students.all, queryFn: studentsAdapter.getAll });
  const facultyQ = useQuery({ queryKey: queryKeys.faculty.all, queryFn: facultyAdapter.getAll });
  const departmentsQ = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: departmentsAdapter.getAll,
  });
  const coursesQ = useQuery({ queryKey: queryKeys.courses.all, queryFn: coursesAdapter.getAll });
  const rolesQ = useQuery({ queryKey: queryKeys.roles.all, queryFn: rolesAdapter.getAll });

  const recentErrors = useSyncExternalStore(
    diagnosticsStore.subscribe,
    diagnosticsStore.getSnapshot,
  );

  const kpis = [
    {
      label: 'Students',
      value: studentsQ.data?.length ?? 0,
      loading: studentsQ.isLoading,
      to: '/admin/students',
      icon: GraduationCap,
      accent: 'bg-indigo-50 text-indigo-600',
    },
    {
      label: 'Faculty',
      value: facultyQ.data?.length ?? 0,
      loading: facultyQ.isLoading,
      to: '/admin/faculty',
      icon: Users,
      accent: 'bg-emerald-50 text-emerald-600',
    },
    {
      label: 'Departments',
      value: departmentsQ.data?.length ?? 0,
      loading: departmentsQ.isLoading,
      to: '/admin/departments',
      icon: Building2,
      accent: 'bg-sky-50 text-sky-600',
    },
    {
      label: 'Courses',
      value: coursesQ.data?.length ?? 0,
      loading: coursesQ.isLoading,
      to: '/admin/courses',
      icon: BookOpen,
      accent: 'bg-violet-50 text-violet-600',
    },
    {
      label: 'Roles',
      value: rolesQ.data?.length ?? 0,
      loading: rolesQ.isLoading,
      to: '/admin/roles',
      icon: Shield,
      accent: 'bg-amber-50 text-amber-600',
    },
  ];

  const quickActions = [
    {
      title: 'Enroll New Student',
      description: 'Create student profile, enrollment number, and portal credentials.',
      to: '/admin/students',
      icon: GraduationCap,
    },
    {
      title: 'Onboard Faculty Member',
      description: 'Assign faculty code, department, and login account.',
      to: '/admin/faculty',
      icon: Users,
    },
    {
      title: 'Manage Academic Structure',
      description: 'Configure departments, courses, and semester ranges.',
      to: '/admin/semesters',
      icon: Layers,
    },
    {
      title: 'Manage Users & Roles',
      description: 'Provision staff accounts (e.g. Accountant) and custom roles.',
      to: '/admin/users',
      icon: Shield,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Admin Dashboard"
        description="Real-time overview of academic entities, directory totals, and API health."
      />

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="group block">
              <Card className="transition hover:border-indigo-300 hover:shadow-sm">
                <CardContent className="flex items-center justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                    {kpi.loading ? (
                      <Skeleton className="mt-2 h-7 w-12" />
                    ) : (
                      <p className="mt-1 text-2xl font-bold text-slate-900">{kpi.value}</p>
                    )}
                  </div>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${kpi.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick Actions */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Jump directly to common administrative workflows.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <Link
                  key={action.title}
                  to={action.to}
                  className="group flex items-start gap-3 rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700 group-hover:bg-indigo-100 group-hover:text-indigo-700">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-slate-900">{action.title}</p>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600" />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">{action.description}</p>
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>

        {/* Recent API Error Diagnostics */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-600" />
              Recent Error Diagnostics
            </CardTitle>
            <CardDescription>
              Latest API responses with backend traceIds (use Diagnostics drawer for full log).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {recentErrors.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
                <p className="text-xs font-medium text-slate-700">All systems nominal</p>
                <p className="mt-1 text-xs text-slate-500">No recent API errors in this session.</p>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {recentErrors.slice(0, 4).map((entry) => (
                  <li
                    key={entry.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={entry.status === 409 ? 'amber' : 'rose'}>
                        {entry.status || 'NET'}
                      </Badge>
                      <span className="truncate font-mono text-[11px] text-slate-600">
                        {entry.method} {entry.url}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-slate-700">{entry.message}</p>
                    {entry.traceId && (
                      <p className="mt-1 truncate font-mono text-[10px] text-slate-500">
                        traceId: {entry.traceId}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
