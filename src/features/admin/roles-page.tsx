import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { rolesAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import { isSystemRole, type Role } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';

const roleSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Role name is required.')
    .max(30, 'Role name must be 30 characters or fewer.'),
});

type RoleFormValues = z.infer<typeof roleSchema>;

export default function RolesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState<Role | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  const rolesQuery = useQuery({
    queryKey: queryKeys.roles.all,
    queryFn: rolesAdapter.getAll,
  });

  const form = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: { name: '' },
  });

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({ name: '' });
    setModalOpen(true);
  };

  const openEdit = (role: Role) => {
    setEditing(role);
    setBannerError(null);
    form.reset({ name: role.name });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: RoleFormValues) =>
      editing ? rolesAdapter.update(editing.id, values) : rolesAdapter.create(values),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      toast.success(editing ? `Role "${saved.name}" updated.` : `Role "${saved.name}" created.`);
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(err, form.setError, ['name'], { RoleName: 'name' });
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => rolesAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.roles.all });
      toast.success(`Role "${deleting?.name ?? ''}" deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const columns: DataTableColumn<Role>[] = [
    {
      id: 'id',
      header: 'ID',
      sortValue: (row) => row.id,
      csvValue: (row) => row.id,
      cell: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      id: 'name',
      header: 'Role Name',
      sortValue: (row) => row.name,
      csvValue: (row) => row.name,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{row.name}</span>
          {isSystemRole(row.name) && (
            <Badge variant="slate" className="gap-1">
              <Lock className="h-2.5 w-2.5" />
              System Role
            </Badge>
          )}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const protectedSystemRole = isSystemRole(row.name);
        return (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={protectedSystemRole}
              title={protectedSystemRole ? 'Core system roles cannot be renamed' : 'Edit role'}
              onClick={() => openEdit(row)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={protectedSystemRole}
              title={protectedSystemRole ? 'Core system roles cannot be deleted' : 'Delete role'}
              className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
              onClick={() => setDeleting(row)}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles"
        description="Manage RBAC roles. Built-in system roles (Admin, Faculty, Student) are protected from rename or deletion."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Role
          </Button>
        }
      />

      <ErrorBanner error={bannerError ?? rolesQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={rolesQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={rolesQuery.isLoading}
        searchPlaceholder="Search roles..."
        searchFilter={(row, q) => row.name.toLowerCase().includes(q)}
        exportFilename="college-erp-roles.csv"
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit Role — ${editing.name}` : 'Create Custom Role'}
        description="Custom roles (e.g. Accountant, Registrar, Librarian) can be assigned via Users."
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Role Name"
            htmlFor="role-name"
            required
            error={form.formState.errors.name?.message}
          >
            <Input
              id="role-name"
              placeholder="Accountant"
              error={form.formState.errors.name?.message}
              {...form.register('name')}
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create Role'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Role"
        description="Roles currently assigned to active users cannot be deleted (409 Conflict)."
        entityIdentifier={deleting ? `${deleting.name} (ID #${deleting.id})` : undefined}
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
