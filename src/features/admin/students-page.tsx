import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Eye, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { studentsAdapter } from '@/api/adapters';
import { queryKeys } from '@/api/query-keys';
import { useCourseLookup } from '@/hooks/use-lookups';
import { useUnsavedChangesWarning } from '@/hooks/use-unsaved-changes';
import { applyApiFieldErrors } from '@/lib/error-mapper';
import type { Student } from '@/types/domain';
import { PageHeader } from '@/components/shared/page-header';
import { DataTable, type DataTableColumn } from '@/components/shared/data-table';
import { ErrorBanner } from '@/components/shared/conflict-banner';
import { ConfirmDialog } from '@/components/shared/confirm-dialog';
import { Drawer, Modal } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { FormField, Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

const baseStudentFields = {
  name: z.string().trim().min(1, 'Student name is required.').max(50, 'Maximum 50 characters.'),
  courseId: z.coerce.number().int().min(1, 'Please select a course.'),
  email: z.string().trim().min(1, 'Email is required.').email('Invalid email address.'),
  fatherName: z
    .string()
    .trim()
    .min(1, "Father's name is required.")
    .max(100, 'Maximum 100 characters.'),
  dateOfBirth: z
    .string()
    .min(1, 'Date of birth is required.')
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD format.'),
  phoneNumber: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number.')
    .max(20, 'Phone number is too long.'),
  address: z.string().trim().max(200, 'Maximum 200 characters.').optional().or(z.literal('')),
  lastQualification: z
    .string()
    .trim()
    .max(100, 'Maximum 100 characters.')
    .optional()
    .or(z.literal('')),
};

const createStudentSchema = z.object({
  ...baseStudentFields,
  enrollmentNo: z
    .string()
    .trim()
    .min(1, 'Enrollment number is required.')
    .max(20, 'Maximum 20 characters.'),
  password: z.string().min(8, 'Minimum 8 characters required.'),
});

const updateStudentSchema = z.object({
  ...baseStudentFields,
  enrollmentNo: z.string().optional(),
  password: z.string().optional(),
});

type StudentFormValues = {
  name: string;
  enrollmentNo?: string;
  courseId: number;
  email: string;
  password?: string;
  fatherName: string;
  dateOfBirth: string;
  phoneNumber: string;
  address?: string;
  lastQualification?: string;
};

export default function StudentsPage() {
  const queryClient = useQueryClient();
  const { courses, courseMap } = useCourseLookup();

  const [modalOpen, setModalOpen] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [viewing, setViewing] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState<Student | null>(null);
  const [bannerError, setBannerError] = useState<unknown>(null);

  const studentsQuery = useQuery({
    queryKey: queryKeys.students.all,
    queryFn: studentsAdapter.getAll,
  });

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(editing ? updateStudentSchema : createStudentSchema),
    defaultValues: {
      name: '',
      enrollmentNo: '',
      courseId: 0,
      email: '',
      password: '',
      fatherName: '',
      dateOfBirth: '',
      phoneNumber: '',
      address: '',
      lastQualification: '',
    },
  });

  useUnsavedChangesWarning(modalOpen && form.formState.isDirty);

  const openCreate = () => {
    setEditing(null);
    setBannerError(null);
    form.reset({
      name: '',
      enrollmentNo: '',
      courseId: courses[0]?.id ?? 0,
      email: '',
      password: '',
      fatherName: '',
      dateOfBirth: '',
      phoneNumber: '',
      address: '',
      lastQualification: '',
    });
    setModalOpen(true);
  };

  const openEdit = (student: Student) => {
    setEditing(student);
    setBannerError(null);
    form.reset({
      name: student.name,
      enrollmentNo: student.enrollmentNo,
      courseId: student.courseId,
      email: student.email,
      password: '',
      fatherName: student.fatherName,
      dateOfBirth: student.dateOfBirth,
      phoneNumber: student.phoneNumber,
      address: student.address ?? '',
      lastQualification: student.lastQualification ?? '',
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
    mutationFn: (values: StudentFormValues) =>
      editing
        ? studentsAdapter.update(editing.id, {
            name: values.name,
            courseId: values.courseId,
            email: values.email,
            fatherName: values.fatherName,
            dateOfBirth: values.dateOfBirth,
            phoneNumber: values.phoneNumber,
            address: values.address || null,
            lastQualification: values.lastQualification || null,
          })
        : studentsAdapter.create({
            name: values.name,
            enrollmentNo: values.enrollmentNo ?? '',
            courseId: values.courseId,
            email: values.email,
            password: values.password ?? '',
            fatherName: values.fatherName,
            dateOfBirth: values.dateOfBirth,
            phoneNumber: values.phoneNumber,
            address: values.address || null,
            lastQualification: values.lastQualification || null,
          }),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(
        editing
          ? `Student ${saved.name} updated.`
          : `Student ${saved.name} (${saved.enrollmentNo}) created.`,
      );
      form.reset();
      setModalOpen(false);
      setBannerError(null);
    },
    onError: (err) => {
      const mapped = applyApiFieldErrors(err, form.setError, [
        'name',
        'enrollmentNo',
        'courseId',
        'email',
        'password',
        'fatherName',
        'dateOfBirth',
        'phoneNumber',
        'address',
        'lastQualification',
      ]);
      if (mapped === 0) {
        setBannerError(err);
      }
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => studentsAdapter.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.students.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
      toast.success(`Student ${deleting?.name ?? ''} deleted.`);
      setDeleting(null);
      setBannerError(null);
    },
    onError: (err) => {
      setDeleting(null);
      setBannerError(err);
    },
  });

  const columns: DataTableColumn<Student>[] = [
    {
      id: 'enrollmentNo',
      header: 'Enrollment No.',
      sortValue: (row) => row.enrollmentNo,
      csvValue: (row) => row.enrollmentNo,
      cell: (row) => <Badge variant="indigo">{row.enrollmentNo}</Badge>,
    },
    {
      id: 'name',
      header: 'Student',
      sortValue: (row) => row.name,
      csvValue: (row) => row.name,
      cell: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          <p className="text-xs text-slate-500">{row.email}</p>
        </div>
      ),
    },
    {
      id: 'course',
      header: 'Course',
      sortValue: (row) => courseMap.get(row.courseId)?.name ?? `Course #${row.courseId}`,
      csvValue: (row) => courseMap.get(row.courseId)?.name ?? `Course #${row.courseId}`,
      cell: (row) => (
        <span className="text-slate-700">
          {courseMap.get(row.courseId)?.name ?? `Course #${row.courseId}`}
        </span>
      ),
    },
    {
      id: 'phoneNumber',
      header: 'Phone',
      sortValue: (row) => row.phoneNumber,
      csvValue: (row) => row.phoneNumber,
      cell: (row) => <span className="font-mono text-xs">{row.phoneNumber}</span>,
    },
    {
      id: 'emailCsv',
      header: 'Father Name',
      sortValue: (row) => row.fatherName,
      csvValue: (row) => row.fatherName,
      cell: (row) => <span className="text-slate-600">{row.fatherName}</span>,
    },
    {
      id: 'actions',
      header: 'Actions',
      headerClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (row) => (
        <div
          className="inline-flex items-center gap-1"
          onClick={(e) => e.stopPropagation()}
        >
          <Button type="button" variant="ghost" size="sm" onClick={() => setViewing(row)}>
            <Eye className="h-3.5 w-3.5" />
            View
          </Button>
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
        title="Students"
        description="Manage student enrollment aggregates, linked user accounts, and profile records."
        actions={
          <Button type="button" onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Enroll Student
          </Button>
        }
      />

      <ErrorBanner error={bannerError ?? studentsQuery.error} onDismiss={() => setBannerError(null)} />

      <DataTable
        data={studentsQuery.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        isLoading={studentsQuery.isLoading}
        searchPlaceholder="Search by name, enrollment no, email, or phone..."
        searchFilter={(row, q) =>
          row.name.toLowerCase().includes(q) ||
          row.enrollmentNo.toLowerCase().includes(q) ||
          row.email.toLowerCase().includes(q) ||
          row.phoneNumber.toLowerCase().includes(q)
        }
        onRowClick={(row) => setViewing(row)}
        exportFilename="college-erp-students.csv"
        emptyTitle="No students enrolled"
        emptyDescription="Create a student record to provision their portal login and academic profile."
        emptyAction={
          <Button type="button" size="sm" onClick={openCreate}>
            <Plus className="h-3.5 w-3.5" /> Enroll Student
          </Button>
        }
      />

      {/* Detail Slide-over Drawer */}
      <Drawer
        open={Boolean(viewing)}
        onOpenChange={(open) => !open && setViewing(null)}
        title={viewing?.name ?? 'Student Details'}
        description={viewing ? `Enrollment No: ${viewing.enrollmentNo}` : undefined}
      >
        {viewing && (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4">
              <div>
                <p className="text-xs text-slate-500">Course</p>
                <p className="font-semibold text-slate-900">
                  {courseMap.get(viewing.courseId)?.name ?? `Course #${viewing.courseId}`}
                </p>
              </div>
              <Badge variant="indigo">ID #{viewing.id}</Badge>
            </div>

            <dl className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium text-slate-500">Email</dt>
                <dd className="mt-0.5 font-medium text-slate-900">{viewing.email}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">User Account ID</dt>
                <dd className="mt-0.5 font-mono text-slate-900">#{viewing.userId}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Father&apos;s Name</dt>
                <dd className="mt-0.5 text-slate-900">{viewing.fatherName}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Date of Birth</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{viewing.dateOfBirth}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Phone Number</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{viewing.phoneNumber}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Last Qualification</dt>
                <dd className="mt-0.5 text-slate-900">{viewing.lastQualification || '—'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-slate-500">Address</dt>
                <dd className="mt-0.5 text-slate-900">{viewing.address || '—'}</dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  const target = viewing;
                  setViewing(null);
                  openEdit(target);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Student
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* Aggregate Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onOpenChange={handleModalOpenChange}
        title={editing ? `Edit Student — ${editing.enrollmentNo}` : 'Enroll New Student'}
        description={
          editing
            ? 'Updates student profile, course assignment, and linked user email.'
            : 'Creates the student record, personal profile, and login credentials atomically.'
        }
        size="lg"
      >
        <form
          onSubmit={form.handleSubmit((values) => saveMutation.mutate(values))}
          className="space-y-5"
          noValidate
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Full Name" htmlFor="stu-name" required error={form.formState.errors.name?.message}>
              <Input id="stu-name" placeholder="Aarav Sharma" error={form.formState.errors.name?.message} {...form.register('name')} />
            </FormField>

            {!editing ? (
              <FormField
                label="Enrollment Number"
                htmlFor="stu-enroll"
                required
                error={form.formState.errors.enrollmentNo?.message}
              >
                <Input
                  id="stu-enroll"
                  placeholder="ENR2026001"
                  error={form.formState.errors.enrollmentNo?.message}
                  {...form.register('enrollmentNo')}
                />
              </FormField>
            ) : (
              <FormField label="Enrollment Number" htmlFor="stu-enroll-ro" hint="Immutable after creation.">
                <Input id="stu-enroll-ro" value={editing.enrollmentNo} disabled />
              </FormField>
            )}

            <FormField label="Course" htmlFor="stu-course" required error={form.formState.errors.courseId?.message}>
              <Select id="stu-course" error={form.formState.errors.courseId?.message} {...form.register('courseId')}>
                <option value={0}>Select a course...</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </Select>
            </FormField>

            <FormField label="Email Address" htmlFor="stu-email" required error={form.formState.errors.email?.message}>
              <Input
                id="stu-email"
                type="email"
                placeholder="aarav@college.edu"
                error={form.formState.errors.email?.message}
                {...form.register('email')}
              />
            </FormField>

            {!editing && (
              <FormField
                label="Initial Password"
                htmlFor="stu-password"
                required
                error={form.formState.errors.password?.message}
                hint="Minimum 8 characters."
              >
                <Input
                  id="stu-password"
                  type="password"
                  placeholder="••••••••"
                  error={form.formState.errors.password?.message}
                  {...form.register('password')}
                />
              </FormField>
            )}

            <FormField
              label="Father's Name"
              htmlFor="stu-father"
              required
              error={form.formState.errors.fatherName?.message}
            >
              <Input
                id="stu-father"
                placeholder="Rajesh Sharma"
                error={form.formState.errors.fatherName?.message}
                {...form.register('fatherName')}
              />
            </FormField>

            <FormField
              label="Date of Birth"
              htmlFor="stu-dob"
              required
              error={form.formState.errors.dateOfBirth?.message}
            >
              <Input
                id="stu-dob"
                type="date"
                error={form.formState.errors.dateOfBirth?.message}
                {...form.register('dateOfBirth')}
              />
            </FormField>

            <FormField
              label="Phone Number"
              htmlFor="stu-phone"
              required
              error={form.formState.errors.phoneNumber?.message}
            >
              <Input
                id="stu-phone"
                type="tel"
                placeholder="+91 9876543210"
                error={form.formState.errors.phoneNumber?.message}
                {...form.register('phoneNumber')}
              />
            </FormField>

            <FormField
              label="Last Qualification"
              htmlFor="stu-qual"
              error={form.formState.errors.lastQualification?.message}
            >
              <Input
                id="stu-qual"
                placeholder="12th Science (Optional)"
                error={form.formState.errors.lastQualification?.message}
                {...form.register('lastQualification')}
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField label="Address" htmlFor="stu-address" error={form.formState.errors.address?.message}>
                <Input
                  id="stu-address"
                  placeholder="Street, City, State (Optional)"
                  error={form.formState.errors.address?.message}
                  {...form.register('address')}
                />
              </FormField>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={() => handleModalOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editing ? 'Save Changes' : 'Enroll Student'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Unsaved Changes Guard Dialog */}
      <ConfirmDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        title="Discard Unsaved Changes?"
        description="You have unsaved edits in the student form. Closing now will lose your changes."
        confirmLabel="Discard Changes"
        cancelLabel="Keep Editing"
        variant="danger"
        onConfirm={() => {
          setConfirmDiscardOpen(false);
          form.reset();
          setModalOpen(false);
        }}
      />

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Delete Student"
        description="This will soft-delete the student record and associated profile."
        entityIdentifier={
          deleting ? `${deleting.name} — ${deleting.enrollmentNo} (${deleting.email})` : undefined
        }
        loading={deleteMutation.isPending}
        onConfirm={() => deleting && deleteMutation.mutate(deleting.id)}
      />
    </div>
  );
}
