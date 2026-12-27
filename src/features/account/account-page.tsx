import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { KeyRound, LogOut, Mail, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';
import { usersAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { useAuth } from '@/features/auth/auth-context';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import { PageHeader } from '@/components/shared/page-header';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FormField, Input } from '@/components/ui/input';
import { Modal } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required.')
    .email('Invalid Email Id')
    .max(50, 'Maximum 50 characters.'),
  currentPassword: z.string().min(1, 'Current password is required to confirm this change.'),
});

type EmailFormValues = z.infer<typeof emailSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(8, 'Minimum 8 characters required.'),
    newPassword: z.string().min(8, 'Minimum 8 characters required.'),
    confirmPassword: z.string().min(8, 'Please confirm your new password.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'New passwords do not match.',
  });

type PasswordFormValues = z.infer<typeof passwordSchema>;

export default function AccountPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { session, updateSessionEmail, logout } = useAuth();

  const [emailError, setEmailError] = useState<unknown>(null);
  const [passwordError, setPasswordError] = useState<unknown>(null);
  const [reauthModalOpen, setReauthModalOpen] = useState(false);

  const meQuery = useQuery({
    queryKey: queryKeys.users.me,
    queryFn: usersAdapter.getMe,
  });

  const emailForm = useForm<EmailFormValues>({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: session?.email ?? '', currentPassword: '' },
  });

  useEffect(() => {
    if (meQuery.data?.email) {
      emailForm.reset({ email: meQuery.data.email, currentPassword: '' });
    }
  }, [meQuery.data?.email, emailForm]);

  const passwordForm = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const updateEmailMutation = useMutation({
    mutationFn: (values: EmailFormValues) => usersAdapter.updateMe(values),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.users.me });
      updateSessionEmail(updated.email);
      emailForm.reset({ email: updated.email, currentPassword: '' });
      setEmailError(null);
      toast.success('Email address updated successfully.');
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(err, emailForm.setError, ['email', 'currentPassword'], {
        Email: 'email',
        CurrentPassword: 'currentPassword',
      });
      if (mapped === 0) {
        setEmailError(err);
      }
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (values: PasswordFormValues) =>
      usersAdapter.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      passwordForm.reset();
      setPasswordError(null);
      toast.success('Password changed successfully.');
      setReauthModalOpen(true);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(
        err,
        passwordForm.setError,
        ['currentPassword', 'newPassword'],
        { CurrentPassword: 'currentPassword', NewPassword: 'newPassword' },
      );
      if (mapped === 0) {
        setPasswordError(err);
      }
    },
  });

  const handleSignOutForReauth = () => {
    setReauthModalOpen(false);
    logout('password_changed');
    navigate('/login?reason=password_changed', { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account & Security"
        description="Manage your institutional login email and password."
      />

      {/* Account Summary */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
          {meQuery.isLoading ? (
            <Skeleton className="h-10 w-64" />
          ) : (
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                {(meQuery.data?.email ?? session?.email ?? 'ER').slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  {meQuery.data?.email ?? session?.email}
                </p>
                <div className="mt-1 flex items-center gap-2 text-xs text-slate-500">
                  <Badge variant="indigo">{session?.role}</Badge>
                  <span className="font-mono">User ID #{meQuery.data?.id ?? session?.userId}</span>
                </div>
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            JWT Authenticated Session
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Update Email */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-indigo-600" />
              Update Email Address
            </CardTitle>
            <CardDescription>
              Requires your current password to verify identity (<code className="font-mono">PUT /api/User/me</code>).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ErrorBanner error={emailError} onDismiss={() => setEmailError(null)} />
            <form
              onSubmit={emailForm.handleSubmit((values) => updateEmailMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField
                label="New Email Address"
                htmlFor="acct-email"
                required
                error={emailForm.formState.errors.email?.message}
              >
                <Input
                  id="acct-email"
                  type="email"
                  error={emailForm.formState.errors.email?.message}
                  {...emailForm.register('email')}
                />
              </FormField>

              <FormField
                label="Current Password"
                htmlFor="acct-email-pw"
                required
                error={emailForm.formState.errors.currentPassword?.message}
              >
                <Input
                  id="acct-email-pw"
                  type="password"
                  autoComplete="current-password"
                  error={emailForm.formState.errors.currentPassword?.message}
                  {...emailForm.register('currentPassword')}
                />
              </FormField>

              <Button type="submit" loading={updateEmailMutation.isPending}>
                Update Email
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-indigo-600" />
              Change Password
            </CardTitle>
            <CardDescription>
              Updates your account password (<code className="font-mono">PUT /api/User/ChangePassword</code>).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ErrorBanner error={passwordError} onDismiss={() => setPasswordError(null)} />
            <form
              onSubmit={passwordForm.handleSubmit((values) => changePasswordMutation.mutate(values))}
              className="space-y-4"
              noValidate
            >
              <FormField
                label="Current Password"
                htmlFor="pw-current"
                required
                error={passwordForm.formState.errors.currentPassword?.message}
              >
                <Input
                  id="pw-current"
                  type="password"
                  autoComplete="current-password"
                  error={passwordForm.formState.errors.currentPassword?.message}
                  {...passwordForm.register('currentPassword')}
                />
              </FormField>

              <FormField
                label="New Password"
                htmlFor="pw-new"
                required
                hint="Minimum 8 characters."
                error={passwordForm.formState.errors.newPassword?.message}
              >
                <Input
                  id="pw-new"
                  type="password"
                  autoComplete="new-password"
                  error={passwordForm.formState.errors.newPassword?.message}
                  {...passwordForm.register('newPassword')}
                />
              </FormField>

              <FormField
                label="Confirm New Password"
                htmlFor="pw-confirm"
                required
                error={passwordForm.formState.errors.confirmPassword?.message}
              >
                <Input
                  id="pw-confirm"
                  type="password"
                  autoComplete="new-password"
                  error={passwordForm.formState.errors.confirmPassword?.message}
                  {...passwordForm.register('confirmPassword')}
                />
              </FormField>

              <Button type="submit" loading={changePasswordMutation.isPending}>
                Change Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Post-password-change Re-auth Prompt */}
      <Modal
        open={reauthModalOpen}
        onOpenChange={setReauthModalOpen}
        title="Password Changed — Re-authentication Recommended"
        description="For your security, sign out and sign back in with your new password."
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Your password has been updated on the server. Signing in again will issue a fresh
            session token.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReauthModalOpen(false)}>
              Stay Signed In
            </Button>
            <Button type="button" onClick={handleSignOutForReauth}>
              <LogOut className="h-4 w-4" />
              Sign Out &amp; Re-authenticate
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
