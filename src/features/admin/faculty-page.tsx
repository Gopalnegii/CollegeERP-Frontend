import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { facultyAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { useDepartmentLookup } from '@/hooks/use-lookups';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import type { Faculty } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const baseFacultyFields = {
  facultyCode: z
    .string()
    .trim()
    .min(1, 'Faculty code is required.')
    .max(20, 'Maximum 20 characters.'),
  departmentId: z.coerce.number().int().min(1, 'Please select a department.'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Invalid email address.')
    .max(50, 'Maximum 50 characters.'),
};

const createFacultySchema = z.object({
  ...baseFacultyFields,
  password: z.string().min(8, 'Minimum 8 characters required.'),
});

const updateFacultySchema = z.object({
  ...baseFacultyFields,
  password: z.string().optional(),
});

type FacultyFormValues = {
  facultyCode: string;
  departmentId: number;
  email: string;
  password?: string;
};

export default function FacultyPage() {
  const queryClient = useQueryClient();
  const { departments, departmentMap } = useDepartmentLookup();

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [editing, setEditing] = useState<Faculty | null>(null);
  const [deleting, setDeleting] = useState<Faculty | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  const facultyQuery = useQuery({
    queryKey: queryKeys.faculty.all,
    queryFn: facultyAdapter.getAll,
  });

  const form = useForm<FacultyFormValues>({
    resolver: zodResolver(editing ? updateFacultySchema : createFacultySchema),
    defaultValues: { facultyCode: '', departmentId: 0, email: '', password: '' },
  });

  useUnsavedChangesWarning(modalOpen && form.formState.isDirty);

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({
      facultyCode: '',
      departmentId: departments[0]?.id ?? 0,
      email: '',
      password: '',
    });
    setModalOpen(true);
  };

  const openEdit = (fac: Faculty) => {
    setEditing(fac);
    setBannerError(null);
    form.reset({
      facultyCode: fac.facultyCode,
      departmentId: fac.departmentId,
      email: fac.email,
      password: '',
    });
    setModalOpen(true);
  };

  const handleModalOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && form.formState.isDirty && !saveMutation.isPending) {
      setConfirmDiscardOpen(true);
      return;
    }
    setModalOpen(nextOpen);
  };

  const saveMutation = useMutation({
    mutationFn: (values: FacultyFormValues) =>
      editing
        ? facultyAdapter.update(editing.id, {
            facultyCode: values.facultyCode,
            departmentId: values.departmentId,
            email: values.email,
          })
        : facultyAdapter.create({
            facultyCode: values.facultyCode,
            departmentId: values.departmentId,
            email: values.email,
            password: values.password ?? '',
          }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.faculty.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(
        editing
          ? `Faculty ${saved.facultyCode} updated.`
          : `Faculty ${saved.facultyCode} (${saved.email}) created.`,
      );
      form.reset();
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(err, form.setError, [
        'facultyCode',
        'departmentId',
        'email',
        'password',
      ]);
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => facultyAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.faculty.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(`Faculty ${deleting?.facultyCode ?? ''} deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const resolveDept = (deptId: number) => {
    const d = departmentMap.get(deptId);
    return d ? `${d.code} — ${d.name}` : `Dept #${deptId}`;
  };

  const columns: DataTableColumn<Faculty>[] = [
    {
      id: 'facultyCode',
      header: 'Faculty Code',
      sortValue: (row) => row.facultyCode,
      csvValue: (row) => row.facultyCode,
      cell: (row) => <Badge variant="emerald">{row.facultyCode}</Badge>,
    },
    {
      id: 'email',
      header: 'Email',
      sortValue: (row) => row.email,
      csvValue: (row) => row.email,
      cell: (row) => <span className="font-medium text-slate-900">{row.email}</span>,
    },
    {
      id: 'department',
      header: 'Department',
      sortValue: (row) => resolveDept(row.departmentId),
      csvValue: (row) => resolveDept(row.departmentId),
      cell: (row) => {
        const d = departmentMap.get(row.departmentId);
        return d ? (
          <span className="inline-flex items-center gap-1.5">
            <Badge variant="indigo">{d.code}</Badge>
            <span>{d.name}</span>
          </span>
        ) : (
          <span className="text-slate-500">Dept #{row.departmentId}</span>
        );
      },
    },
    {
      id: 'userId',
      header: 'User ID',
      sortValue: (row) => row.userId,
      csvValue: (row) => row.userId,
      cell: (row) => <span className="font-mono text-xs text-slate-500">#{row.userId}</span>,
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
        title="Faculty"
        description="Manage faculty records, department assignments, and portal accounts."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Add Faculty
          </Button>
        }
      />

      <ErrorBanner error={bannerError ?? facultyQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={facultyQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={facultyQuery.isLoading}
        searchPlaceholder="Search by faculty code, email, or department..."
        searchFilter={(row, q) =>
          row.facultyCode.toLowerCase().includes(q) ||
          row.email.toLowerCase().includes(q) ||
          resolveDept(row.departmentId).toLowerCase().includes(q)
        }
        exportFilename="college-erp-faculty.csv"
        emptyTitle="No faculty members yet"
        emptyDescription="Add faculty members and assign them to their academic department."
        emptyAction={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Add Faculty
          </Button>
        }
      />

      <Modal
        open={modalOpen}
        onOpenChange={handleModalOpenChange}
        title={editing ? `Edit Faculty — ${editing.facultyCode}` : 'Onboard Faculty Member'}
        description={
          editing
            ? 'Updates faculty code, department assignment, and email.'
            : 'Creates both the faculty profile and linked Faculty login account.'
        }
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Faculty Code"
            htmlFor="fac-code"
            required
            error={form.formState.errors.facultyCode?.message}
          >
            <Input
              id="fac-code"
              placeholder="FAC-CSE-001"
              error={form.formState.errors.facultyCode?.message}
              {...form.register('facultyCode')}
            />
          </FormField>

          <FormField
            label="Department"
            htmlFor="fac-dept"
            required
            error={form.formState.errors.departmentId?.message}
          >
            <Select
              id="fac-dept"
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
            label="Email Address"
            htmlFor="fac-email"
            required
            error={form.formState.errors.email?.message}
          >
            <Input
              id="fac-email"
              type="email"
              placeholder="dr.patel@college.edu"
              error={form.formState.errors.email?.message}
              {...form.register('email')}
            />
          </FormField>

          {!editing && (
            <FormField
              label="Initial Password"
              htmlFor="fac-password"
              required
              error={form.formState.errors.password?.message}
              hint="Minimum 8 characters."
            >
              <Input
                id="fac-password"
                type="password"
                placeholder="••••••••"
                error={form.formState.errors.password?.message}
                {...form.register('password')}
              />
            </FormField>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => handleModalOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Faculty'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard Unsaved Changes?"
        description="You have unsaved edits in the faculty form. Closing now will discard them."
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        variant="danger"
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          form.reset();
          setModalOpen(false);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Faculty Member"
        description="This will soft-delete the faculty member and deactivate their faculty assignment."
        entityIdentifier={
          deleting ? `${deleting.facultyCode} — ${deleting.email} (ID #${deleting.id})` : undefined
        }
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
