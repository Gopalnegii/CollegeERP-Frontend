// Clean domain models used throughout the UI.
// Backend-specific payload/casing quirks are strictly isolated inside src/api/adapters/.

export const SYSTEM_ROLES = ['SuperAdmin', 'Admin', 'Faculty', 'Student'] as const;
export type SystemRole = (typeof SYSTEM_ROLES)[number];

export function isSystemRole(roleName: string): roleName is SystemRole {
  return SYSTEM_ROLES.some((r) => r.toLowerCase() === roleName.trim().toLowerCase());
}

export interface AuthSession {
  token: string;
  userId: number;
  email: string;
  role: string;
  /** UNIX timestamp in milliseconds when the JWT expires */
  expiresAt: number;
}

export interface Department {
  id: number;
  code: string;
  name: string;
}

export interface CreateDepartmentInput {
  code: string;
  name: string;
}

export interface UpdateDepartmentInput {
  code: string;
  name: string;
}

export interface Course {
  id: number;
  name: string;
  departmentId: number;
  totalSemesters: number;
}

export interface CourseInput {
  name: string;
  departmentId: number;
  totalSemesters: number;
}

export interface Semester {
  id: number;
  courseId: number;
  semesterNo: number;
}

export interface SemesterInput {
  courseId: number;
  semesterNo: number;
}

export interface Student {
  id: number;
  name: string;
  enrollmentNo: string;
  courseId: number;
  userId: number;
  email: string;
  fatherName: string;
  /** ISO date string YYYY-MM-DD (matches .NET DateOnly) */
  dateOfBirth: string;
  phoneNumber: string;
  address: string | null;
  lastQualification: string | null;
}

export interface CreateStudentInput {
  name: string;
  enrollmentNo: string;
  courseId: number;
  email: string;
  password: string;
  fatherName: string;
  dateOfBirth: string;
  phoneNumber: string;
  address?: string | null;
  lastQualification?: string | null;
}

export interface UpdateStudentInput {
  name: string;
  courseId: number;
  email: string;
  fatherName: string;
  dateOfBirth: string;
  phoneNumber: string;
  address?: string | null;
  lastQualification?: string | null;
}

export interface Faculty {
  id: number;
  facultyCode: string;
  departmentId: number;
  userId: number;
  email: string;
}

export interface CreateFacultyInput {
  facultyCode: string;
  departmentId: number;
  email: string;
  password: string;
}

export interface UpdateFacultyInput {
  facultyCode: string;
  departmentId: number;
  email: string;
}

export interface Role {
  id: number;
  name: string;
}

export interface RoleInput {
  name: string;
}

export interface User {
  id: number;
  email: string;
  roleId: number;
}

export interface CreateUserInput {
  email: string;
  password: string;
  roleId: number;
}

export interface UpdateUserInput {
  email: string;
  roleId: number;
}

export interface UpdateMyProfileInput {
  email: string;
  currentPassword: string;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface DiagnosticsEntry {
  id: string;
  timestamp: string;
  method: string;
  url: string;
  status: number;
  message: string;
  traceId?: string;
  fieldErrors?: Record<string, string[]>;
}
