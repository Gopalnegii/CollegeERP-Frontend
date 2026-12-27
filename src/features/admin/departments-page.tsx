import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { departmentsAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import type { Department } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';

const departmentSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Department code is required.')
    .max(20, 'Code must be 20 characters or fewer.'),
  name: z
    .string()
    .trim()
    .min(1, 'Department name is required.')
    .max(100, 'Name must be 100 characters or fewer.'),
});

type DepartmentFormValues = z.infer<typeof departmentSchema>;

export default function DepartmentsPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState<Department | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  const departmentsQuery = useQuery({
    queryKey: queryKeys.departments.all,
    queryFn: departmentsAdapter.getAll,
  });

  const form = useForm<DepartmentFormValues>({
    resolver: zodResolver(departmentSchema),
    defaultValues: { code: '', name: '' },
  });

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({ code: '', name: '' });
    setModalOpen(true);
  };

  const openEdit = (dept: Department) => {
    setEditing(dept);
    setBannerError(null);
    form.reset({ code: dept.code, name: dept.name });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: DepartmentFormValues) =>
      editing ? departmentsAdapter.update(editing.id, values) : departmentsAdapter.create(values),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.departments.all });
      toast.success(
        editing
          ? `Department ${saved.code} updated.`
          : `Department ${saved.code} (${saved.name}) created.`,
      );
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      // Backend POST returns `Name`/`Code`, while PUT returns `DepartmentName`/`DepartmentCode`
      const mapped = applyApiFieldErrors(err, form.setError, ['code', 'name'], {
        DepartmentCode: 'code',
        DepartmentName: 'name',
        Code: 'code',
        Name: 'name',
      });
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => departmentsAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.departments.all });
      toast.success(`Department ${deleting?.code ?? ''} deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const columns: DataTableColumn<Department>[] = [
    {
      id: 'id',
      header: 'ID',
      sortValue: (row) => row.id,
      csvValue: (row) => row.id,
      cell: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      id: 'code',
      header: 'Code',
      sortValue: (row) => row.code,
      csvValue: (row) => row.code,
      cell: (row) => <Badge variant="indigo">{row.code}</Badge>,
    },
    {
      id: 'name',
      header: 'Department Name',
      sortValue: (row) => row.name,
      csvValue: (row) => row.name,
      cell: (row) => <span className="font-medium text-slate-900">{row.name}</span>,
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
        title="Departments"
        description="Manage academic departments. Departments with active courses or faculty cannot be deleted."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Department
          </Button>
        }
      />

      <ErrorBanner error={bannerError ?? departmentsQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={departmentsQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={departmentsQuery.isLoading}
        searchPlaceholder="Search by code or department name..."
        searchFilter={(row, q) =>
          row.code.toLowerCase().includes(q) || row.name.toLowerCase().includes(q)
        }
        exportFilename="college-erp-departments.csv"
        emptyTitle="No departments yet"
        emptyDescription="Create your first academic department to organize courses and faculty."
        emptyAction={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Create Department
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit Department — ${editing.code}` : 'Create Department'}
        description={
          editing
            ? 'Updates department code and name via PUT /api/departments/{id}.'
            : 'Creates a new department via POST /api/departments.'
        }
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Department Code"
            htmlFor="dept-code"
            required
            error={form.formState.errors.code?.message}
            hint="Short uppercase identifier (e.g. CSE, ECE, MECH)."
          >
            <Input
              id="dept-code"
              placeholder="CSE"
              error={form.formState.errors.code?.message}
              {...form.register('code')}
            />
          </FormField>

          <FormField
            label="Department Name"
            htmlFor="dept-name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="dept-name"
              placeholder="Computer Science & Engineering"
              error={form.formState.errors.name?.message}
              {...form.register('name')}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Department'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Department"
        description="This will soft-delete the department. If any active courses or faculty belong to this department, the server will reject the request with 409 Conflict."
        entityIdentifier={deleting ? `${deleting.code} — ${deleting.name} (ID #${deleting.id})` : undefined}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
