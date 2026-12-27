import { apiClient } from '@/api/client';
import type { CreateStudentInput, Student, UpdateStudentInput } from '@/types/domain';

interface RawStudentResponse {
  studentId?: number;
  StudentId?: number;
  name?: string;
  Name?: string;
  enrollmentNo?: string;
  EnrollmentNo?: string;
  courseId?: number;
  CourseId?: number;
  userId?: number;
  UserId?: number;
  email?: string;
  Email?: string;
  fatherName?: string;
  FatherName?: string;
  dateOfBirth?: string;
  DateOfBirth?: string;
  phoneNumber?: string;
  PhoneNumber?: string;
  address?: string | null;
  Address?: string | null;
  lastQualification?: string | null;
  LastQualification?: string | null;
}

export function adaptStudentFromApi(raw: RawStudentResponse): Student {
  return {
    id: raw.studentId ?? raw.StudentId ?? 0,
    name: raw.name ?? raw.Name ?? '',
    enrollmentNo: raw.enrollmentNo ?? raw.EnrollmentNo ?? '',
    courseId: raw.courseId ?? raw.CourseId ?? 0,
    userId: raw.userId ?? raw.UserId ?? 0,
    email: raw.email ?? raw.Email ?? '',
    fatherName: raw.fatherName ?? raw.FatherName ?? '',
    dateOfBirth: raw.dateOfBirth ?? raw.DateOfBirth ?? '',
    phoneNumber: raw.phoneNumber ?? raw.PhoneNumber ?? '',
    address: raw.address ?? raw.Address ?? null,
    lastQualification: raw.lastQualification ?? raw.LastQualification ?? null,
  };
}

export const studentsAdapter = {
  async getAll(): Promise<Student[]> {
    const { data } = await apiClient.get<RawStudentResponse[]>('/api/Student');
    return data.map(adaptStudentFromApi);
  },

  async getMe(): Promise<Student> {
    const { data } = await apiClient.get<RawStudentResponse>('/api/Student/me');
    return adaptStudentFromApi(data);
  },

  async getById(id: number): Promise<Student> {
    const { data } = await apiClient.get<RawStudentResponse>(`/api/Student/${id}`);
    return adaptStudentFromApi(data);
  },

  async create(input: CreateStudentInput): Promise<Student> {
    const { data } = await apiClient.post<RawStudentResponse>('/api/Student', {
      name: input.name.trim(),
      enrollmentNo: input.enrollmentNo.trim(),
      courseId: input.courseId,
      email: input.email.trim(),
      password: input.password,
      fatherName: input.fatherName.trim(),
      dateOfBirth: input.dateOfBirth,
      phoneNumber: input.phoneNumber.trim(),
      address: input.address?.trim() || null,
      lastQualification: input.lastQualification?.trim() || null,
    });
    return adaptStudentFromApi(data);
  },

  async update(id: number, input: UpdateStudentInput): Promise<Student> {
    const { data } = await apiClient.put<RawStudentResponse>(`/api/Student/${id}`, {
      name: input.name.trim(),
      courseId: input.courseId,
      email: input.email.trim(),
      fatherName: input.fatherName.trim(),
      dateOfBirth: input.dateOfBirth,
      phoneNumber: input.phoneNumber.trim(),
      address: input.address?.trim() || null,
      lastQualification: input.lastQualification?.trim() || null,
    });
    return adaptStudentFromApi(data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/Student/${id}`);
  },
};
