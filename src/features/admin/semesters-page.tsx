import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { semestersAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { useCourseLookup } from '@/hooks/use-lookups';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import type { Semester } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

export default function SemestersPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const { courses, courseMap } = useCourseLookup();

  const selectedCourseId = Number(searchParams.get('courseId') || 0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Semester | null>(null);
  const [deleting, setDeleting] = useState<Semester | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  // Uses GET /api/Semester/course/{courseId} when filtered, else GET /api/Semester
  const semestersQuery = useQuery({
    queryKey:
      selectedCourseId > 0
        ? queryKeys.semesters.byCourse(selectedCourseId)
        : queryKeys.semesters.all,
    queryFn: () =>
      selectedCourseId > 0
        ? semestersAdapter.getByCourseId(selectedCourseId)
        : semestersAdapter.getAll(),
  });

  const semesterSchema = useMemo(
    () =>
      z
        .object({
          courseId: z.coerce.number().int().min(1, 'Please select a course.'),
          semesterNo: z.coerce.number().int().min(1, 'Semester number must be at least 1.'),
        })
        .superRefine((data, ctx) => {
          const course = courseMap.get(data.courseId);
          if (course && data.semesterNo > course.totalSemesters) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: ['semesterNo'],
              message: `Semester number must be between 1 and ${course.totalSemesters} for ${course.name}.`,
            });
          }
        }),
    [courseMap],
  );

  type SemesterFormValues = z.infer<typeof semesterSchema>;

  const form = useForm<SemesterFormValues>({
    resolver: zodResolver(semesterSchema),
    defaultValues: { courseId: selectedCourseId || 0, semesterNo: 1 },
  });

  const watchedCourseId = Number(form.watch('courseId'));
  const watchedCourse = courseMap.get(watchedCourseId);

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({
      courseId: selectedCourseId || courses[0]?.id || 0,
      semesterNo: 1,
    });
    setModalOpen(true);
  };

  const openEdit = (sem: Semester) => {
    setEditing(sem);
    setBannerError(null);
    form.reset({ courseId: sem.courseId, semesterNo: sem.semesterNo });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: SemesterFormValues) =>
      editing ? semestersAdapter.update(editing.id, values) : semestersAdapter.create(values),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.semesters.all });
      toast.success(
        editing
          ? `Semester ${saved.semesterNo} updated.`
          : `Semester ${saved.semesterNo} created.`,
      );
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(err, form.setError, ['courseId', 'semesterNo'], {
        CourseId: 'courseId',
        SemesterNo: 'semesterNo',
      });
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => semestersAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.semesters.all });
      toast.success(`Semester ${deleting?.semesterNo ?? ''} deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const handleFilterChange = (nextCourseId: number) => {
    if (nextCourseId > 0) {
      setSearchParams({ courseId: String(nextCourseId) });
    } else {
      setSearchParams({});
    }
  };

  const columns: DataTableColumn<Semester>[] = [
    {
      id: 'id',
      header: 'ID',
      sortValue: (row) => row.id,
      csvValue: (row) => row.id,
      cell: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      id: 'course',
      header: 'Course',
      sortValue: (row) => courseMap.get(row.courseId)?.name ?? `Course #${row.courseId}`,
      csvValue: (row) => courseMap.get(row.courseId)?.name ?? `Course #${row.courseId}`,
      cell: (row) => {
        const course = courseMap.get(row.courseId);
        return (
          <div>
            <p className="font-medium text-slate-900">{course?.name ?? `Course #${row.courseId}`}</p>
            {course && (
              <p className="text-xs text-slate-500">Max {course.totalSemesters} semesters</p>
            )}
          </div>
        );
      },
    },
    {
      id: 'semesterNo',
      header: 'Semester No.',
      sortValue: (row) => row.semesterNo,
      csvValue: (row) => row.semesterNo,
      cell: (row) => <Badge variant="indigo">Semester {row.semesterNo}</Badge>,
    },
    {
      id: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <div className="inline-flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => openEdit(row)}>
            <Pencil className="h-3.5 w-3.5" />
            Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => setDeleting(row)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Semesters"
        description="Manage course semesters. Semester numbers are strictly bounded by each course's totalSemesters."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Semester
          </Button>
        }
      />

      <ErrorBanner error={bannerError ?? semestersQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={semestersQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={semestersQuery.isLoading}
        searchPlaceholder="Search by course or semester..."
        searchFilter={(row, q) => {
          const courseName = courseMap.get(row.courseId)?.name ?? '';
          return (
            courseName.toLowerCase().includes(q) || `semester ${row.semesterNo}`.includes(q)
          );
        }}
        toolbarExtra={
          <div className="flex items-center gap-2">
            <label htmlFor="semester-course-filter" className="text-xs font-medium text-slate-600">
              Course:
            </label>
            <Select
              id="semester-course-filter"
              value={selectedCourseId}
              onChange={(e) => handleFilterChange(Number(e.target.value))}
              className="w-56"
            >
              <option value={0}>All Courses</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} ({course.totalSemesters} sems)
                </option>
              ))}
            </Select>
          </div>
        }
        exportFilename="college-erp-semesters.csv"
        emptyTitle="No semesters found"
        emptyDescription={
          selectedCourseId > 0
            ? 'No semesters exist for the selected course yet.'
            : 'Create semesters for your courses.'
        }
        emptyAction={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Create Semester
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit Semester #${editing.id}` : 'Create Semester'}
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Course"
            htmlFor="sem-course"
            required
            error={form.formState.errors.courseId?.message}
          >
            <Select
              id="sem-course"
              error={form.formState.errors.courseId?.message}
              {...form.register('courseId')}
            >
              <option value={0}>Select a course...</option>
              {courses.map((course) => (
                <option key={course.id} value={course.id}>
                  {course.name} (1–{course.totalSemesters})
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Semester Number"
            htmlFor="sem-number"
            required
            error={form.formState.errors.semesterNo?.message}
            hint={
              watchedCourse
                ? `Must be between 1 and ${watchedCourse.totalSemesters} for ${watchedCourse.name}.`
                : 'Select a course to see allowed semester range.'
            }
          >
            <Input
              id="sem-number"
              type="number"
              min={1}
              max={watchedCourse?.totalSemesters ?? 16}
              error={form.formState.errors.semesterNo?.message}
              {...form.register('semesterNo')}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Semester'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Semester"
        description="Are you sure you want to delete this semester?"
        entityIdentifier={
          deleting
            ? `${courseMap.get(deleting.courseId)?.name ?? `Course #${deleting.courseId}`} — Semester ${deleting.semesterNo} (ID #${deleting.id})`
            : undefined
        }
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
