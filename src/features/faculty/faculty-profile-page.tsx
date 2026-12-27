import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Building2, IdCard, Mail, ShieldCheck } from 'lucide-react';
import { departmentsAdapter, facultyAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function FacultyProfilePage() {
  const facultyQuery = useQuery({
    queryKey: queryKeys.faculty.me,
    queryFn: facultyAdapter.getMe,
  });

  const departmentId = facultyQuery.data?.departmentId;

  const departmentQuery = useQuery({
    queryKey: queryKeys.departments.detail(departmentId ?? 0),
    queryFn: () => departmentsAdapter.getById(departmentId!),
    enabled: Boolean(departmentId),
  });

  const faculty = facultyQuery.data;
  const department = departmentQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Faculty Profile"
        description="Your institutional faculty assignment and department details."
        actions={
          <Link to="/account">
            <Button type="button" variant="outline" size="sm">
              <ShieldCheck className="h-4 w-4" />
              Account &amp; Security
            </Button>
          </Link>
        }
      />

      <ErrorBanner error={facultyQuery.error ?? departmentQuery.error} />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Faculty Identity</CardTitle>
            <CardDescription>Retrieved from GET /api/Faculty/me</CardDescription>
          </CardHeader>
          <CardContent>
            {facultyQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-64" />
                <Skeleton className="h-4 w-40" />
              </div>
            ) : faculty ? (
              <dl className="grid gap-5 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <IdCard className="h-3.5 w-3.5" />
                    Faculty Code
                  </dt>
                  <dd className="mt-1.5">
                    <Badge variant="emerald" className="text-sm">
                      {faculty.facultyCode}
                    </Badge>
                  </dd>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Mail className="h-3.5 w-3.5" />
                    Institutional Email
                  </dt>
                  <dd className="mt-1.5 text-sm font-semibold text-slate-900">{faculty.email}</dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">Faculty Record ID</dt>
                  <dd className="mt-1 font-mono text-sm text-slate-900">#{faculty.id}</dd>
                </div>

                <div>
                  <dt className="text-xs font-medium text-slate-500">Linked User Account ID</dt>
                  <dd className="mt-1 font-mono text-sm text-slate-900">#{faculty.userId}</dd>
                </div>
              </dl>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-indigo-600" />
              Assigned Department
            </CardTitle>
            <CardDescription>Retrieved from GET /api/departments/&#123;id&#125;</CardDescription>
          </CardHeader>
          <CardContent>
            {facultyQuery.isLoading || departmentQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-6 w-20" />
                <Skeleton className="h-5 w-44" />
              </div>
            ) : department ? (
              <div className="space-y-3">
                <Badge variant="indigo" className="text-sm">
                  {department.code}
                </Badge>
                <p className="text-base font-semibold text-slate-900">{department.name}</p>
                <p className="font-mono text-xs text-slate-500">Department ID #{department.id}</p>
              </div>
            ) : (
              <p className="text-xs text-slate-500">Department details unavailable.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
