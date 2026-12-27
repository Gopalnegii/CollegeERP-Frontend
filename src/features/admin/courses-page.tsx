import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { coursesAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { useDepartmentLookup } from '@/hooks/use-lookups';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import type { Course } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const courseSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Course name is required.')
    .max(100, 'Course name must be 100 characters or fewer.'),
  departmentId: z.coerce.number().int().min(1, 'Please select a department.'),
  totalSemesters: z.coerce
    .number()
    .int()
    .min(1, 'Total semesters must be at least 1.')
    .max(16, 'Total semesters must be 16 or fewer.'),
});

type CourseFormValues = z.infer<typeof courseSchema>;

export default function CoursesPage() {
  const queryClient = useQueryClient();
  const { departments, departmentMap } = useDepartmentLookup();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  const coursesQuery = useQuery({
    queryKey: queryKeys.courses.all,
    queryFn: coursesAdapter.getAll,
  });

  const form = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: { name: '', departmentId: 0, totalSemesters: 8 },
  });

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({
      name: '',
      departmentId: departments[0]?.id ?? 0,
      totalSemesters: 8,
    });
    setModalOpen(true);
  };

  const openEdit = (course: Course) => {
    setEditing(course);
    setBannerError(null);
    form.reset({
      name: course.name,
      departmentId: course.departmentId,
      totalSemesters: course.totalSemesters,
    });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: CourseFormValues) =>
      editing ? coursesAdapter.update(editing.id, values) : coursesAdapter.create(values),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.courses.all });
      toast.success(editing ? `Course "${saved.name}" updated.` : `Course "${saved.name}" created.`);
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(
        err,
        form.setError,
        ['name', 'departmentId', 'totalSemesters'],
        { CourseName: 'name', DepartmentId: 'departmentId', TotalSemesters: 'totalSemesters' },
      );
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => coursesAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.courses.all });
      toast.success(`Course "${deleting?.name ?? ''}" deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const resolveDeptLabel = (deptId: number) => {
    const dept = departmentMap.get(deptId);
    return dept ? `${dept.code} — ${dept.name}` : `Dept #${deptId}`;
  };

  const columns: DataTableColumn<Course>[] = [
    {
      id: 'id',
      header: 'ID',
      sortValue: (row) => row.id,
      csvValue: (row) => row.id,
      cell: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      id: 'name',
      header: 'Course Name',
      sortValue: (row) => row.name,
      csvValue: (row) => row.name,
      cell: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
    },
    {
      id: 'department',
      header: 'Department',
      sortValue: (row) => resolveDeptLabel(row.departmentId),
      csvValue: (row) => resolveDeptLabel(row.departmentId),
      cell: (row) => {
        const dept = departmentMap.get(row.departmentId);
        return dept ? (
          <span className="inline-flex items-center gap-1.5">
            <Badge variant="indigo">{dept.code}</Badge>
            <span className="text-slate-700">{dept.name}</span>
          </span>
        ) : (
          <span className="text-slate-500">Dept #{row.departmentId}</span>
        );
      },
    },
    {
      id: 'totalSemesters',
      header: 'Total Semesters',
      sortValue: (row) => row.totalSemesters,
      csvValue: (row) => row.totalSemesters,
      cell: (row) => (
        <Link
          to={`/admin/semesters?courseId=${row.id}`}
          className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-50"
        >
          <Layers className="h-3.5 w-3.5" />
          {row.totalSemesters} semesters — View
        </Link>
      ),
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
        title="Courses"
        description="Configure degree programs, link them to departments, and define semester counts."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Course
          </Button>
        }
      />

      <ErrorBanner error={bannerError ?? coursesQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={coursesQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={coursesQuery.isLoading}
        searchPlaceholder="Search courses or departments..."
        searchFilter={(row, q) =>
          row.name.toLowerCase().includes(q) || resolveDeptLabel(row.departmentId).toLowerCase().includes(q)
        }
        exportFilename="college-erp-courses.csv"
        emptyTitle="No courses configured"
        emptyDescription="Add a course and assign it to an academic department."
        emptyAction={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Create Course
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit Course — ${editing.name}` : 'Create Course'}
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Course Name"
            htmlFor="course-name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="course-name"
              placeholder="B.Tech Computer Science"
              error={form.formState.errors.name?.message}
              {...form.register('name')}
            />
          </FormField>

          <FormField
            label="Department"
            htmlFor="course-dept"
            required
            error={form.formState.errors.departmentId?.message}
          >
            <Select
              id="course-dept"
              error={form.formState.errors.departmentId?.message}
              {...form.register('departmentId')}
            >
              <option value={0}>Select a department...</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>
                  {dept.code} — {dept.name}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField
            label="Total Semesters"
            htmlFor="course-semesters"
            required
            error={form.formState.errors.totalSemesters?.message}
          >
            <Input
              id="course-semesters"
              type="number"
              min={1}
              max={16}
              error={form.formState.errors.totalSemesters?.message}
              {...form.register('totalSemesters')}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Course'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Course"
        description="Courses with active semesters or enrolled students cannot be deleted (409 Conflict)."
        entityIdentifier={
          deleting
            ? `${deleting.name} (${resolveDeptLabel(deleting.departmentId)}, ID #${deleting.id})`
            : undefined
        }
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
