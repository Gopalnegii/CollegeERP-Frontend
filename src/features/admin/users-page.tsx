import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { usersAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { useRoleLookup } from '@/hooks/use-lookups';
import { useAuth } from '@/features/auth/auth-context';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import type { User } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const createUserSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Invalid email address.'),
  password: z.string().min(8, 'Minimum 8 characters required.'),
  roleId: z.coerce.number().int().min(1, 'Please select a role.'),
});

const updateUserSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Invalid email address.'),
  password: z.string().optional(),
  roleId: z.coerce.number().int().min(1, 'Please select a role.'),
});

type UserFormValues = {
  email: string;
  password?: string;
  roleId: number;
};

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { session } = useAuth();
  const { roles, roleMap } = useRoleLookup();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  const usersQuery = useQuery({
    queryKey: queryKeys.users.all,
    queryFn: usersAdapter.getAll,
  });

  const isSuperAdmin = session?.role.trim().toLowerCase() === 'superadmin';

  // POST /api/User is for non-Student/Faculty roles (Student & Faculty are created via their aggregates).
  // Only SuperAdmin can create Admin or SuperAdmin accounts.
  const creatableRoles = useMemo(
    () =>
      roles.filter((r) => {
        const lower = r.name.trim().toLowerCase();
        if (['student', 'faculty'].includes(lower)) return false;
        if (!isSuperAdmin && ['admin', 'superadmin'].includes(lower)) return false;
        return true;
      }),
    [roles, isSuperAdmin],
  );

  const form = useForm<UserFormValues>({
    resolver: zodResolver(editing ? updateUserSchema : createUserSchema),
    defaultValues: { email: '', password: '', roleId: 0 },
  });

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({
      email: '',
      password: '',
      roleId: creatableRoles[0]?.id ?? 0,
    });
    setModalOpen(true);
  };

  const openEdit = (user: User) => {
    setEditing(user);
    setBannerError(null);
    form.reset({
      email: user.email,
      password: '',
      roleId: user.roleId,
    });
    setModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (values: UserFormValues) =>
      editing
        ? usersAdapter.update(editing.id, { email: values.email, roleId: values.roleId })
        : usersAdapter.create({
            email: values.email,
            password: values.password ?? '',
            roleId: values.roleId,
          }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(
        editing ? `User ${saved.email} updated.` : `User account ${saved.email} created.`,
      );
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(err, form.setError, ['email', 'password', 'roleId'], {
        Email: 'email',
        Password: 'password',
        RoleId: 'roleId',
      });
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => usersAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(`User ${deleting?.email ?? ''} deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const columns: DataTableColumn<User>[] = [
    {
      id: 'id',
      header: 'User ID',
      sortValue: (row) => row.id,
      csvValue: (row) => row.id,
      cell: (row) => <span className="font-mono text-xs text-slate-500">#{row.id}</span>,
    },
    {
      id: 'email',
      header: 'Email',
      sortValue: (row) => row.email,
      csvValue: (row) => row.email,
      cell: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-900">{row.email}</span>
          {session?.userId === row.id && <Badge variant="emerald">You</Badge>}
        </div>
      ),
    },
    {
      id: 'role',
      header: 'Role',
      sortValue: (row) => roleMap.get(row.roleId)?.name ?? `Role #${row.roleId}`,
      csvValue: (row) => roleMap.get(row.roleId)?.name ?? `Role #${row.roleId}`,
      cell: (row) => {
        const roleName = roleMap.get(row.roleId)?.name ?? `Role #${row.roleId}`;
        const variant =
          roleName === 'SuperAdmin'
            ? 'rose'
            : roleName === 'Admin'
              ? 'slate'
              : roleName === 'Faculty'
                ? 'emerald'
                : roleName === 'Student'
                  ? 'indigo'
                  : 'amber';
        return <Badge variant={variant}>{roleName}</Badge>;
      },
    },
    {
      id: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => {
        const isSelf = session?.userId === row.id;
        const targetRoleName = roleMap.get(row.roleId)?.name?.trim().toLowerCase() ?? '';
        const isProtectedElevated =
          !isSuperAdmin && ['admin', 'superadmin'].includes(targetRoleName);
        return (
          <div className="inline-flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isProtectedElevated}
              title={
                isProtectedElevated
                  ? 'Only SuperAdmin can edit Admin or SuperAdmin accounts'
                  : 'Edit user'
              }
              onClick={() => openEdit(row)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSelf || isProtectedElevated}
              title={
                isSelf
                  ? 'You cannot delete your own active account'
                  : isProtectedElevated
                    ? 'Only SuperAdmin can delete Admin or SuperAdmin accounts'
                    : 'Delete user'
              }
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
        title="Users"
        description="Manage institutional user accounts. Admins cannot delete themselves or the last active Admin."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            New Staff / Admin User
          </Button>
        }
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-indigo-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
        <p>
          <strong>Note:</strong> Direct user creation (<code className="font-mono">POST /api/User</code>) is
          intended for <strong>Admin</strong> (SuperAdmin only) and custom staff roles (e.g. Accountant). To create{' '}
          <strong>Student</strong> or <strong>Faculty</strong> accounts, use their dedicated aggregate
          workflows so profiles are provisioned atomically.
        </p>
      </div>

      <ErrorBanner error={bannerError ?? usersQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={usersQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={usersQuery.isLoading}
        searchPlaceholder="Search users by email or role..."
        searchFilter={(row, q) =>
          row.email.toLowerCase().includes(q) ||
          (roleMap.get(row.roleId)?.name.toLowerCase().includes(q) ?? false)
        }
        exportFilename="college-erp-users.csv"
      />

      <Modal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={editing ? `Edit User — ${editing.email}` : 'Create Staff / Admin User'}
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-4"
          noValidate
        >
          <FormField
            label="Email Address"
            htmlFor="user-email"
            required
            error={form.formState.errors.email?.message}
          >
            <Input
              id="user-email"
              type="email"
              placeholder="accountant@college.edu"
              error={form.formState.errors.email?.message}
              {...form.register('email')}
            />
          </FormField>

          {!editing && (
            <FormField
              label="Password"
              htmlFor="user-password"
              required
              error={form.formState.errors.password?.message}
              hint="Minimum 8 characters."
            >
              <Input
                id="user-password"
                type="password"
                placeholder="••••••••"
                error={form.formState.errors.password?.message}
                {...form.register('password')}
              />
            </FormField>
          )}

          <FormField
            label="Role"
            htmlFor="user-role"
            required
            error={form.formState.errors.roleId?.message}
          >
            <Select
              id="user-role"
              error={form.formState.errors.roleId?.message}
              {...form.register('roleId')}
            >
              <option value={0}>Select a role...</option>
              {(editing ? roles : creatableRoles).map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </Select>
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete User Account"
        description="Deleting a user deactivates their login. Self-deletion, deleting the last active Admin, or deleting users linked to active profiles will be rejected with 409 Conflict."
        entityIdentifier={
          deleting
            ? `${deleting.email} — ${roleMap.get(deleting.roleId)?.name ?? `Role #${deleting.roleId}`} (ID #${deleting.id})`
            : undefined
        }
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
