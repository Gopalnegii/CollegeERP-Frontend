import { apiClient } from '@/api/client';
import type { CreateFacultyInput, Faculty, UpdateFacultyInput } from '@/types/domain';

interface RawFacultyResponse {
  facultyId?: number;
  FacultyId?: number;
  facultyCode?: string;
  FacultyCode?: string;
  departmentId?: number;
  DepartmentId?: number;
  userId?: number;
  UserId?: number;
  email?: string;
  Email?: string;
}

export function adaptFacultyFromApi(raw: RawFacultyResponse): Faculty {
  return {
    id: raw.facultyId ?? raw.FacultyId ?? 0,
    facultyCode: raw.facultyCode ?? raw.FacultyCode ?? '',
    departmentId: raw.departmentId ?? raw.DepartmentId ?? 0,
    userId: raw.userId ?? raw.UserId ?? 0,
    email: raw.email ?? raw.Email ?? '',
  };
}

export const facultyAdapter = {
  async getAll(): Promise<Faculty[]> {
    const { data } = await apiClient.get<RawFacultyResponse[]>('/api/Faculty');
    return data.map(adaptFacultyFromApi);
  },

  async getMe(): Promise<Faculty> {
    const { data } = await apiClient.get<RawFacultyResponse>('/api/Faculty/me');
    return adaptFacultyFromApi(data);
  },

  async getById(id: number): Promise<Faculty> {
    const { data } = await apiClient.get<RawFacultyResponse>(`/api/Faculty/${id}`);
    return adaptFacultyFromApi(data);
  },

  async create(input: CreateFacultyInput): Promise<Faculty> {
    const { data } = await apiClient.post<RawFacultyResponse>('/api/Faculty', {
      facultyCode: input.facultyCode.trim(),
      departmentId: input.departmentId,
      email: input.email.trim(),
      password: input.password,
    });
    return adaptFacultyFromApi(data);
  },

  async update(id: number, input: UpdateFacultyInput): Promise<Faculty> {
    const { data } = await apiClient.put<RawFacultyResponse>(`/api/Faculty/${id}`, {
      facultyCode: input.facultyCode.trim(),
      departmentId: input.departmentId,
      email: input.email.trim(),
    });
    return adaptFacultyFromApi(data);
  },

  async delete(id: number): Promise<void> {
    await apiClient.delete(`/api/Faculty/${id}`);
  },
};
