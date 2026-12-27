import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Calendar, GraduationCap, Layers, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import { coursesAdapter, semestersAdapter, studentsAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

export default function StudentProfilePage() {
  const studentQuery = useQuery({
    queryKey: queryKeys.students.me,
    queryFn: studentsAdapter.getMe,
  });

  const courseId = studentQuery.data?.courseId;

  const courseQuery = useQuery({
    queryKey: queryKeys.courses.detail(courseId ?? 0),
    queryFn: () => coursesAdapter.getById(courseId!),
    enabled: Boolean(courseId),
  });

  const semestersQuery = useQuery({
    queryKey: queryKeys.semesters.byCourse(courseId ?? 0),
    queryFn: () => semestersAdapter.getByCourseId(courseId!),
    enabled: Boolean(courseId),
  });

  const student = studentQuery.data;
  const course = courseQuery.data;
  const semesters = [...(semestersQuery.data ?? [])].sort((a, b) => a.semesterNo - b.semesterNo);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Profile"
        description="Your enrollment details, academic program, semesters, and personal information."
        actions={
          <Link to="/account">
            <Button type="button" variant="outline" size="sm">
              <ShieldCheck className="h-4 w-4" />
              Account &amp; Security
            </Button>
          </Link>
        }
      />

      <ErrorBanner error={studentQuery.error ?? courseQuery.error ?? semestersQuery.error} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Personal & Enrollment Details */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <GraduationCap className="h-4 w-4 text-indigo-600" />
                  Personal &amp; Enrollment Record
                </CardTitle>
                <CardDescription>Retrieved from GET /api/Student/me</CardDescription>
              </div>
              {student && <Badge variant="indigo">{student.enrollmentNo}</Badge>}
            </div>
          </CardHeader>
          <CardContent>
            {studentQuery.isLoading ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <Skeleton key={idx} className="h-14 w-full" />
                ))}
              </div>
            ) : student ? (
              <dl className="grid gap-5 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Full Name</dt>
                  <dd className="mt-1 text-sm font-semibold text-slate-900">{student.name}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Father&apos;s Name</dt>
                  <dd className="mt-1 text-sm text-slate-900">{student.fatherName}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </dt>
                  <dd className="mt-1 text-sm text-slate-900">{student.email}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Phone className="h-3.5 w-3.5" />
                    Phone Number
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-slate-900">{student.phoneNumber}</dd>
                </div>
                <div>
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    Date of Birth
                  </dt>
                  <dd className="mt-1 font-mono text-sm text-slate-900">{student.dateOfBirth}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Last Qualification</dt>
                  <dd className="mt-1 text-sm text-slate-900">
                    {student.lastQualification || '—'}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    Address
                  </dt>
                  <dd className="mt-1 text-sm text-slate-900">{student.address || '—'}</dd>
                </div>
              </dl>
            ) : null}
          </CardContent>
        </Card>

        {/* Academic Program & Semesters */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-indigo-600" />
                Enrolled Course
              </CardTitle>
              <CardDescription>Retrieved from GET /api/Course/&#123;id&#125;</CardDescription>
            </CardHeader>
            <CardContent>
              {studentQuery.isLoading || courseQuery.isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-4 w-28" />
                </div>
              ) : course ? (
                <div className="space-y-2">
                  <p className="text-base font-semibold text-slate-900">{course.name}</p>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <Badge variant="emerald">{course.totalSemesters} Total Semesters</Badge>
                    <span className="font-mono text-slate-400">Course #{course.id}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500">Course details unavailable.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-600" />
                Course Semesters
              </CardTitle>
              <CardDescription>Retrieved from GET /api/Semester/course/&#123;courseId&#125;</CardDescription>
            </CardHeader>
            <CardContent>
              {studentQuery.isLoading || semestersQuery.isLoading ? (
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: 4 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-8 w-24" />
                  ))}
                </div>
              ) : semesters.length === 0 ? (
                <p className="text-xs text-slate-500">
                  No semesters have been configured for this course yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {semesters.map((sem) => (
                    <Badge key={sem.id} variant="indigo" className="px-3 py-1">
                      Semester {sem.semesterNo}
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
